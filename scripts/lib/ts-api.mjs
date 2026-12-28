/**
 * ts-api.mjs — adaptador ÚNICO del repo a la API de TypeScript 7.1.
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * Desde 7.0 el paquete `typescript` ya no es el compilador en JS: su entry
 * `"."` solo exporta `{ version, versionMajorMinor }`. La API vive en subpaths:
 *
 *   • `typescript/ast` (+ `/factory`) — EN PROCESO, JS puro: guards `is*`,
 *     enums (`SyntaxKind`, `NodeFlags`…), scanner de comentarios, JSDoc, factory.
 *   • `typescript/sync` — FUERA DE PROCESO: arranca `tsc --api` (el binario
 *     nativo del paquete de plataforma) y le habla síncronamente por pipe.
 *     Parsear, crear programas y preguntar al checker pasa por ahí.
 *
 * Los gates importan los guards/enums directamente de `typescript/ast` /
 * `typescript/sync` (superficie pública de 7.1, documentada upstream). Lo que
 * NO es superficie trivial vive aquí, en un solo sitio y con tests propios
 * (`src/__tests__/ts-api.test.ts`):
 *
 *   1. CICLO DE VIDA. Una única instancia de `API` por proceso (o worker),
 *      creada en el primer uso y cerrada al salir. Sin esto cada gate
 *      arrancaría su propio `tsc --api` y podría dejarlo vivo.
 *   2. FAIL-LOUD. Si el binario nativo no arranca (paquete de plataforma
 *      ausente, `--omit=optional`, arquitectura sin soporte) se lanza un error
 *      `[ts-api] …` que dice qué falta — nunca un TypeError críptico a mitad
 *      de un gate.
 *   3. FIRMAS DE FACTORY. 7.1 cambió `createPropertyAssignment`,
 *      `createStringLiteral` y `createNumericLiteral`. Llamarlas con los
 *      argumentos de TS 6 NO lanza: construye nodos malformados (medido:
 *      `createPropertyAssignment(key, value)` deja `name = value` e
 *      `initializer = undefined`) → falsos negativos silenciosos en el gate de
 *      markers. Los helpers `synth*` encapsulan la firma nueva y validan.
 *   4. VERSIÓN VALIDADA. Los gates se validaron en TypeScript 7.1 contra el
 *      gate original sobre 6.0.3 (src/_audit/server-safe-ts-parity.test.ts).
 *      Otra major.minor puede cambiar el AST o el parser JSDoc SIN romper un
 *      solo test heredado (pasó de 6 a 7.1: huecos, `<T>x`, fase del import,
 *      fences ```), así que `createTsApi` falla en voz alta con cualquier
 *      versión que no sea `VALIDATED_TS_MAJOR_MINOR` hasta que alguien pase el
 *      corpus de paridad con la nueva y suba la constante.
 *
 * ─── Contrato de invocación ─────────────────────────────────────────────
 * • Lo importan los gates `check-server-safe-markers`, `check-dist-dts`,
 *   `check-public-api-exports`, `check-public-api-signatures`,
 *   `check-emitted-classes` y los tests que parsean
 *   (`src/_audit/server-safe-gate.test.ts`, `ts-api.test.ts`,
 *   `server-safe-ts-parity.test.ts`).
 * • Requiere `typescript` 7.1.x con su paquete de plataforma
 *   (`@typescript/typescript-<os>-<arch>`, optionalDependency de `typescript`).
 * • Si falla: excepción `[ts-api] …`; el gate que la recibe sale con exit ≠ 0.
 *   Cubre versión no validada, `typescript` o uno de sus subpaths ausente y
 *   binario nativo que no arranca. Límite: un gate que importa ÉL MISMO
 *   `typescript/ast` o `typescript/sync` de forma estática (hoy los cinco)
 *   sigue muriendo con el `ERR_MODULE_NOT_FOUND` crudo de Node si falta el
 *   subpath (p. ej. con TypeScript 6 instalado): el link del módulo falla antes
 *   de que corra este adaptador. También es exit ≠ 0.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

/**
 * Raíz del repo (este fichero vive en `scripts/lib/`). Sin `new URL(…)`: bajo el entorno happy-dom de
 * vitest el `URL` global es el de happy-dom y `fileURLToPath` lo rechaza.
 */
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * Major.minor de TypeScript con la que se validaron los gates AST: paridad con el gate original sobre
 * TypeScript 6.0.3, medida por el corpus de `src/_audit/server-safe-ts-parity.test.ts`. Cambiarla es aceptar
 * otra versión: solo junto con ese corpus y `npm run verify` en verde con la versión nueva.
 */
