#!/usr/bin/env node
/**
 * check-public-api-signatures.mjs — ninguna firma publicada cambia sin que se vea en el PR.
 *
 * `check-public-api-exports.mjs` guarda los NOMBRES que se exportan. Quitar una prop, estrechar un
 * tipo o cambiar un valor de una unión los deja a todos en su sitio y rompe igual a quien usa la
 * librería. Las fixtures tampoco lo ven, salvo que usen justo esa prop.
 *
 * Aquí se guardan los `.d.ts` a los que se llega desde `exports`, sin comentarios ni espacios, en
 * `src/_audit/public-api-signatures.txt`. Tocar un comentario no molesta; añadir, quitar o cambiar
 * una prop, sí: el gate enseña las líneas, y al guardarlas (`-- --seed`) quedan en el diff del PR,
 * donde se decide si la versión es mayor, menor o de parche.
 *
 * Corre después de `npm run build`: lee `dist/`. Con `--root <dir>`, el de otro paquete: así lo prueba
 * `src/_audit/public-api-signatures.test.ts`.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values: opciones } = parseArgs({ options: { root: { type: "string" }, seed: { type: "boolean" } } });
const root = resolve(opciones.root ?? join(import.meta.dirname, ".."));
const GUARDADO = "src/_audit/public-api-signatures.txt";
const SEMBRAR = "npm run test:public-api-signatures -- --seed";

/** Los `.d.ts` que nombra `exports`, a cualquier profundidad. */
function entradas(valor) {
  if (typeof valor === "string") return valor.endsWith(".d.ts") ? [join(root, valor)] : [];
  return Object.values(valor ?? {}).flatMap(entradas);
}

const COMILLAS = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/;
/** Cambia solo lo que no va entre comillas: ahí, un `//` no es un comentario, y un espacio de más es otro valor. */
const fueraDeComillas = (codigo, patron, por) =>
  codigo.replace(new RegExp(`(${COMILLAS.source})|${patron.source}`, "g"), (_, texto = por) => texto);

/**
 * Las líneas con código de un `.d.ts`. Qué props desestructura una función es cosa suya: el contrato
 * es el tipo que va detrás.
 */
function lineas(codigo) {
  return fueraDeComillas(codigo, /\/\*[\s\S]*?\*\/|\/\/.*/, "")
    .split("\n")
    .map((linea) => fueraDeComillas(linea.trim(), /\s+/, " ").replace(/^(export declare function [^(]+\()\{.*?\}(?=: )/, "$1{…}"))
    .filter(Boolean);
}

/** @type {Map<string, string[]>} */
const ficheros = new Map();
const cola = entradas(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).exports);
while (cola.length > 0) {
  const ruta = cola.pop();
  const nombre = relative(root, ruta).replaceAll("\\", "/");
  if (ficheros.has(nombre)) continue;
  if (!existsSync(ruta)) {
    console.error(`✖ public-api-signatures: no existe ${nombre}. ¿Falta \`npm run build\`?`);
    process.exit(1);
  }
  const suyas = lineas(readFileSync(ruta, "utf8"));
  ficheros.set(nombre, suyas);
  for (const [, , otro] of suyas.join("\n").matchAll(/(?:from|import\(|^import) ?(["'])(\.[^"']+)\1/gm)) {
    cola.push(join(dirname(ruta), otro.replace(/\.js$/, ".d.ts")));
  }
}

const hoy = [...ficheros]
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .flatMap(([nombre, suyas]) => [`// ${nombre}`, ...suyas, ""])
  .join("\n");

if (opciones.seed) {
  writeFileSync(join(root, GUARDADO), hoy);
  console.log(`✓ public-api-signatures: guardadas las firmas de ${String(ficheros.size)} ficheros.`);
  process.exit(0);
}

if (!existsSync(join(root, GUARDADO))) {
  console.error(`✖ public-api-signatures: falta ${GUARDADO}. Se escribe con \`${SEMBRAR}\`.`);
  process.exit(1);
}
const guardado = readFileSync(join(root, GUARDADO), "utf8").replaceAll("\r\n", "\n");
if (guardado === hoy) {
  console.log(`✓ public-api-signatures: sin cambios en ${String(ficheros.size)} ficheros.`);
  process.exit(0);
}

const antes = new Map(
  guardado.split("\n\n").filter(Boolean).map((trozo) => {
    const [nombre = "", ...suyas] = trozo.trim().split("\n");
    return [nombre.slice(3), suyas];
  }),
);
console.error("✖ public-api-signatures: han cambiado las firmas que se publican.\n");
for (const nombre of [...new Set([...antes.keys(), ...ficheros.keys()])].sort()) {
  const quitadas = [...(antes.get(nombre) ?? [])];
  const ahora = ficheros.get(nombre) ?? [];
  if (quitadas.join("\n") === ahora.join("\n")) continue;
  const nuevas = ahora.filter((linea) => {
    const i = quitadas.indexOf(linea);
    if (i >= 0) quitadas.splice(i, 1);
    return i < 0;
  });
  console.error(`  ${nombre}`);
  for (const linea of quitadas) console.error(`    − ${linea}`);
  for (const linea of nuevas) console.error(`    + ${linea}`);
  if (quitadas.length + nuevas.length === 0) console.error("    (las mismas líneas, en otro orden)");
}
console.error(
  `\nSi es lo que quieres, guárdalas con \`${SEMBRAR}\` y cuéntalo en el CHANGELOG.\n` +
    "Quitar o cambiar algo pide una versión mayor; añadir algo opcional, una menor.",
);
process.exit(1);
