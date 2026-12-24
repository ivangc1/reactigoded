# Known issues — reactigoded

Tracking de issues técnicos diferidos. Cada entrada incluye el motivo de la
postergación + link al upstream cuando aplica + condición de re-evaluación.

## `@arethetypeswrong/cli` (attw) — diferido en D1-P3

**Estado**: ✅ crash **RESUELTO upstream** (verificado 2026-07-18 en Node
ARM64 / Debian 13 WSL2). `npx @arethetypeswrong/cli@latest --pack .` ya
corre completo, sin el `Cannot read properties of undefined (reading
'filename')`. El diagnóstico histórico del crash se conserva abajo.

**Resultado actual de attw** (perfil esperado de un paquete ESM-only —
NO defectos del `dist`):
- Entrypoints JS (`reactigoded`, `/server-safe`, `/cn`): `node16 (from
  ESM)` 🟢 + `bundler` 🟢 → los consumers modernos resuelven bien.
- `node16 (from CJS)`: ⚠️ ESM dynamic-import-only — inherente a
  `"type":"module"`. **El veredicto de attw es sobre los TIPOS y es correcto**;
  el paréntesis que había aquí («un `require` CJS debe pasar a `import()`
  dinámico») era falso en runtime y se ha quitado: ver la corrección de abajo.
- `node10`: 💀 — resolución legacy sin soporte de `exports`; irrelevante
  (engine floor `>=24.24.0`).
- Entrypoints `styles/*.css`: 🟢 en `node16 (from ESM)` y `bundler` desde que
  cada uno declara `types` (stub `dist/styles/css-side-effect.d.ts`); en
  `node10` y `node16 (from CJS)`, lo mismo que los entrypoints JS. Hasta `rc.3`
  daban 💀, y **no era un falso positivo de attw**. Ver `A-CSS-01` justo debajo.

> **Corrección de registro (gate 1.0.0, `PR-4`).** El paréntesis de la fila `node16 (from CJS)`
> decía que un `require` desde CJS «debe pasar a `import()` dinámico». En runtime es falso, y
> encima el propio CHANGELOG dice lo contrario en su entrada de D1-P4. Medido sobre el `dist`:
> `require("reactigoded")` devuelve **todos los exports** tanto en **22.12** (el floor anterior)
> como en 24 — Node soporta `require()` síncrono de ESM desde 22.12, con un warning de feature
> experimental. Lo que attw dice sigue siendo cierto **para los tipos**: en la resolución
> `node16 from CJS` los `.d.ts` no se ven como CJS. Son dos cosas distintas y la línea las
> mezclaba en una.