export const VALIDATED_TS_MAJOR_MINOR = "7.1";

/** Motivo de un error ajeno, sin el punto final (el mensaje `[ts-api]` pone el suyo: nada de "disk.."). */
function reasonOf(cause) {
  return (cause instanceof Error ? cause.message : String(cause)).replace(/[\s.]+$/u, "");
}

// Imports con especificador LITERAL (los resuelven Node, Vite y cualquier bundler); los usa `loadTypeScript`.
const TS_MODULES = {
  typescript: () => import("typescript"),
  "typescript/sync": () => import("typescript/sync"),
  "typescript/fs": () => import("typescript/fs"),
  "typescript/ast": () => import("typescript/ast"),
};

/**
 * Importador por defecto de `loadTypeScript` (exportado para que un test lo envuelva).
 *
 * @param {"typescript" | "typescript/sync" | "typescript/fs" | "typescript/ast"} specifier
 * @returns {Promise<any>}
 */
export function importTypeScriptModule(specifier) {
  return TS_MODULES[specifier]();
}

/**
 * Carga `typescript` (su entry `"."` da `version` y `versionMajorMinor`) y los subpaths que usa el adaptador.
 * Import DINÁMICO a propósito: uno estático fallaría en el LINK del módulo con un `ERR_MODULE_NOT_FOUND` crudo,
 * antes de que corra una línea de este adaptador (`typescript` ausente, o una 6.x, que no tiene
 * `typescript/sync` ni `typescript/ast`). Con otra major.minor no carga los subpaths: `createTsApi` va a
 * rechazar esa versión igualmente. Nunca lanza: devuelve los módulos, o `error` con un `[ts-api] …` que
 * lanzan `createTsApi` y los helpers al usarse.
 *
 * Seam de test: `importModule` (por defecto, `importTypeScriptModule`).
 *
 * @param {(specifier: string) => Promise<any>} [importModule]
 */
export async function loadTypeScript(importModule = importTypeScriptModule) {
  /** @param {string} specifier @param {unknown} cause @param {string} [version] */
  const moduleError = (specifier, cause, version) => {
    const code = /** @type {{ code?: unknown } | undefined} */ (cause)?.code;
    const missing = code === "ERR_MODULE_NOT_FOUND" || code === "ERR_PACKAGE_PATH_NOT_EXPORTED";
    return new Error(
      `[ts-api] ${missing ? "falta el módulo" : "no se pudo cargar"} \`${specifier}\`` +
        `${version === undefined ? "" : ` (typescript ${version} instalado)`}: ${reasonOf(cause)}. ` +
        `Requiere \`typescript\` ${VALIDATED_TS_MAJOR_MINOR}.x en node_modules (\`npm ci\`).`,
      { cause },
    );
  };
  let entry;
  try {
    entry = await importModule("typescript");
  } catch (cause) {
    return { error: moduleError("typescript", cause) };
  }
  // CJS (`lib/version.cjs`): Node expone los named exports y también `default`.
  const version = entry?.version ?? entry?.default?.version;
  const versionMajorMinor = entry?.versionMajorMinor ?? entry?.default?.versionMajorMinor;
  if (versionMajorMinor !== VALIDATED_TS_MAJOR_MINOR) return { version, versionMajorMinor };
  const loaded = { version, versionMajorMinor };
  for (const [key, specifier] of [
    ["sync", "typescript/sync"],
    ["fs", "typescript/fs"],
    ["ast", "typescript/ast"],
  ]) {
    try {
      loaded[key] = await importModule(specifier);
    } catch (cause) {
      return { version, versionMajorMinor, error: moduleError(specifier, cause, version) };
    }
  }
  return loaded;
}

