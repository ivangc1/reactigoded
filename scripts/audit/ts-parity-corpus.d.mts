/**
 * Declaraciones de `scripts/audit/ts-parity-corpus.mjs` (corpus de paridad TS 6.0.3 → 7.1 del gate
 * `@server-safe`). Las usa `src/_audit/server-safe-ts-parity.test.ts`. Mantener en sync con el script.
 */

export interface ParityModuleRef {
  specifier: string;
  kind: string;
  modulePos: number;
}

/** Valor medido, o el error normalizado (clase + mensaje sin ruta) si la función del gate lanzó. */
export type ParityOutcome<T> = T | { error: string };

export interface ParityVerdict {
  /** `regla@línea` de cada violación de `checkSourceFile`, en orden. */
  check: ParityOutcome<string[]>;
  /** Refs dinámicas que `checkSourceFile` recolecta (`import("lit")` en render). */
  dynRefs: ParityModuleRef[];
  marked: ParityOutcome<boolean>;
  refs: ParityOutcome<ParityModuleRef[]>;
  nearMiss: ParityOutcome<number[]>;
}

export interface ParityCorpusEntry {
  name: string;
  origin: string;
  relPath: string;
  content: string;
  /** Gemelo parseable en TypeScript 6.0.3 (mismo largo) sobre el que se midió `expect`. */
  twin?: string;
  expect: ParityVerdict;
}

export interface ParityCorpus {
  _doc: string;
  oracle: { commit: string; typescript: string; gateSha256: string };
  entries: ParityCorpusEntry[];
}

export type ParityCliDecision = "rechaza" | "audita" | "near-miss" | "salta";

/** Superficie del gate que se mide (la misma en el original y en el port). */
export interface ParityGate<SourceFile> {
  checkSourceFile(
    content: string,
    relPath: string,
    preparsedSourceFile?: undefined,
    dynamicRefsOut?: ParityModuleRef[],
  ): readonly { rule: string; line?: number }[];
  isContentServerSafeMarked(content: string, relPath: string): boolean;
  extractModuleReferences(sourceFile: SourceFile): readonly ParityModuleRef[];
  markerNearMissLines(sourceFile: SourceFile): number[];
}

export declare const CORPUS_PATH: string;
export declare const ORACLE: Readonly<{ commit: string; typescript: string; gateSha256: string }>;

export declare function measureGate<SourceFile>(
  api: { gate: ParityGate<SourceFile>; parse: (relPath: string, text: string) => SourceFile },
  entry: { relPath: string; content: string },
): ParityVerdict;

export declare function cliDecision(verdict: ParityVerdict): ParityCliDecision;
