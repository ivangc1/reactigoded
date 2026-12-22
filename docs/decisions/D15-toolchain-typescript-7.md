# D15 — Herramientas sobre TypeScript 7.1, sin TypeScript 6

**Fecha**: 2026-12-21
**Estado**: ✅ **DECIDIDO E IMPLEMENTADO** (detalle de cada pieza en el CHANGELOG de la versión que la trae)
**Origen**: `docs/POST_RC1_BACKLOG.md` dejó diferido el salto a TypeScript 7 por dos bloqueos: `typescript-eslint`
no lo soporta y los gates AST usaban la API clásica del compilador. TypeScript 7.1.2 (2026-12-17) publica una API
estable, y eso resuelve el segundo. El primero se resuelve cambiando de linter.

## Decisión

`typescript@~7.1.2` es el **único** TypeScript del árbol: tipa, emite las declaraciones, alimenta los gates AST, el
lint con tipos y el docgen de Storybook. No queda ningún TypeScript 6 instalado, tampoco como dependencia transitiva.

| Función | Elegido | Por qué | Descartado |
|---|---|---|---|
| Declaraciones | `vite build → tsc → tsc-alias → fix-dts-esm-extensions → clean-internal-dist` | Mismos `.d.ts` que `rc.3`: 129 de 129 con el mismo significado y los 346 nombres públicos con su JSDoc | **`vite-plugin-dts` / `unplugin-dts`**: su `@volar/typescript` exige `typescript <7`. **`rolldown-plugin-dts` 0.31**: misma superficie pública, pero es 0.x, publica 7 ficheros menos y trae una prerelease fijada. **`tsdown` 0.23**: los mismos `.d.ts` que el anterior y 12 paquetes más. **Oxc `isolatedDeclarations`**: 97 errores en 88 ficheros; obligaría a anotar el retorno de casi toda la API |
| Lint | Oxlint + `oxlint-tsgolint`, con los plugins JS de Storybook, Testing Library y jest-dom | Conserva el perfil anterior (229 reglas, salvo 4 que aquí no disparan). En 110 sondas detecta 108; ESLint, 107. Al menos 3 veces más rápido | **ESLint + `typescript-eslint`**: su peer sigue siendo `typescript <6.1`, así que obliga a tener TypeScript 6. **Biome 2.6**: detecta 53 de las 110 sondas, no ve ninguno de los 9 errores con tipos que sí ve el perfil y no tiene las 42 reglas de los tres plugins. **`oxlint-plugin-eslint` 1.99** (las reglas propias de ESLint como plugin JS): de las 4 que faltan solo trae `no-dupe-args` y `no-octal`. En un módulo, Oxlint ya rechaza esos dos casos al leer el fichero; solo servirían en el único script clásico del repo, `.storybook/static/manager-runtime.js` |
| Gates AST | La API de 7.1 (`typescript/ast`, `typescript/sync`) tras un solo adaptador, `scripts/lib/ts-api.mjs` | Mismos veredictos que con TypeScript 6.0.3, congelados en un corpus de paridad de 366 entradas | **`ts-morph`**: trae su propio TypeScript 6. **`oxc-parser`**: sin punteros `parent`, y ante un error de sintaxis devuelve un `Program` vacío, que un gate leería como «nada que revisar» |
| Peer de `@typescript-eslint/utils` | Un `overrides` de `typescript` acotado a ese paquete | Los plugins JS lo arrastran y declara `typescript <6.1`, pero no llega a cargar TypeScript | **`--legacy-peer-deps`**: taparía cualquier otro conflicto. **`overrides` global**: alcanza a todo el árbol. **Quitar los plugins**: se pierden 42 reglas |
| Docs y Controls | Storybook 11, docgen de servidor | Ninguna prop perdida frente a `rc.3` (239 stories, 1744 filas) | **`react-docgen-typescript`**: usa la API clásica. **`react-docgen`**: pierde el 14 % de las props |

Medido en Windows 11 ARM64 el 2026-12-20 y el 2026-12-21, con las versiones que aparecen en la tabla.

## Lo que cuesta

- **El lockfile no se refresca con un `npm update` a secas** en modo estricto: el `overrides` va siempre el último. El
  procedimiento está en el README («Desarrollo») y en `_comment_overrides` de `package.json`.
- **Los plugins JS de Oxlint son alpha**, y tres reglas activas son *nursery* (`no-undef`, `no-useless-assignment` y
  `no-unnecessary-condition`). Una versión menor puede cambiar un diagnóstico sin que `npm run lint` lo note con 0
  hallazgos: por eso existe `test:lint-probes`, que congela lo que cada sonda tiene que decir.
- **`eslint` sigue instalado sin ejecutarse**, porque los plugins JS lo importan.
- **Subir de 7.1 a 7.2 no es un cambio de versión cualquiera**: los gates AST exigen 7.1.x y fallan con otra. Hay que
  pasar el corpus de paridad, cambiar `VALIDATED_TS_MAJOR_MINOR` y subir `oxlint-tsgolint` a la misma versión menor.

## Cuándo revisarla

- `npm view @typescript-eslint/utils@latest peerDependencies.typescript` acepta la 7 → quitar el `overrides`.
- Sale TypeScript 7.2 → el punto anterior sobre los gates.
- `rolldown-plugin-dts` llega a 1.x → volver a compararlo con `tsc`: ahorraría `tsc-alias` y los dos scripts.
- Los plugins JS de Oxlint dejan de ser alpha → volver a mirar si hace falta `eslint` en el árbol.
- `no-undef` o `no-useless-assignment`, que en Oxlint son *nursery*, dan un falso positivo o dejan de cazar algo →
  `oxlint-plugin-eslint` trae las dos en la versión estable de ESLint.