/** `typescript` de este proceso, cargado una vez al importar el adaptador (ver `loadTypeScript`). */
const installedTypeScript = await loadTypeScript();

/**
 * Los módulos de `typescript` si la versión es la validada y cargaron; si no, el error `[ts-api]`.
 *
 * @param {Awaited<ReturnType<typeof loadTypeScript>>} typescript
 */
function usableTypeScript(typescript) {
  if (typescript.versionMajorMinor !== VALIDATED_TS_MAJOR_MINOR) {
    throw (
      typescript.error ??
      new Error(
        `[ts-api] typescript ${String(typescript.version ?? "de versión desconocida")} instalado, pero los gates ` +
          `AST se validaron en TypeScript ${VALIDATED_TS_MAJOR_MINOR}.x (paridad con el gate original sobre ` +
          `TypeScript 6.0.3). Otra versión puede cambiar el AST o el parser JSDoc sin que falle ningún test ` +
          `heredado. Para aceptarla: sube VALIDATED_TS_MAJOR_MINOR en scripts/lib/ts-api.mjs y pasa el corpus ` +
          `de paridad (npx vitest run --project unit src/_audit/server-safe-ts-parity.test.ts) y npm run verify ` +
          `con la versión nueva; si no, vuelve a ${VALIDATED_TS_MAJOR_MINOR}.x (npm ci).`,
      )
    );
  }
  if (typescript.error) throw typescript.error;
  return typescript;
}

/** @type {import("typescript/sync").API | undefined} */
let sharedApi;
let exitHookInstalled = false;

/**
 * Crea una instancia NUEVA de la API (arranca un `tsc --api`). La pide quien
 * necesite aislamiento (tests); el resto usa `getTsApi()`. Quien la crea la
 * cierra con `api.close()`.
 *
 * Antes de arrancar nada exige la versión validada y los módulos cargados
 * (`[ts-api] …` si no). `seam.typescript` sustituye al `typescript` instalado
 * (lo que devuelve `loadTypeScript`): solo para tests.
 *
 * @param {import("typescript/sync").APIOptions} [options]
 * @param {{ typescript?: Awaited<ReturnType<typeof loadTypeScript>> }} [seam]
 * @returns {import("typescript/sync").API}
 */
export function createTsApi(options = {}, { typescript = installedTypeScript } = {}) {
  const { sync } = usableTypeScript(typescript);
  /** @type {import("typescript/sync").API | undefined} */
  let api;
  try {
    // Ruta explícita inexistente → fallar ANTES de spawnear: el canal síncrono de 7.1 no escucha el
    // evento `error` del hijo, así que un `spawn ENOENT` llegaría después como excepción no capturada
    // (y en Windows tras ~5 s de reintentos del named pipe). La ruta por defecto la valida el propio
    // `typescript` (getExePath) de forma síncrona antes de spawnear.
    if (options.tsserverPath !== undefined && !existsSync(options.tsserverPath)) {
      throw new Error(`ejecutable no encontrado: ${options.tsserverPath}`);
    }
    api = new sync.API({ cwd: REPO_ROOT, ...options });
    // Handshake: fuerza `initialize` y un request real. Si el binario arrancó
    // pero no habla el protocolo, se sabe AQUÍ y no a mitad de un gate.
    api.parseConfigFileTextToJson("tsconfig.json", "{}");
    return api;
  } catch (cause) {
    try {
      api?.close();
    } catch {
      // el proceso puede no haber llegado a existir
    }
    throw new Error(
      `[ts-api] no se pudo arrancar la API nativa de TypeScript (\`tsc --api\`): ${reasonOf(cause)}. ` +
        `Requiere \`typescript\` ${VALIDATED_TS_MAJOR_MINOR}.x y su binario de plataforma ` +
        `\`@typescript/typescript-${process.platform}-${process.arch}\` (optionalDependency de ` +
        `\`typescript\`: no instalar con --omit=optional / --no-optional).`,
      { cause },
    );
  }
}

