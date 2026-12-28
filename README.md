# reactigoded

Componentes de React 19 con sus estilos, escritos en TypeScript: botones, formularios, diálogos, menús, tablas,
avisos. Con tema claro y oscuro, y hechos también para quien usa el teclado o un lector de pantalla.

**[Ver los componentes en igoded.es](https://igoded.es)** ·
[Qué cambia en cada versión](https://github.com/ivangc1/reactigoded/blob/main/CHANGELOG.md)

> **Estado**: candidata a la 1.0.0. Los nombres, las props y las clases ya son los definitivos; si aparece un
> fallo, se corrige antes de la estable.

## Instalación

<!-- readme-version: 1.0.0-rc.5 -->

> **Versión `1.0.0-rc.5`.** Se instala con `@rc`: hasta que salga la 1.0.0, `npm install reactigoded` a secas
> trae una beta antigua.

```bash
npm install reactigoded@rc
```

Hacen falta React 19, Node 24.24 o posterior (con uno anterior, npm avisa) y un proyecto con módulos ES, como los de Vite o
Next.js. No hay nada más que configurar: los tipos vienen dentro, y cada página carga solo los componentes que usa.

## Uso

Los estilos se importan una vez, donde arranca tu aplicación (`main.tsx`, `app/layout.tsx`…):

```tsx
import "reactigoded/styles/design.css";
// Letra, fondo y HTML suelto. Sobra si ya usas Tailwind u otro reset.
import "reactigoded/styles/reset.css";
```

Y los componentes, donde quieras:

```tsx
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
  Input,
  Label,
} from "reactigoded";

export function Invitar() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Invitar</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>Invitar a alguien</DialogHeader>
        <DialogBody>
          <Label htmlFor="correo">Correo</Label>
          <Input id="correo" type="email" />
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button>Enviar</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

El diálogo se abre y se cierra solo, retiene el foco y se va con Escape. No hay que envolver la aplicación en
nada; solo los avisos (`Toast`) piden un `ToastProvider`.

## Componentes

| Para | Componentes |
|---|---|
| Hacer algo | [Button](https://igoded.es/?path=/docs/componentes-button--docs), [IconButton](https://igoded.es/?path=/docs/componentes-iconbutton--docs), [Menu](https://igoded.es/?path=/docs/componentes-menu--docs), [Chip](https://igoded.es/?path=/docs/componentes-chip--docs) |
| Pedir datos | [Input](https://igoded.es/?path=/docs/componentes-input--docs), [InputGroup](https://igoded.es/?path=/docs/componentes-inputgroup--docs), [Textarea](https://igoded.es/?path=/docs/componentes-textarea--docs), [NativeSelect](https://igoded.es/?path=/docs/componentes-nativeselect--docs), [Checkbox](https://igoded.es/?path=/docs/componentes-checkbox--docs), [Radio](https://igoded.es/?path=/docs/componentes-radio--docs), [Switch](https://igoded.es/?path=/docs/componentes-switch--docs), [Slider](https://igoded.es/?path=/docs/componentes-slider--docs), [Rating](https://igoded.es/?path=/docs/componentes-rating--docs) |
| Avisar | [Alert](https://igoded.es/?path=/docs/componentes-alert--docs), [Toast](https://igoded.es/?path=/docs/componentes-toast--docs), [Dialog](https://igoded.es/?path=/docs/componentes-dialog--docs), [AlertDialog](https://igoded.es/?path=/docs/componentes-alertdialog--docs), [Tooltip](https://igoded.es/?path=/docs/componentes-tooltip--docs) |
| Esperar | [Progress](https://igoded.es/?path=/docs/componentes-progress--docs), [Spinner](https://igoded.es/?path=/docs/componentes-spinner--docs), [Skeleton](https://igoded.es/?path=/docs/componentes-skeleton--docs) |
| Enseñar | [Card](https://igoded.es/?path=/docs/componentes-card--docs), [Table](https://igoded.es/?path=/docs/componentes-table--docs), [Avatar](https://igoded.es/?path=/docs/componentes-avatar--docs), [Badge](https://igoded.es/?path=/docs/componentes-badge--docs), [Timeline](https://igoded.es/?path=/docs/componentes-timeline--docs), [Accordion](https://igoded.es/?path=/docs/componentes-accordion--docs), [Divider](https://igoded.es/?path=/docs/componentes-divider--docs) |
| Moverse | [Navbar](https://igoded.es/?path=/docs/componentes-navbar--docs), [Sidebar](https://igoded.es/?path=/docs/componentes-sidebar--docs), [Breadcrumb](https://igoded.es/?path=/docs/componentes-breadcrumb--docs), [Tabs](https://igoded.es/?path=/docs/componentes-tabs--docs), [Pagination](https://igoded.es/?path=/docs/componentes-pagination--docs), [Stepper](https://igoded.es/?path=/docs/componentes-stepper--docs) |
| Cambiar de tema | [ThemeToggle](https://igoded.es/?path=/docs/componentes-themetoggle--docs) |

Los que tienen partes las exportan con su nombre delante: `CardHeader`, `DialogTrigger`, `TableRow`. Hay dos hooks:
`useToast` para lanzar avisos y `useTheme` para leer y cambiar el tema.

### Tu propio elemento: `asChild`

Con `asChild` el componente no pinta su elemento: el aspecto y el comportamiento se los lleva el que pongas
dentro. Así el enlace de tu router parece un botón, o un `Button` cierra un diálogo:

```tsx
<Button asChild>
  <Link href="/alta">Crear cuenta</Link>
</Button>

<DialogClose asChild>
  <Button>Aceptar</Button>
</DialogClose>
```

Lo admiten `Button`, `IconButton`, `Card`, `MenuItem`, los enlaces de `Navbar`, `Sidebar` y `Breadcrumb`, y lo que abre o
cierra algo (`DialogTrigger`, `DialogClose`, `MenuTrigger`…). Con el `NavLink` de React Router sobra `active`: el enlace
ya dice dónde estás.

Dentro va un solo elemento. Si es un componente tuyo, tiene que pasar al DOM las props que recibe, `ref` incluida, como
hacen el `Link` de Next.js y el de React Router. Si los dos llevan `onClick`, va primero el de dentro; con
`preventDefault()`, el otro no se llama. Un `<button>` sin `type` no envía el formulario, igual que `Button`.

### Con tu estado o sin él

Los componentes que se abren, se eligen o cambian llevan su estado solos, y también dejan que lo lleves tú, siempre
con los mismos nombres:

```tsx
<Tabs defaultValue="perfil">…</Tabs>

const [pestana, setPestana] = useState("perfil");
<Tabs value={pestana} onValueChange={setPestana}>…</Tabs>
```

| Componente | Tuyo | Suyo | Avisa con |
|---|---|---|---|
| Accordion, Rating, Slider, Tabs | `value` | `defaultValue` | `onValueChange` |
| Alert, AlertDialog, Dialog, Menu | `open` | `defaultOpen` | `onOpenChange` |
| Pagination | `page` | `defaultPage` | `onPageChange` |
| Sidebar | `collapsed` | `defaultCollapsed` | `onCollapsedChange` |
| Stepper | `active` | `defaultActive` | `onActiveChange` |
| ThemeToggle | `theme` | `defaultTheme` | `onThemeChange` |

Los que son un campo de HTML (`Input`, `Textarea`, `NativeSelect`, `Checkbox`, `Radio` y `Switch`) usan lo de
siempre: `value` o `checked`, `defaultValue` o `defaultChecked`, y `onChange`. Un `Chip` que se elige no guarda nada:
dale `selected` y `onSelectedChange`.

## Estilos

`design.css` trae lo que hace falta para los componentes. También puedes importar sus hojas por separado:

| Hoja | Qué trae | Con gzip |
|---|---|---|
| `design.css` | Las cuatro que siguen | 45 KB |
| `tokens.css` | Las variables `--ig-*`: colores de los dos temas, letra, espacios, sombras | 5 KB |
| `base.css` | Lo mínimo para toda la página: `box-sizing`, barras de desplazamiento, menos movimiento para quien lo pide | 0,4 KB |
| `components.css` | Los componentes | 12 KB |
| `utilities.css` | Clases que hacen una sola cosa, como `ig-flex` o `ig-p-4`. Ningún componente las necesita | 28 KB |
| `reset.css` | Aparte: letra y fondo de la página, y el HTML suelto (títulos, enlaces, tablas) | 1,3 KB |
| `fonts.css` | Aparte: las tres tipografías del sistema, desde Google Fonts | 0,2 KB |
| `prefixes/*.css` | Aparte: las de `utilities.css` con un prefijo (`hover:ig-underline`), para una página [sin build](#con-prefijo-md-hover-dark) | 29 KB cada una |

Todas se importan como `reactigoded/styles/<hoja>`. Los componentes se ven igual con `reset.css` y sin él.

### Tu marca

Son dos tonos, uno para cada tema. Van en una hoja tuya, detrás de `design.css`, y cambian todo lo que lleva la
marca:

```css
:root {
  --ig-vitreus-lux: #5b21b6; /* tema claro */
  --ig-vitreus-nox: #c4b5fd; /* tema oscuro */
}
```

Cómo sacarlos de un solo color, y cómo cambiar los demás colores, la letra y las esquinas, está en
[Design Tokens](https://igoded.es/?path=/docs/fundamentos-design-tokens--docs).

### Tu CSS

Una clase tuya en `className`, en una hoja que vaya detrás de `design.css`, le gana siempre a la del componente: cada
una de sus reglas pesa una sola clase, también con el puntero encima.

Con **Tailwind 4**, importa las hojas desde tu CSS y en su propia capa. Así ganan las clases de Tailwind:

```css
@layer theme, base, ig, components, utilities;
@import "tailwindcss";
@import "reactigoded/styles/tokens.css" layer(ig);
@import "reactigoded/styles/base.css" layer(ig);
@import "reactigoded/styles/components.css" layer(ig);
```

### Con prefijo: `md:`, `hover:`, `dark:`…

Un prefijo dice cuándo hace efecto una clase de `utilities.css`, y se pueden juntar varios:

```tsx
<ul className="ig-grid sm:ig-grid-cols-2 lg:ig-grid-cols-3">…</ul>
<a className="ig-text-muted md:hover:ig-underline" href="/salas">Salas</a>
```

El CSS se escribe al construir tu app, y solo el de las que nombra tu código. Con Vite 8, en `vite.config.ts`:

```ts
import react from "@vitejs/plugin-react";
import reactigoded from "reactigoded/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [react(), reactigoded()] });
```

Con Next.js, y con todo lo que use PostCSS, en `postcss.config.mjs`:

```js
export default { plugins: { "reactigoded/postcss": {} } };
```

Y `design.css`, en vez de importarla donde arranca la aplicación, en tu hoja principal:

```css
@import "reactigoded/styles/design.css";
@reactigoded prefixes;
```

Salen también los pasos, fracciones y colores que no están en la hoja: `ig-p-13`, `ig-w-5/7`, `ig-bg-brand/35` y, con la
opción `colors: ["acme"]`, los de tu `--ig-acme`: `ig-text-acme`.

Sin ninguno de los dos lo hace una orden: `npx reactigoded prefixes src -o src/prefijos.css --watch`. Y sin build, las
hojas ya hechas de `prefixes/`. Todos los prefijos, con lo que hace cada uno, están en
[CSS API pública](https://igoded.es/?path=/docs/fundamentos-css-api-pública--docs).

### Sin React

Las clases son parte de lo que se publica: valen en HTML escrito a mano, en un correo o en la plantilla de otro
framework. Están todas, con ejemplos, en [CSS API pública](https://igoded.es/?path=/docs/fundamentos-css-api-pública--docs).

```html
<button class="ig-btn ig-tone-brand">Guardar</button>
```

## Tema claro y oscuro

La página sigue el tema del sistema mientras `<html>` no lleve `data-theme="light"` o `data-theme="dark"`. Para que se
pueda elegir:

- **El interruptor**: `<ThemeToggle />`. Al usarlo pone `data-theme` en `<html>` y lo guarda en `localStorage`. Con
  `defaultTheme="dark"` la página arranca en oscuro.
- **El hook**: `const { theme, toggleTheme, setTheme } = useTheme()`, para tu propio botón. No guarda nada.
- **A mano**: `document.documentElement.dataset.theme = "dark"`.

Se pueden usar juntos: manda el último cambio. Para volver al tema del sistema, borra lo guardado y quita el
atributo:

```ts
localStorage.removeItem("theme");
document.documentElement.removeAttribute("data-theme");
```

Si el tema lo lleva otra librería, como next-themes, dale el suyo a `<ThemeToggle theme={…} onThemeChange={…} />`:
entonces solo avisa, y ni cambia la página ni guarda nada.

Si la página llega pintada del servidor, quien haya elegido un tema vería un instante el otro. Este script en el
`<head>` lo pone antes de pintar:

```html
<script>
  try {
    var t = localStorage.getItem("theme");
    if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
  } catch (e) {}
</script>
```

Con React, pon además `suppressHydrationWarning` en `<html>`: el script le añade un atributo que el servidor no
mandó.

`data-theme` vale también en cualquier otro elemento, para que un trozo de la página lleve otro tema. Dale su fondo y su
color de letra:

```tsx
<section
  data-theme="dark"
  style={{ background: "var(--ig-bg-base)", color: "var(--ig-text-body)" }}
>
  <Card>Oscura en los dos temas</Card>
</section>
```

`Tooltip`, `Menu` y los toasts se pintan al final de la página, con su tema. Con `container` los dejas dentro del trozo.

## Server Components y servidor

Todo se importa de `reactigoded`, también desde un Server Component: el ejemplo de [Uso](#uso) no necesita
`"use client"` en Next.js.

Cada componente va en su fichero, y el fichero dice si necesita el navegador. Los que no tienen estado (`Button`,
`Card`, `Table`…) se quedan en el servidor y no añaden JavaScript. Los que sí (`Dialog`, `Tabs`, `Menu`…) se pintan
en el servidor y se activan en el navegador, que solo descarga los de esa página. Si construyes con webpack en vez de
con Turbopack, para eso hace falta esta línea en `next.config.mjs`:

```js
export default { experimental: { optimizePackageImports: ["reactigoded"] } };
```

Piden un componente tuyo con `"use client"`, como con cualquier librería, llamar a un hook (`useToast`,
`useTheme`) y pasar una función (`onClick`, `onValueChange`…).

Todos se pueden pintar con `renderToString`. El servidor no sabe qué tema ve cada cual, así que `ThemeToggle` pinta
el suyo por defecto y se corrige al llegar al navegador; los colores de la página salen bien desde el principio,
porque los decide el CSS.

## Accesibilidad

- Cada componente sigue el patrón de teclado y los atributos ARIA de la guía del
  [W3C](https://www.w3.org/WAI/ARIA/apg/), con elementos nativos siempre que los hay.
- El texto llega al menos a 4,5:1 sobre su fondo, y los bordes de los controles y el foco, a 3:1. Está
  [medido](https://igoded.es/?path=/docs/fundamentos-contraste--docs) en los dos temas.
- Respeta menos movimiento, más contraste, menos transparencia, el alto contraste de Windows y la escritura de
  derecha a izquierda.
- En cada cambio se prueba con [axe](https://github.com/dequelabs/axe-core) y con el teclado y el puntero de un
  Chromium de verdad. Con lectores de pantalla no hay pruebas automáticas.

Los textos que pone la librería («Cerrar», «Página 3»…) están en español. Cada uno se cambia con una prop: la lista
está en [CSS API pública](https://igoded.es/?path=/docs/fundamentos-css-api-pública--docs).

## TypeScript

**Versiones soportadas: TypeScript 5.9, 6.0 y 7.1.** En cada cambio, el paquete se instala en un proyecto limpio y se
tipa con 5.9.3, 6.0.3 y 7.1.2, con `strict`, `exactOptionalPropertyTypes` y sin `skipLibCheck`. Dejar de admitir la más
antigua va en una versión menor, avisado en el CHANGELOG.

| `moduleResolution` | |
|---|---|
| `Bundler` (Vite, webpack, Next.js…) | Sí |
| `NodeNext` y `Node16` | Sí |
| CommonJS con `NodeNext` | Sí: `import type` e `import … = require()` |
| CommonJS con `Node16` | Solo los tipos: `import type { ButtonProps } from "reactigoded" with { "resolution-mode": "import" }` |
| `Node10` (`node`) | No: no lee `exports` |

Los imports de CSS traen sus tipos y son solo de efecto: no exportan nada. Para tener una hoja como texto, usa lo que
dé tu empaquetador, como `"reactigoded/styles/design.css?inline"` en Vite.

Next.js 16.2 no puede tipar con TypeScript 7 si no activas `experimental: { useTypeScriptCli: true }`; desde la 16.3
va sin tocar nada.

## En tus pruebas

Con **Vitest** no hay que configurar nada, ni con jsdom ni con happy-dom. **Jest** tiene que transformar el paquete, que
solo trae módulos ES, y saltarse el CSS:

```json
{
  "testEnvironment": "jsdom",
  "transform": { "\\.[jt]sx?$": "babel-jest" },
  "transformIgnorePatterns": ["/node_modules/(?!reactigoded/)"],
  "moduleNameMapper": { "\\.css$": "identity-obj-proxy" }
}
```

jsdom y happy-dom solo imitan un navegador, y de un `Dialog` les falta casi todo: Escape no lo cierra, al abrirse el foco
no entra y lo de detrás se puede pulsar. Eso se prueba en uno de verdad, con Playwright o con el modo navegador de Vitest.

Si pasas axe ahí, sin los estilos, da `aria-hidden-focus` con un `Menu` abierto. No es un fallo: son los topes con los que
el foco pasa del botón al menú. Con los estilos puestos no lo da.

En desarrollo y en las pruebas, si un componente no va a funcionar como lo has puesto (un `value` sin
`onValueChange`, un campo sin nombre…), la consola lo dice con el prefijo `[reactigoded]`. En producción esos avisos
no viajan.

## Navegadores

| Chrome y Edge | Firefox | Safari, también en iPhone y iPad |
|---|---|---|
| 138 | 152 | 26.2 |

O más nuevos. Estos números no suben en una versión menor. El CSS se publica sin traducir para otros más antiguos.

## Versiones

Desde la 1.0.0 sigue [SemVer](https://semver.org/lang/es/): sin una versión mayor no se quita ni cambia de nombre nada
de lo público, ni cambia lo que vale una prop si no la escribes. Lo público es:

- lo que se importa de `reactigoded`, de `reactigoded/vite` y de `reactigoded/postcss`, con sus tipos;
- las hojas de `reactigoded/styles/`: qué clases y qué variables, en
  [CSS API pública](https://igoded.es/?path=/docs/fundamentos-css-api-pública--docs);
- la orden `npx reactigoded`.

Los demás ficheros del paquete pueden cambiar en cualquier versión, aunque una herramienta que no lea `exports` te
deje importarlos.

## Colaborar

Cómo montar el repositorio, qué hace cada script y por qué algunas cosas son como son:
[CONTRIBUTING.md](https://github.com/ivangc1/reactigoded/blob/main/CONTRIBUTING.md).

Un fallo de seguridad se cuenta en privado: [SECURITY.md](https://github.com/ivangc1/reactigoded/blob/main/SECURITY.md).

## Licencia

[MIT](https://github.com/ivangc1/reactigoded/blob/main/LICENSE).
