/**
 * El JavaScript que recibe una app que lo importa todo: `dist/index.js` y los
 * ficheros a los que lleva, juntos y minificados.
 *
 * Los ficheros de `dist/` conservan el JSDoc de `src`. Un gate que busca un
 * nombre en ellos daría por bueno uno que ya solo se cita en un comentario; en
 * el resultado de esbuild no queda ninguno.
 */
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildSync } from "esbuild";

const root = resolve(import.meta.dirname, "../..");

/**
 * @param {"production" | "development"} modo el `NODE_ENV` con que construye la app.
 * @returns {string}
 */
export function jsPublicado(modo = "production") {
  if (!existsSync(join(root, "dist/index.js"))) {
    throw new Error("no existe dist/index.js. Este gate corre DESPUÉS de `npm run build`.");
  }
  return buildSync({
    absWorkingDir: root,
    entryPoints: ["dist/index.js"],
    bundle: true,
    format: "esm",
    packages: "external",
    minify: true,
    legalComments: "none",
    define: { "process.env.NODE_ENV": JSON.stringify(modo) },
    write: false,
  }).outputFiles[0].text;
}