/**
 * La instancia compartida del proceso, creada en el primer uso y cerrada en
 * `exit`. Un fallo de arranque NO se cachea: el siguiente uso lo reintenta y
 * vuelve a fallar ruidoso.
 *
 * @returns {import("typescript/sync").API}
 */
export function getTsApi() {
  if (sharedApi) return sharedApi;
  sharedApi = createTsApi();
  if (!exitHookInstalled) {
    exitHookInstalled = true;
    process.once("exit", closeTsApi);
  }
  return sharedApi;
}

/** Cierra la instancia compartida (idempotente). La siguiente llamada a `getTsApi()` arranca otra. */
export function closeTsApi() {
  const api = sharedApi;
  sharedApi = undefined;
  if (!api) return;
  try {
    api.close();
  } catch {
    // proceso ya muerto: nada que liberar
  }
}

/**
 * ScriptKind por extensión — la misma tabla que usa TS para un fichero sin
 * kind explícito: `.tsx`→TSX, `.jsx`→JSX, `.js/.mjs/.cjs`→JS (JSX habilitado),
 * resto (`.ts/.mts/.cts`, `.d.ts`) → TS.
 *
 * @param {string} fileName
 * @returns {import("typescript/ast").ScriptKind}
 */
export function scriptKindFromFileName(fileName) {
  const { ScriptKind } = usableTypeScript(installedTypeScript).ast;
  if (fileName.endsWith(".tsx")) return ScriptKind.TSX;
  if (fileName.endsWith(".jsx")) return ScriptKind.JSX;
  if (/\.[mc]?js$/.test(fileName)) return ScriptKind.JS;
  return ScriptKind.TS;
}

/**
 * Parsea `text` y devuelve su AST (SIEMPRE con `parent` y `jsDoc`, target
 * Latest: en 7.1 no son opciones). El árbol se transfiere entero al proceso
 * JS, así que el lease del servidor se libera en el acto: recorrer el AST,
 * `getChildren`, `getText`, `jsDoc` y los comment-ranges no vuelven a hablar
 * con `tsc`. Lo único que deja de funcionar es pedir SÍMBOLOS de esos nodos
 * (para eso: un programa — `api.createProgram`/`createSnapshot`).
 *
 * @param {string} fileName  Nombre lógico (relativo o absoluto); solo decide el kind y los mensajes.
 * @param {string} text
 * @param {import("typescript/ast").ScriptKind} [scriptKind]  Por defecto, por extensión.
 * @returns {import("typescript/ast").SourceFile}
 */
export function parseSourceFile(fileName, text, scriptKind = scriptKindFromFileName(fileName)) {
  const retained = getTsApi().createSourceFile(fileName, text, { scriptKind });
  try {
    return retained.sourceFile;
  } finally {
    retained.dispose();
  }
}

/**
 * Parser JSON-con-comentarios de tsconfig (equivale a `ts.parseConfigFileTextToJson`
 * de TS 6). Devuelve `{ config }` o `{ config, error }` con el error ya aplanado.
 *
 * @param {string} fileName
 * @param {string} text
 * @returns {{ config: unknown, error?: string }}
 */
export function parseJsonConfigText(fileName, text) {
  const { config, error } = getTsApi().parseConfigFileTextToJson(fileName, text);
  const { flattenDiagnosticMessage } = usableTypeScript(installedTypeScript).sync;
  return error ? { config, error: flattenDiagnosticMessage(error, "\n") } : { config };
}

