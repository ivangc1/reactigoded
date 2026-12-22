/**
 * consumer-gates-common.mjs — lo que comparten los dos gates de consumer
 * (`test-consumer-pack.mjs` y `test-next-consumer.mjs`).
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * Los dos gates sacaban el `typescript` del sandbox de
 * `installedVersion("typescript")`: el consumer simulado usaba SIEMPRE el
 * TypeScript del repo, y solo ese. Con el repo en TS 6 ningún gate tipaba un
 * consumer con TS 7, y al mover el repo a TS 7 se habría dejado de tipar con
 * TS 6 sin que nada lo dijera. Que el DS soporte una versión de TypeScript es
 * una afirmación sobre los CONSUMERS, no sobre el toolchain del repo: la lista
 * tiene que ser explícita, y la misma en los dos gates.
 *
 * El otro defecto compartido: sin `npm run build` previo, `npm pack`
 * empaqueta un tarball de 4 ficheros (README, CHANGELOG, LICENSE,
 * package.json) y el gate muere después con errores de resolución de tipos
 * que no dicen «no hay build». Medido sobre el árbol de rc.3.
 *
 * ─── Qué ofrece ─────────────────────────────────────────────────────────
 * • `consumerTsVersions()` — `CONSUMER_TS_VERSIONS` (versiones EXACTAS
 *   separadas por comas) o `DEFAULT_CONSUMER_TS_VERSIONS`. Exactas por la
 *   misma razón que el resto de versiones de los sandboxes: el gate es
 *   determinista respecto al repo, no respecto a lo que npm publique hoy.
 * • `assertDistBuilt()` — fail-fast ANTES de `npm pack`.
 * • `tscBinIn()` / `tscVersionIn()` — el `tsc` instalado DENTRO del sandbox y
 *   la versión que él mismo declara. Se invoca por ruta, nunca con
 *   `npx tsc`: si `typescript` faltara, `npx` en CI instala sin preguntar el
 *   paquete `tsc` del registro, que no es TypeScript.
 *
 * ─── Contrato ───────────────────────────────────────────────────────────
 * Módulo sin efectos al importarse (lo importa también un test unitario).
 * Fallback: ERROR. Una lista vacía, un rango o un tag (`latest`) lanzan: un
 * gate que no sabe qué medir no está pasando.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

/**
 * Versiones de TypeScript con las que se tipa el consumer si no se pide otra
 * cosa: una por línea soportada en 1.0.0, y cada una con defaults distintos
 * que tocan a un consumer. 5.9 (última 5.x): `@types/*` automáticos y
 * `noUncheckedSideEffectImports` apagado. 6.0: `types: []` y
 * `noUncheckedSideEffectImports` encendido por defecto. 7.1: el compilador
 * nativo, sin Compiler API JS (rompe el typecheck por defecto de Next 16.2,
 * medido con 16.2.12). La sección
 * «TypeScript» del README documenta exactamente esta lista: si cambia, el
 * README cambia en el mismo PR.
 */
export const DEFAULT_CONSUMER_TS_VERSIONS = Object.freeze(["5.9.3", "6.0.3", "7.1.2"]);

const EXACTA = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/**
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
        "Un rango o un tag haría que el gate midiera algo distinto cada día.",
    );
  }
  return [...new Set(versiones)];
}

/**
 * Lanza si `dist/` no tiene lo mínimo para empaquetar un artefacto real.
 *
 * El mensaje no lleva el nombre del gate: cada gate ya lo antepone al suyo.
 *
 * @param {string} repoRoot
 */
export function assertDistBuilt(repoRoot) {
  const requeridos = ["dist/index.js", "dist/index.d.ts"];
  const faltan = requeridos.filter((f) => !existsSync(join(repoRoot, f)));
  if (faltan.length > 0) {
    throw new Error(
      `falta ${faltan.join(" y ")}. Ejecuta \`npm run build\` antes: \`npm pack\` NO ` +
        "construye, y sin build el tarball sale con 4 ficheros y el fallo aparece después " +
        "como errores de tipos que no dicen la causa.",
    );
  }
}

/** @param {string} sandbox */
export function tscBinIn(sandbox) {
  return join(sandbox, "node_modules", "typescript", "bin", "tsc");
}

/**
 * La versión que declara el `tsc` del sandbox (`tsc --version`), no la del
 * `package.json` pedido: es lo que de verdad va a tipar.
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
