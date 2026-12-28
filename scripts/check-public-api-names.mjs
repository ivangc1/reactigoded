#!/usr/bin/env node
/**
 * check-public-api-names.mjs — los nombres públicos del CSS no cambian por descuido.
 *
 * `src/_audit/public-api-names.json` los enumera. Contra lo que se publica (`dist/`):
 *
 *  - todo nombre de la lista existe: renombrar o borrar uno sin querer falla aquí;
 *  - toda clase de la hoja de componentes y de la de tokens, toda variable que leen con un valor por
 *    defecto la primera o `reset.css`, y todo atributo `data-*` que pone el JS, está en la lista: uno nuevo
 *    entra a propósito;
 *  - toda clase cumple la norma de `docs/CSSAPI.mdx`: empieza por el nombre de su componente, o es de las
 *    que valen para todos.
 *
 * Quitar un nombre de la lista rompe a quien lo usa: exige una versión MAYOR y su entrada en el
 * CHANGELOG. Eso lo mira quien revisa el PR, no este script.
 *
 * Necesita el build: `npm run verify:unit` lo pone delante. Lo que el build quita no se publica.
 */
import { readFileSync, existsSync, globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { jsPublicado } from "./lib/js-publicado.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lee = (p) => readFileSync(resolve(root, p), "utf8");

const HOJA = "dist/styles/igoded-components.css";
if (!existsSync(resolve(root, HOJA))) {
  console.error(`ERROR: ${HOJA} no existe. Ejecuta antes \`npm run build\`.`);
  process.exit(1);
}

const json = JSON.parse(lee("src/_audit/public-api-names.json"));
const css = globSync("dist/styles/*.css", { cwd: root }).map(lee).join("\n");
// Sin comentarios: un nombre que solo se cita en un JSDoc no se emite.
const js = jsPublicado();
const nombres = (texto, patron) => new Set([...texto.matchAll(patron)].map((m) => m[1]));

const clases = nombres(lee(HOJA) + lee("dist/styles/igoded-tokens.css"), /\.(ig-[a-z0-9-]+)/g);
// Las que mezcla la propia hoja con el color de un componente (`--ig-alert-tint`) son suyas: se quedan sin valor si no
// hay color, y vale el que se les da al leerlas.
const mezclas = nombres(lee(HOJA), /(--ig-[a-z0-9-]+)\s*:[^;}]*var\(--ig-tone\)/g).add("--ig-toned");
// Las de un componente y la de los enlaces no se declaran: se leen con lo que valen si nadie las pone, `var(--ig-x, 1rem)`.
const abiertas = nombres(lee(HOJA) + lee("dist/styles/igoded-reset.css"), /var\(\s*(--ig-[a-z0-9-]+)\s*,/g).difference(mezclas);
// Una lectura sin valor por defecto no cuenta: puede ser de un token que se ha borrado.
const tokens = nombres(css, /(--ig-[a-z0-9-]+)\s*:/g).union(abiertas);
// Los `data-floating-ui-*` los pone Floating UI: aquí solo se leen.
const atributos = nombres(js, /(data-(?!floating-ui-)[a-z0-9-]+)/g);

/** @type {string[]} */
const faltan = [
  ...json.classes.filter((c) => !clases.has(c)).map((c) => `clase .${c}`),
  ...json.tokensTier2.filter((t) => !tokens.has(t)).map((t) => `token ${t}`),
  ...json.dataAttributes.filter((a) => !atributos.has(a)).map((a) => `atributo ${a}`),
  // Las escribe el JS y las lee el CSS: sin una de las dos mitades, el nombre ya no hace nada.
  ...json.componentCustomProperties
    .filter((p) => !js.includes(p) || !css.includes(`var(${p}`))
    .map((p) => `propiedad ${p}, que pone el JS y lee el CSS`),
];

const variables = [...json.tokensTier2, ...json.componentCustomProperties];
const sobran = [
  ...[...clases].filter((c) => !json.classes.includes(c)).map((c) => `clase .${c}`),
  ...[...abiertas].filter((v) => !variables.includes(v)).map((v) => `variable ${v}`),
  ...[...atributos].filter((a) => !json.dataAttributes.includes(a)).map((a) => `atributo ${a}`),
];

// `Button` es `ig-btn`. El color, la × de cerrar e `ig-sr-only` no son de ninguno: valen para todos.
const kebab = (nombre) => nombre.replace(/(?<=[a-z])(?=[A-Z])/g, "-").toLowerCase();
const componentes = json.exports["."].values.filter((n) => /^[A-Z]/.test(n)).map(kebab);
const raices = ["btn", ...componentes].map((r) => `ig-${r}`);
const sinComponente = json.classes.filter(
  (c) => !/^ig-(sr-only$|tone-|close(-|$))/.test(c) && !raices.some((r) => c === r || c.startsWith(`${r}-`)),
);

const problemas = [
  ["ya no existe(n) en dist y está(n) en la lista", faltan],
  ["de las hojas de componentes, de tokens o de `reset.css`, o del JS, que no está(n) en la lista", sobran],
  ["que no empieza(n) por el nombre de un componente", sinComponente.map((c) => `clase .${c}`)],
].filter(([, lista]) => lista.length > 0);

if (problemas.length > 0) {
  for (const [que, lista] of problemas) {
    console.error(`\n✖ public-api-names: ${String(lista.length)} nombre(s) ${que}:\n`);
    for (const nombre of lista) console.error(`  − ${nombre}`);
  }
  console.error(
    "\nSi es a propósito, cambia src/_audit/public-api-names.json. Quitar o renombrar uno es un\n" +
      "cambio que rompe: versión MAYOR y entrada en el CHANGELOG.",
  );
  process.exit(1);
}

console.log(
  `✓ public-api-names: ${String(json.classes.length)} clases, ${String(json.tokensTier2.length)} tokens, ` +
    `${String(json.dataAttributes.length)} atributos y ${String(json.componentCustomProperties.length)} propiedades. ` +
    `Existen todos y no falta ninguno de los componentes.`,
);
