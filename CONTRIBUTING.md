# Trabajar en reactigoded

Para usar la librería en tu aplicación basta el [README](./README.md). Esto es para cambiarla.

```bash
git clone https://github.com/ivangc1/reactigoded.git
cd reactigoded
npm ci
npx playwright install chromium   # para las pruebas que usan un navegador
npm run storybook                 # la documentación, en http://localhost:6006
```

Hace falta Node 24.24 o posterior. Para probar tus cambios dentro de otra aplicación, `npm run build` y `npm link`
aquí, y `npm link reactigoded` allí.

## Un cambio

- El código, sus pruebas, su documentación y su línea en el `CHANGELOG.md` van en el mismo commit.
- Una prueba nueva tiene que fallar sin el cambio.
- La documentación nombra solo lo que existe: `src/_audit/docs.test.ts` falla si una página dice una clase, una variable o
  un enlace que no hay, o si falta la fila de una clase nueva.
- Antes de subirlo, `npm run verify`: es lo mismo que comprueba la CI, en Ubuntu y en Windows.

```bash
npm run verify           # todo
npm run verify:fast      # lint, tipos y pruebas de lógica
npm run test:unit        # pruebas de lógica (happy-dom)
npm run test:trusted     # pruebas con teclado y puntero de verdad, en Chromium
npm run test:storybook   # cada historia, con su play() y con axe
npm run build            # dist/
```

## Dónde está cada cosa

```
src/components/<Nombre>/   el componente, sus pruebas y sus historias
src/hooks/                 useTheme
src/styles/                tokens, base, components, utilities, reset, fonts; design junta las cuatro primeras
src/_audit/                pruebas del propio repositorio, y las listas de lo que no puede cambiar sin querer
docs/*.mdx                 las páginas de «Fundamentos»
docs/decisions/            por qué algo es como es
scripts/                   los controles de la CI y lo que genera `npm run build`
fixtures/                  las aplicaciones de prueba que instalan el paquete ya empaquetado
```

`docs/POST_RC1_BACKLOG.md` tiene lo que queda para después, y `docs/STORY_CATALOG_CONVENTIONS.md`, cómo se escriben las
historias que enseñan muchos ejemplos juntos.

## Normas del código

- Dentro de un componente, imports relativos (`./useMenu`); entre componentes, con alias (`@/components/Button`).
- `ref` es una prop más: no hay `forwardRef`.
- Cada componente publica sus propios tipos (`CardVariant`, `InputState`), aunque valgan lo mismo que los de otro: así
  uno puede ganar un valor sin que cambien los demás.
- Cada módulo que se publica dice de qué lado va: `"use client"` si usa estado, efectos o contexto, y `@server-safe` en
  un comentario si no. Lo comprueba `npm run test:server-safe-markers`.
- Los avisos de desarrollo van con `if (!import.meta.env.DEV) return;`, una vez por instancia y con el prefijo
  `[reactigoded]`.
- Un texto que pone el componente va en español, se puede cambiar (con una prop o con `aria-label`) y tiene su fila en
  «Textos por defecto» de `docs/CSSAPI.mdx`.
- El aspecto vive en el CSS. El componente solo pone clases.
- En `igoded-components.css`, cada regla pesa una clase: el estado y el contexto van dentro de `:where()`. Así la clase de
  quien usa la librería gana siempre. Los nombres siguen `ig-{componente}-{parte}-{modificador}`.
- Lo que aún no entiende alguno de los navegadores del README va con una alternativa delante. Un `-webkit-`, solo si lo
  pide alguno de ellos.
- En `igoded-utilities.css` va antes la clase que decide más cosas. `hover:`, `focus:` y los demás se generan al construir.
- Un color sale siempre de su papel (`--ig-brand`, `--ig-danger`), no de la paleta, y una transparencia, de
  `color-mix()`. Los tonos de la paleta siguen las reglas de [SKILL.md](./SKILL.md).

## Pruebas con teclado y puntero de verdad

`user-event` y los `play()` de las historias disparan eventos sintéticos: el código los ve, pero el navegador no hace lo
suyo. Un Escape sintético no cierra un `<dialog>`, un Tab no mueve el foco y pasar el ratón por encima no despierta un
`:hover`. Cuando lo que se prueba depende de eso, la prueba va en un `*.trusted.test.tsx`, junto al componente: se monta con
`render` de Testing Library y se maneja con `userEvent` de `vitest/browser`, que pulsa las teclas desde fuera de la página.

`src/__tests__/trusted-input.trusted.test.tsx` avisa si eso deja de ser verdad.

## Contraste

`npm run test:contrast` lee las hojas de estilos y mide los pares de texto y fondo de una misma regla, la paleta y el
anillo de foco. No ve lo que solo existe ya pintado: transparencias, degradados o un texto dentro de un padre de color.
De eso se encargan axe, en cada historia, y las pruebas de `src/styles/*.trusted.test.tsx`.

## Lo que no puede cambiar sin querer

| Lista | Qué guarda | Para actualizarla |
|---|---|---|
| `src/_audit/public-api-names.json` | Nombres de exports, clases, variables y atributos `data-*` | `npm run test:public-api-exports -- --seed`; las clases, a mano |
| `src/_audit/public-api-signatures.txt` | Las props, lo que vale cada una si no se dice, y los tipos que se publican | `npm run test:public-api-signatures -- --seed` |
| `scripts/pack-files.json` | Los ficheros del paquete | `npm run test:pack-files -- --seed` |
| `.size-limit.js` | Lo que pesa cada entrada | A mano, con el motivo en `docs/decisions/D9-size-limit-baseline.md` |

Quitar o cambiar algo de las dos primeras pide una versión mayor. También pedir más a quien instala: un Node más nuevo en
`engines`, otro React en `peerDependencies` o un navegador más nuevo en el README. Ampliarlos, no.

## Dependencias

`npm ci --strict-peer-deps` y `npm ls --all` tienen que acabar sin errores después de tocar el lockfile.

- **Un solo TypeScript.** `overrides` lleva a la 7.1 el `typescript <6.1` que pide `@typescript-eslint/utils`, que traen los
  plugins de Storybook y Testing Library que carga Oxlint. No llegan a cargar TypeScript.
- **Con ese `overrides`, `--strict-peer-deps` falla** al resolver sin lockfile, con un `npm update` sin nombres y al subir los
  `@typescript-eslint/*`. Para eso: quita el `overrides`, `npm install --strict-peer-deps`, haz el cambio, vuelve a ponerlo y
  repite el `npm install --strict-peer-deps`.
- **Los scripts de instalación solo corren si `allowScripts` los aprueba.** El único es el de esbuild, para su versión exacta. Al
  subirlo: `npx -y npm@11.21.3 install-scripts approve esbuild`.

Nada de esto llega a quien instala el paquete: con él van solo `clsx` y `@floating-ui/react`.

## Editor

`.vscode/` deja VS Code con lo mismo que la CI: el TypeScript 7.1 del proyecto (extensión «TypeScript 7») y Oxlint (extensión
«Oxc»). En otro editor, los dos servidores son `node node_modules/typescript/bin/tsc --lsp --stdio` y
`node node_modules/oxlint/bin/oxlint --lsp`. No hay ESLint: el paquete está porque lo cargan los plugins de Oxlint.

## Publicar

Al poner una etiqueta `v*`, `.github/workflows/release.yml` comprueba, publica en npm con procedencia y crea la versión en GitHub.
`release-rehearsal.yml` hace el mismo camino sin publicar. La página de componentes se explica en
[docs/DEPLOY.md](./docs/DEPLOY.md).
