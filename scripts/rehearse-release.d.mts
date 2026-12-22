/**
 * Declaration file para `rehearse-release.mjs`. Solo describe la superficie
 * exportada que usan los tests (`src/_audit/release-rehearsal.test.ts`).
 * Mantener en sync manualmente con el script.
 */

/** Ids de los pasos de release.yml que se ensayan, en orden. */
export declare const PASOS: readonly string[];

/** Un paso de release.yml: su `run:` y su `env:` sin resolver, tal como están en el YAML. */
export interface PasoEnsayado {
  run: string;
  env: Record<string, unknown>;
}

/** Los pasos de `PASOS`; lanza si falta alguno o si usa algo que el ensayo no reproduce. */
export declare function extraerPasos(textoWorkflow: string): Record<string, PasoEnsayado | undefined>;

/**
 * Entorno de un paso en un push del tag `v<versión>` sobre `sha`: el del evento
 * y su `env:` con las expresiones resueltas. Lanza ante una que no sabe resolver.
 */
export declare function entornoDePaso(
  env: Record<string, unknown>,
  ctx: { version: string; sha: string; salidas: Record<string, Record<string, string> | undefined> },
): Record<string, string>;
