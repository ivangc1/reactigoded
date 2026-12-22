/**
 * Declaration file para `registry-snapshot.mjs`. Solo describe la superficie
 * exportada que usan los tests (`src/_audit/registry-snapshot.test.ts`).
 * Mantener en sync manualmente con el script.
 */
import type { NpmMeta } from "./verify-provenance.mjs";

/** Documento de `npm view <pkg> dist-tags --json`: canal → versión. */
export type DistTags = Record<string, string>;

export interface LecturaDistTags {
  distTags: DistTags;
  /** `true` si `distTags[distTag] === version` antes de agotar la espera. */
  coherente: boolean;
  /** Lecturas hechas, contando la que dio la respuesta. */
  intentos: number;
}

/**
 * Lee los dist-tags hasta que `distTags[distTag] === version` o se agote
 * `limite`. Agotada la espera con el documento leído, devuelve
 * `coherente: false` (decide el guard del workflow); lanza si no se pudo leer.
 */
export declare function leerDistTags(
  opts: { pkg: string; version: string; distTag: string },
  io?: {
    /** Devuelve la salida cruda de `npm view <pkg> dist-tags --json`. */
    ejecutar?: () => string | Promise<string>;
    dormir?: (ms: number) => Promise<void>;
    /** Instante absoluto (ms) en que se agota la espera. Sin él: sin espera. */
    limite?: number;
    log?: (linea: string) => void;
  },
): Promise<LecturaDistTags>;

interface Io {
  /** Sustituye a npm: recibe los argumentos de `npm` y devuelve su stdout. */
  ejecutar?: (args: string[]) => string | Promise<string>;
  dormir?: (ms: number) => Promise<void>;
  log?: (linea: string) => void;
}

/**
 * Lee la versión con espera y devuelve su documento; lanza si no está o si no
 * se pudo leer. Es lo que hace `--check-exists`.
 */
export declare function leerVersion(
  opts: { pkg: string; version: string; waitForPublish: number },
  io?: Io & { limite?: number },
): Promise<NpmMeta>;

/** Las dos lecturas (versión y dist-tags) con UN presupuesto. */
export declare function tomarInstantanea(
  opts: { pkg: string; version: string; distTag: string; waitForPublish: number },
  io?: Io,
): Promise<LecturaDistTags & { meta: NpmMeta; espera: number }>;

export interface ParsedArgs {
  version: string | undefined;
  pkg: string | undefined;
  distTag: string | undefined;
  /** `NaN` si la flag va sin valor, vacía o no es un número. */
  waitForPublish: number;
  metaOut: string | undefined;
  distTagsOut: string | undefined;
  checkExists: boolean;
}

export declare function parseArgs(argv: string[]): ParsedArgs;

/** Qué está mal en la invocación (la CLI sale 2), o `null` si se puede leer. */
export declare function errorDeUso(opts: ParsedArgs): string | null;
