/**
 * Declaraciones de `scripts/lib/ts-api.mjs` (adaptador único a la API de
 * TypeScript 7.1). Mantener en sync con el script. Los tipos vienen de la
 * superficie pública de 7.1 (`typescript/ast`, `typescript/sync`).
 */
import type {
  Expression,
  NumericLiteral,
  PropertyAssignment,
  PropertyName,
  ScriptKind,
  SourceFile,
  StringLiteral,
} from "typescript/ast";
import type { API, APIOptions, Diagnostic } from "typescript/sync";

/** Major.minor de TypeScript con la que se validaron los gates (corpus de paridad con TS 6.0.3). */
export declare const VALIDATED_TS_MAJOR_MINOR: "7.1";

/**
 * `typescript` tal como lo cargó `loadTypeScript`: versión + módulos, o `error` (`[ts-api] …`). Con otra
 * major.minor no lleva módulos (no se cargan).
 */
export interface LoadedTypeScript {
  version?: string;
  versionMajorMinor?: string;
  sync?: typeof import("typescript/sync");
  fs?: typeof import("typescript/fs");
  ast?: typeof import("typescript/ast");
  error?: Error;
}

/** Importador por defecto de `loadTypeScript` (especificadores literales). */
export declare function importTypeScriptModule(
  specifier: "typescript" | "typescript/sync" | "typescript/fs" | "typescript/ast",
): Promise<unknown>;

/** Carga `typescript` y sus subpaths sin lanzar nunca. Seam de test: `importModule`. */
export declare function loadTypeScript(
  importModule?: (specifier: string) => Promise<unknown>,
): Promise<LoadedTypeScript>;

/**
 * Instancia NUEVA (arranca un `tsc --api`); quien la crea la cierra. Lanza `[ts-api] …` si la versión no es la
 * validada, si falta un módulo de `typescript` o si el binario no arranca. `seam.typescript`: solo tests.
 */
export declare function createTsApi(
  options?: APIOptions,
  seam?: { typescript?: LoadedTypeScript },
): API;
/** Instancia compartida del proceso: perezosa, cerrada en `exit`. */
export declare function getTsApi(): API;
/** Cierra la instancia compartida (idempotente). */
export declare function closeTsApi(): void;

export declare function scriptKindFromFileName(fileName: string): ScriptKind;

/** AST completo (parent + jsDoc). El lease remoto ya está liberado: sirve para sintaxis, no para símbolos. */
export declare function parseSourceFile(
  fileName: string,
  text: string,
  scriptKind?: ScriptKind,
): SourceFile;

/** `parseConfigFileTextToJson` con el error ya aplanado a texto. */
export declare function parseJsonConfigText(
  fileName: string,
  text: string,
): { config: unknown; error?: string };

/** Diagnósticos sintácticos + semánticos de un fichero virtual (capa en memoria sobre la raíz del repo). */
export declare function virtualFileDiagnostics(
  fileName: string,
  text: string,
  compilerOptions: Record<string, unknown>,
): readonly Diagnostic[];

/** `name: initializer` con la firma de 7.1 (modifiers, name, postfixToken, type, initializer). */
export declare function synthPropertyAssignment(
  name: string | PropertyName,
  initializer: Expression,
): PropertyAssignment;
export declare function synthStringLiteral(text: string): StringLiteral;
export declare function synthNumericLiteral(value: number): NumericLiteral;
