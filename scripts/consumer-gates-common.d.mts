/**
 * Declaration file para `consumer-gates-common.mjs`. Solo describe la
 * superficie que usa `src/__tests__/consumer-gates-common.test.ts`; los dos
 * gates que lo importan son `.mjs` y no necesitan types. Mantener en sync
 * manualmente con el script.
 */

/** Versiones de TypeScript del consumer cuando `CONSUMER_TS_VERSIONS` no está definida. */
export declare const DEFAULT_CONSUMER_TS_VERSIONS: readonly string[];

/**
 * `CONSUMER_TS_VERSIONS` (versiones exactas separadas por comas, sin
 * duplicados) o el default. Lanza si la variable está vacía o trae un rango/tag.
 */
export declare function consumerTsVersions(
  env?: Record<string, string | undefined>,
): string[];

/** Lanza si faltan `dist/index.js` o `dist/index.d.ts` bajo `repoRoot`. */
export declare function assertDistBuilt(repoRoot: string): void;

/** Ruta al `bin/tsc` del `typescript` instalado en el sandbox. */
export declare function tscBinIn(sandbox: string): string;

/** Versión que declara `tsc --version` dentro del sandbox. */
export declare function tscVersionIn(
  sandbox: string,
  env?: Record<string, string | undefined>,
): string;
