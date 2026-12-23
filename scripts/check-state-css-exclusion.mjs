#!/usr/bin/env node
/**
 * check-state-css-exclusion.mjs — los componentes no usan utilidades con estado (H-07).
 *
 * `state.css` es opcional y pesa unos 810 KB con gzip. Un componente que emitiera
 * `hover:ig-bg-brand` se vería a medias sin ella, así que los suyos están en
 * `igoded-components.css`.
 *
 * Busca `<prefijo>:ig-` en el JS publicado, con los prefijos de `lib/estados.mjs`. No
 * hay excepciones: una coincidencia es un fallo.
 *
 * Invoker: `npm run test:state-css-exclusion`, en `verify:unit` y en el CI. Necesita
 * `dist/` (`npm run build`).
 */
import { ESTADOS } from "./lib/estados.mjs";
import { jsPublicado } from "./lib/js-publicado.mjs";

const js = jsPublicado();
const prefijos = Object.keys(ESTADOS);
const usados = prefijos.map((prefijo) => js.indexOf(`${prefijo}:ig-`)).filter((donde) => donde !== -1);

if (usados.length > 0) {
  console.error("✖ El JS publicado usa utilidades con estado, que solo existen con `state.css`:\n");
  for (const donde of usados) console.error(`  …${js.slice(Math.max(0, donde - 40), donde + 60).replaceAll("\n", "\\n")}…`);
  console.error("\n  Pon ese estado en la clase del componente, en `igoded-components.css`.");
  process.exit(1);
}
console.log(`✓ el JS publicado no usa utilidades con estado (${String(prefijos.length)} prefijos)`);