/**
 * Diagnósticos (sintácticos + semánticos) de UN fichero virtual — no se
 * escribe a disco: va en una capa de filesystem en memoria sobre la raíz del
 * repo, así que `lib`/`@types`/`node_modules` resuelven como en un fichero
 * real del repo. Sustituye al patrón TS 6 `createCompilerHost` +
 * `getSourceFile` parcheado + `createProgram` + `getPreEmitDiagnostics`.
 *
 * @param {string} fileName  Nombre base del fichero virtual (p.ej. `probe.tsx`).
 * @param {string} text
 * @param {Record<string, unknown>} compilerOptions  Opciones crudas (enums de `typescript/sync`).
 * @returns {readonly import("typescript/sync").Diagnostic[]}
 */
export function virtualFileDiagnostics(fileName, text, compilerOptions) {
  const api = getTsApi();
  const { createFileSystemLayer } = usableTypeScript(installedTypeScript).fs;
  const virtualPath = `${REPO_ROOT.split("\\").join("/")}/.ts-api-virtual/${String(nextVirtualId++)}/${fileName}`;
  const snapshot = api.createSnapshot({
    fileSystem: createFileSystemLayer([[virtualPath, text]]),
    createPrograms: [{ rootFiles: [virtualPath], compilerOptions }],
  });
  try {
    const program = snapshot.operation.createdPrograms[0];
    return [
      ...program.getSyntacticDiagnostics(virtualPath),
      ...program.getSemanticDiagnostics(virtualPath),
    ];
  } finally {
    snapshot.dispose();
  }
}
let nextVirtualId = 0;

// ─── Nodos sintéticos (factory 7.1 con firma validada) ──────────────────

function assertNode(value, what) {
  if (!value || typeof value !== "object" || typeof value.kind !== "number") {
    throw new TypeError(`[ts-api] ${what}: se esperaba un nodo AST, llegó ${String(value)}`);
  }
}

/**
 * `name: initializer` — TS 6: `createPropertyAssignment(name, initializer)`;
 * TS 7.1: `(modifiers, name, postfixToken, type, initializer)`.
 *
 * @param {string | import("typescript/ast").PropertyName} name
 * @param {import("typescript/ast").Expression} initializer
 * @returns {import("typescript/ast").PropertyAssignment}
 */
export function synthPropertyAssignment(name, initializer) {
  const { factory } = usableTypeScript(installedTypeScript).ast;
  const nameNode = typeof name === "string" ? factory.createIdentifier(name) : name;
  assertNode(nameNode, "synthPropertyAssignment(name)");
  assertNode(initializer, "synthPropertyAssignment(initializer)");
  return factory.createPropertyAssignment(undefined, nameNode, undefined, undefined, initializer);
}

/**
 * Literal de cadena. TS 7.1 exige `tokenFlags` (TS 6: `isSingleQuote?`).
 *
 * @param {string} text
 * @returns {import("typescript/ast").StringLiteral}
 */
export function synthStringLiteral(text) {
  if (typeof text !== "string") throw new TypeError(`[ts-api] synthStringLiteral: texto no-string ${String(text)}`);
  const { factory, TokenFlags } = usableTypeScript(installedTypeScript).ast;
  return factory.createStringLiteral(text, TokenFlags.None);
}

/**
 * Literal numérico. TS 7.1 exige el TEXTO y `tokenFlags` (TS 6 aceptaba el número).
 *
 * @param {number} value  Entero finito (índices de array en el gate).
 * @returns {import("typescript/ast").NumericLiteral}
 */
export function synthNumericLiteral(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`[ts-api] synthNumericLiteral: valor no numérico/finito ${String(value)}`);
  }
  const { factory, TokenFlags } = usableTypeScript(installedTypeScript).ast;
  return factory.createNumericLiteral(String(value), TokenFlags.None);
}