> **Corrección de registro (gate 1.0.0, `A-CSS-01`).** Esta línea decía «falso positivo de attw
> (no entiende exports CSS sin tipos)». Lo primero es cierto, lo segundo no: el hueco es real y
> `tsc` lo ve **sin attw de por medio**. Medido sobre el tarball instalado — un consumer con
> `noUncheckedSideEffectImports: true` recibe **9 × TS2882**, uno por subpath CSS, y **exit 0**
> sin el flag. Es decir: los 9 subpaths no tienen declaración de tipos, y ese flag es
> exactamente el que la exige.
>
> **Workaround del consumer**, una línea en cualquier `.d.ts` de su proyecto:
> ```ts
> declare module "reactigoded/styles/*.css";
> ```
>
> **Por qué no se tipa desde el paquete (todavía)**: exigiría convertir los 9 targets del
> `exports` map de string a objeto con condición `types`, y generar y shippear ~37 `.d.ts`
> vacíos (los 28 fragmentos de `state/` incluidos). Es superficie de `exports` —lo que el freeze
> de 1.0 protege— tocada para un flag opt-in con workaround de una línea. Queda como decisión
> abierta para 1.1.0, ya medida: no es que no se sepa hacer, es que el momento es malo.
>
> **Actualización 2026-12-21 — resuelto antes de 1.0.0 (decisión del owner).** Las dos premisas
> del aplazamiento ya no se sostienen. (1) El flag dejó de ser opt-in: desde TypeScript 6,
> `noUncheckedSideEffectImports` vale `true` **por defecto**, así que los 9 × TS2882 los ve
> cualquier consumer que tipe con `tsc` sin los tipos de cliente de su bundler (`vite/client` y
> los de Next.js declaran `*.css`; `tsc` a secas, no). (2) No hacen falta ~37 `.d.ts`: los 9
> exports, wildcard incluido, apuntan su `types` a **un único** stub,
> `dist/styles/css-side-effect.d.ts` (`export {}`), que escribe `vite.lib.config.ts`. El `default`
> de cada export no cambia: Node y los bundlers resuelven el mismo `.css` (medido con Vite 8.4.4:
> `vite build` y el dev server dan una salida idéntica con y sin el stub). El único efecto visible
> es de tipos: un default import de un subpath CSS, que con un comodín `*.css` del consumer tipaba
> (`any` con el workaround de arriba, `{}` con el `declare module '*.css' {}` de `vite/client` y de
> Next.js), pasa a `TS1192`. Es lo correcto, porque Vite 8 tampoco lo construye
> (`MISSING_EXPORT`), y hacerlo antes de 1.0.0 evita meter ese cambio dentro de la 1.x. El
> workaround de arriba ya no hace falta, y dejarlo no rompe nada. Guardas:
> `fixtures/consumer-pack/styles.ts` en `test:consumer-pack` (sin la condición o sin el stub,
> TS 6.0 y 7.1 dan 9 × TS2882 por config) y el stub en `scripts/pack-files.json` (173 rutas).

**Follow-up (no bloquea rc.1)**: promover attw a gate CI con
`--ignore-rules cjs-resolves-to-esm no-resolution` (cubre la matriz de
resolución node_modules cjs/esm/types que publint no valida). publint
sigue siendo el gate primario. Con los tipos CSS ya basta el perfil del
paquete, sin excluir nada: `npx --yes @arethetypeswrong/cli@0.18.6 --pack .
--profile esm-only` sale 0 (2026-12-21). Como one-off con `npx`, no como
devDependency: `@arethetypeswrong/core` 0.18.5 fija `typescript` `5.6.1-rc`
y volvería a meter un TypeScript clásico en el lockfile.

**Estado histórico**: diferido a follow-up post-beta.24 (por el crash de
abajo, ya resuelto).

**Síntoma**: `attw --pack .` y `attw --from-npm <cualquier-paquete>`
fallan con `Cannot read properties of undefined (reading 'filename')` en
máquinas Linux ARM64 (WSL Debian sobre Surface CLANGARM64). El error
ocurre en `node_modules/@arethetypeswrong/core/dist/createPackage.js:230`
donde `data[0]` (resultado de untar) es `undefined`.

**Diagnóstico**: el comentario en `createPackage.js:226` señala que el
extractor usa el streaming API de `fflate`'s `Gunzip` (issue
[101arrowz/fflate#207](https://github.com/101arrowz/fflate/issues/207))
con una implementación que solo captura el último chunk emitido. Para
tarballs grandes (5 MB+ típico de un design system) la API emite
múltiples chunks y la captura pierde data. Hipótesis sin verificar:
fflate decode en ARM64 emite más chunks que x86_64 por características
del JIT V8.

**Workaround actual**: usar `publint` (sin dep fflate, funciona en
ARM64) como gate de validación de exports. Cobertura ~70% de attw —
publint valida exports config + types resolution patterns; attw valida
también node_modules resolution matrix (cjs/esm/types interaction)
que publint no cubre.

**Re-evaluar cuando**:
- Upstream fflate cierre el issue de streaming.
- O attw cambie a otra librería de extracción de tarballs (zlib nativo
  de Node sería suficiente).
- O en spike de 5 min: `bunx @arethetypeswrong/cli@latest --pack .`
  (Bun usa decompresión nativa, podría bypassar fflate).

**No bloquea**: el CI de GitHub Actions corre en Ubuntu x86_64 donde
attw funciona. Si se requiere validación urgente, ejecutar attw vía CI
ad-hoc (workflow_dispatch step).
