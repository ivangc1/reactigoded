/**
 * consumer-gates-common.mjs — lo que comparten `test-consumer-pack.mjs` y
 * `test-next-consumer.mjs`, que instalan el paquete en un proyecto limpio.
 *
 * No hace nada al importarse: lo importa también una prueba unitaria.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

/**
 * La última de cada línea de TypeScript que admite la librería. No son la de este repo: con cada una
 * cambian las opciones por defecto del proyecto que instala el paquete.
 *  • 5.9: carga todos los `@types/*` y no mira los imports de solo efecto (los de CSS).
 *  • 6.0: no carga ninguno (`types: []`) y sí los mira (`noUncheckedSideEffectImports`).
 *  • 7.1: igual, con el compilador nativo.
 * La sección «TypeScript» del README dice esta misma lista.
 */
export const DEFAULT_CONSUMER_TS_VERSIONS = Object.freeze(["5.9.3", "6.0.3", "7.1.2"]);

const EXACTA = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/**
 * Las de `CONSUMER_TS_VERSIONS` (exactas, separadas por comas) o, si no está, las de arriba.
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {string[]}
 */
export function consumerTsVersions(env = process.env) {
  const crudo = env.CONSUMER_TS_VERSIONS;
  if (crudo === undefined) return [...DEFAULT_CONSUMER_TS_VERSIONS];
  const versiones = crudo
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  if (versiones.length === 0) {
    throw new Error(
      "CONSUMER_TS_VERSIONS está definida pero vacía. Sin la variable se usa el default " +
        `(${DEFAULT_CONSUMER_TS_VERSIONS.join(",")}); vacía no significa «ninguna».`,
    );
  }
  const malas = versiones.filter((v) => !EXACTA.test(v));
  if (malas.length > 0) {
    throw new Error(
      `CONSUMER_TS_VERSIONS solo admite versiones exactas (p. ej. 7.1.2): ${malas.join(", ")}. ` +
        "Con un rango o un tag se probaría algo distinto cada día.",
    );
  }
  return [...new Set(versiones)];
}

/**
 * Lanza si falta `npm run build`: `npm pack` no construye, y haría un paquete sin código.
 *
 * @param {string} repoRoot
 */
export function assertDistBuilt(repoRoot) {
  const requeridos = ["dist/index.js", "dist/index.d.ts"];
  const faltan = requeridos.filter((f) => !existsSync(join(repoRoot, f)));
  if (faltan.length > 0) {
    throw new Error(
      `falta ${faltan.join(" y ")}. Ejecuta \`npm run build\` antes.`,
    );
  }
}

/**
 * El `tsc` instalado en ese proyecto. Se lanza por su ruta y no con `npx tsc`: si faltara
 * `typescript`, `npx` instalaría el paquete `tsc` del registro, que no es TypeScript.
 *
 * @param {string} sandbox
 */
export function tscBinIn(sandbox) {
  return join(sandbox, "node_modules", "typescript", "bin", "tsc");
}

/**
 * La versión que declara ese `tsc`, que es la que va a compilar, y no la que se pidió.
 *
 * @param {string} sandbox
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
export function tscVersionIn(sandbox, env = process.env) {
  const bin = tscBinIn(sandbox);
  if (!existsSync(bin)) {
    throw new Error(`no hay typescript instalado en el sandbox (${bin} no existe)`);
  }
  const salida = execFileSync(process.execPath, [bin, "--version"], {
    cwd: sandbox,
    encoding: "utf8",
    env,
  });
  const m = /Version\s+(\S+)/.exec(salida);
  if (!m?.[1]) throw new Error(`\`tsc --version\` no devolvió una versión: ${salida.trim()}`);
  return m[1];
}
