#!/usr/bin/env node
/**
 * clean-internal-dist.mjs — deja en `dist/` solo los `.d.ts` que ve quien usa la
 * librería.
 *
 * `tsc -p tsconfig.build.json` emite los tipos de todos los módulos, también los
 * de piezas internas. Su `.js` hace falta, porque lo importan los componentes; su
 * `.d.ts`, no: `exports` no deja importarlo, y puede hasta no compilar, como el de
 * `Slot`, que se publicó roto (B34-1).
 *
 * Se quedan los que se alcanzan, de import en import, desde los `types` de
 * `exports`. Lo que al final se publica lo congela `npm run test:pack-files`.
 *
 * Es el último paso de `npm run build`: necesita los imports con su `.js`, que los
 * pone `fix-dts-esm-extensions`. Uno que no lleve a ningún `.d.ts` corta el build.
 */
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const { exports: entradas } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

/** Los destinos de `types` de `exports`, estén bajo las condiciones que estén. */
function tipos(nodo) {
  if (typeof nodo === "string") return [];
  return Object.entries(nodo).flatMap(([condicion, destino]) =>
    condicion === "types" ? [resolve(root, destino)] : tipos(destino),
  );
}

const IMPORT = /\b(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)\.js["']/g;
const porVer = tipos(entradas);
const publicos = new Set();
while (porVer.length > 0) {
  const fichero = porVer.pop();
  if (publicos.has(fichero)) continue;
  publicos.add(fichero);
  for (const [, ruta] of readFileSync(fichero, "utf8").matchAll(IMPORT)) {
    porVer.push(resolve(dirname(fichero), `${ruta}.d.ts`));
  }
}

const internos = readdirSync(dist, { recursive: true })
  .filter((f) => f.endsWith(".d.ts") && !publicos.has(join(dist, f)))
  .sort();
for (const f of internos) rmSync(join(dist, f));

console.log(
  `[clean-internal-dist] ${String(publicos.size)} .d.ts públicos; quitados ${String(internos.length)} internos:\n` +
    internos.map((f) => `  ${f.replaceAll("\\", "/")}`).join("\n"),
);
