// @vitest-environment node
//
// Forzamos environment `node` (no jsdom): este test verifica el
// runtime real de Node. El default `jsdom` del proyecto polyfilla
// `window`, `document`, `localStorage`, etc. — todos darían "existe"
// como global y los asserts de presencia/ausencia serían triviales.
// Bajo `node` el globalThis es el real, exponiendo solo lo que Node
// realmente provee.

/**
 * #150 (reformulado en beta.27 BLOCKER-1): verificación del catálogo
 * server-safe — ahora modelo FAIL-CLOSED (whitelist) `SAFE_GLOBALS` — vs
 * el runtime real de Node.
 *
 * El gate pasó de una DENYLIST (~46 nombres browser-only) a una WHITELIST:
 * acceso bare a cualquier identificador NO resuelto en scope y AUSENTE de
 * `SAFE_GLOBALS` se flaggea. `SAFE_GLOBALS = (ES builtins ∪ globals de
 * Node) − INTENTIONAL_DENY`. Eso invierte la dirección de fallo: un global
 * DOM nuevo se caza solo en vez de pasar silencioso (START-1, cruce A+B).
 *
 * Este test ancla el modelo al engine mínimo y blinda sus invariantes:
 *
 *   A. ENGINE-MIN ANCHOR. Cada nombre de `SAFE_GLOBALS` debe resolver como
 *      binding real en el Node que ejecuta el test. `globals.nodeBuiltin`
 *      puede listar globals añadidos DESPUÉS del engine mínimo declarado.
 *      Como este test corre en cada celda de la matriz CI (#151,
 *      ubuntu/windows × Node {24.24.0, 26}), la celda del suelo (24.24.0)
 *      falla si la whitelist incluye algo que el engine mínimo NO provee — un
 *      consumer en el suelo recibiría un falso negativo (global tratado como
 *      seguro que en realidad lanza ReferenceError). El anclaje es al suelo,
 *      no al Node donde corre el dev. El pin de abajo (Test E) se derivó con
 *      el suelo anterior, 22.22.2: con el de hoy sigue siendo un subconjunto
 *      de lo que el suelo provee, o sea más estricto (fail-closed), no menos.
 *
 *   B. DENIAL INVARIANT. Ningún `INTENTIONAL_DENY` está en `SAFE_GLOBALS`.
 *      Las denegaciones (Node los provee pero se flaggean igual) tienen que
 *      ganar siempre — si una se colara en SAFE, reabriría su bypass.
 *
 *   C. BYPASS ANTI-REGRESIÓN. Globals client-only conocidos NO están en
 *      `SAFE_GLOBALS` (siguen flaggeándose). Incluye el START-1 (HTMLElement,
 *      self, CSS) que la denylist de 46 dejaba pasar.
 *
 *   D. STABLE OVERLAP. Los overlaps Node estables documentados (no los
 *      experimentales) SÍ los provee el runtime — documenta por qué se
 *      deniegan a pesar de existir.
 *
 * Codex sugirió la semilla de este gate en el cruce beta.26 (MEDIUM-2);
 * el cruce A+B claudegate6 lo reorientó al modelo fail-closed.
 */
import { describe, it, expect } from "vitest";
import {
  SAFE_GLOBALS,
  INTENTIONAL_DENY,
  EDGE_MISSING_GLOBALS,
  EDGE_MISSING_REAL,
  SAFE_PARTIAL_MEMBERS,
  PARTIAL_SAFE_GLOBAL_MEMBERS,
  CONSTRUCTION_DENIED_MEMBERS,
} from "../../scripts/check-server-safe-markers.mjs";

/** ¿`name` resuelve como binding global en el runtime actual? Usamos `in`
 *  (no `typeof`) porque `typeof globalThis.undefined === "undefined"` daría
 *  un falso "ausente" para el global `undefined`. */
function isRuntimeGlobal(name: string): boolean {
  return name in (globalThis as object);
}

/**
 * Overlaps Node ESTABLES: Node los provee como global y el gate los
 * deniega igual (portabilidad multi-runtime / anti-bypass). Subset de
 * `INTENTIONAL_DENY` que excluye los experimentales (`localStorage`,
 * `sessionStorage`, behind `--experimental-webstorage`) y los eval sinks
 * (`eval`, `Function`, que son builtins ES, no "overlaps Node").
 */
const STABLE_NODE_OVERLAPS = ["globalThis", "process", "Buffer", "navigator"];

/**
 * Globals client-only que DEBEN seguir flaggeándose (ausentes de SAFE).
 * Incluye el START-1 del cruce A+B (HTMLElement, self, CSS, customElements)
 * que la denylist de 46 NO cubría.
 */
const MUST_STAY_FLAGGED = [
  "window",
  "document",
  "HTMLElement",
  "Element",
  "self",
  "CSS",
  "customElements",
  "localStorage",
  "sessionStorage",
  "IntersectionObserver",
  "matchMedia",
  "XMLHttpRequest",
  "DOMParser",
  "Worker",
  // `global`: alias runtime-equivalente de `globalThis` en Node. Si entra en
  // SAFE (vía `globals.nodeBuiltin`) reabre el bypass dynamic-eval +
  // `global.process.env`. Cruce A+B, FN-hunt.
  "global",
  // `setImmediate`/`clearImmediate`: Node-only, no Web-standard. Stub que lanza
  // en Vercel Edge. Denegados por el stance edge-baseline (workflow honest-
  // construct). Los otros deferred-timers (setTimeout/setInterval/
  // queueMicrotask) SÍ son web-standard y SÍ están en SAFE.
  "setImmediate",
  "clearImmediate",
];

/**
 * Contenido EXACTO esperado de `SAFE_GLOBALS` (94 nombres, ordenados). Es
 * un PIN del contrato: cualquier cambio en el set (bump de `globals`,
 * denegación nueva, overclaim) debe actualizar esta lista CONSCIENTEMENTE.
 * Sin el pin, un minor bump de `globals` (`^17.6.0`) podría añadir un nombre
 * floor-present pero client-unsafe sin que los Tests A/B/C lo cacen (Test A
 * solo caza nombres ausentes del runtime, no los presentes-pero-unsafe).
 * Cruce A+B claudegate6, robustez del freeze.
 */
const SAFE_GLOBALS_PIN = [
  "AbortController", "AbortSignal", "AggregateError", "Array", "ArrayBuffer", "Atomics",
  "BigInt", "BigInt64Array", "BigUint64Array", "Blob", "Boolean", "Crypto",
  "CryptoKey", "DataView", "Date", "Error", "EvalError",
  "Event", "EventTarget", "File", "Float32Array", "Float64Array",
  "FormData", "Headers", "Infinity", "Int16Array", "Int32Array", "Int8Array",
  "Intl", "Iterator", "JSON", "Map", "Math", "NaN",
  "Number", "Object", "Promise", "Proxy", "RangeError", "ReadableStream",
  "ReadableStreamBYOBReader", "ReadableStreamDefaultReader", "ReferenceError", "Reflect", "RegExp", "Request",
  "Response", "Set", "String", "SubtleCrypto", "Symbol",
  "SyntaxError", "TextDecoder", "TextDecoderStream", "TextEncoder", "TextEncoderStream", "TransformStream",
  "TypeError", "URIError", "URL", "URLSearchParams", "Uint16Array", "Uint32Array",
  "Uint8Array", "Uint8ClampedArray", "WeakMap", "WeakSet", "WebAssembly",
  "WebSocket", "WritableStream", "WritableStreamDefaultWriter", "atob", "btoa", "clearInterval",
  "clearTimeout", "console", "crypto", "decodeURI", "decodeURIComponent", "encodeURI",
  "encodeURIComponent", "escape", "fetch", "isFinite", "isNaN", "parseFloat",
  "parseInt", "performance", "queueMicrotask", "setInterval", "setTimeout", "structuredClone",
  "undefined", "unescape",
];

/**
 * Overclaims de `globals`: nombres que `globals@17.x` lista pero Node 22.22
 * (el engine floor con el que se derivó la lista) NO provee. Deben estar
 * restados de SAFE_GLOBALS — si no, un componente que los referencie bare
 * petaría en un consumer sobre el floor. Con el suelo en 24.24.0 alguno ya
 * existe en Node, pero restarlo sigue siendo correcto: solo añade
 * strictness, y la stance server-safe es el edge más estricto, no Node.
 */
const GLOBALS_OVERCLAIMS = [
  "AsyncDisposableStack",
  "CloseEvent",
  "DisposableStack",
  "ErrorEvent",
  "Float16Array",
  "QuotaExceededError", // globals@17.7: DOM-only, ausente en Node (Test A lo cazó)
  "Storage",
  "SuppressedError",
  "Temporal", // globals@17.7: TC39 experimental flag-gated, ausente en Node (Test A)
  "URLPattern",
];

describe("SAFE_GLOBALS whitelist vs Node runtime (#150, fail-closed)", () => {
  it("A. cada SAFE_GLOBAL resuelve en el Node actual (engine-min anchor)", () => {
    const absent: string[] = [];
    for (const name of SAFE_GLOBALS) {
      if (!isRuntimeGlobal(name)) absent.push(name);
    }
    // En la celda del suelo de la matriz CI (Node 24.24.0), cualquier nombre
    // listado por `globals` pero ausente en el engine mínimo aparece aquí →
    // forzamos reclasificación antes de tagear.
    expect(absent).toEqual([]);
  });

  it("B. ningún INTENTIONAL_DENY está en SAFE_GLOBALS (denials ganan)", () => {
    const leaked: string[] = [];
    for (const name of INTENTIONAL_DENY) {
      if (SAFE_GLOBALS.has(name)) leaked.push(name);
    }
    expect(leaked).toEqual([]);
  });

  it("C. globals client-only conocidos NO están en SAFE (anti-regresión bypass)", () => {
    const leaked = MUST_STAY_FLAGGED.filter((name) => SAFE_GLOBALS.has(name));
    expect(leaked).toEqual([]);
  });

  it("D. Node provee los overlaps estables documentados", () => {
    // Si una versión soportada deja de proveer alguno (p.ej. `Buffer`
    // deprecation en una release futura), el set debería simplificarse —
    // quitar el entry de INTENTIONAL_DENY y del comment del catálogo.
    const missing = STABLE_NODE_OVERLAPS.filter(
      (name) => !isRuntimeGlobal(name),
    );
    expect(missing).toEqual([]);
    // Y todos siguen siendo denegaciones intencionales (no se borraron).
    const undocumented = STABLE_NODE_OVERLAPS.filter(
      (name) => !INTENTIONAL_DENY.has(name),
    );
    expect(undocumented).toEqual([]);
  });

  it("E. SAFE_GLOBALS coincide EXACTAMENTE con el pin del contrato", () => {
    // Pin de contenido: si `globals` (bump) o las denegaciones cambian el
    // set, este test falla y obliga a revisar conscientemente. Caza el caso
    // que Test A no ve: un nombre AÑADIDO que SÍ existe en el floor pero es
    // client-unsafe (p.ej. una Web API que Node estabiliza pero que rompe en
    // Workers/Deno). En ese caso, decidir: ¿añadir a INTENTIONAL_DENY o
    // aceptar en el pin?
    expect([...SAFE_GLOBALS].sort()).toEqual([...SAFE_GLOBALS_PIN].sort());
  });

  it("E2. WORKERS_MISSING (root F): SharedArrayBuffer fuera de SAFE; Atomics sigue dentro", () => {
    // root F / Fable cross-review rc.1: SharedArrayBuffer ESTÁ en el baseline Vercel Edge
    // (@edge-runtime/vm) pero Cloudflare Workers lo DESHABILITA (mitigación Spectre, doc oficial) →
    // misma clase que el reversal §448 de process.env (presente-en-Vercel-Edge ≠ presente-en-el-MCD)
    // → restado de SAFE_GLOBALS. `Atomics` NO se resta sin medir workerd (ES2024 lo permite sobre
    // ArrayBuffer normal → puede existir) → sigue en SAFE, derivación sistemática pendiente en #190.
    expect(SAFE_GLOBALS.has("SharedArrayBuffer")).toBe(false);
    expect(SAFE_GLOBALS.has("Atomics")).toBe(true);
  });

  it("F. EDGE_MISSING: Node los provee pero NO están en SAFE (edge baseline)", () => {
    // La clase "Node-tiene / Edge-no": globals de `nodeBuiltin` que el runtime
    // Edge más estricto (Vercel Edge sin nodejs_compat) NO expone. Derivados
    // data-driven del globalThis real de @edge-runtime/vm. Invariantes:
    //   (1) ninguno está en SAFE (un read bare lanzaría ReferenceError en Edge);
    const leaked = [...EDGE_MISSING_GLOBALS].filter((n) => SAFE_GLOBALS.has(n));
    expect(leaked).toEqual([]);
    //   (2) todos existen en el runtime Node (son la cara "Node-tiene" de la
    //       divergencia — si uno deja de estar en Node, sale de la lista).
    const notInNode = [...EDGE_MISSING_GLOBALS].filter(
      (n) => !isRuntimeGlobal(n),
    );
    expect(notInNode).toEqual([]);
    //   (3) ancla concreta del codex P1 — BroadcastChannel cazado.
    expect(EDGE_MISSING_GLOBALS.has("BroadcastChannel")).toBe(true);
  });

  it("F2. EDGE_MISSING_REAL (#18): fuera de SAFE; en Node; ausente en Vercel Edge real", () => {
    // #18 (deploy Vercel Edge PRODUCCIÓN, lhr1 2026-07-18): la cara OPUESTA de
    // EDGE_MISSING. `@edge-runtime/vm` FILTRA estos 3 de Node (falso-presente),
    // así que se colaban a SAFE; el probe de deploy real (typeof-bare, único
    // test fiel dado el objeto-global exótico de Edge) confirmó que NO existen
    // ahí → un read bare lanzaría ReferenceError. Invariantes:
    //   (1) ninguno está en SAFE (si no, FN — crash en Vercel Edge real);
    const leaked = [...EDGE_MISSING_REAL].filter((n) => SAFE_GLOBALS.has(n));
    expect(leaked).toEqual([]);
    //   (2) todos existen en Node (la cara "Node-tiene" — por eso el VM los
    //       filtró; si uno sale de Node, sale de esta lista).
    const notInNode = [...EDGE_MISSING_REAL].filter((n) => !isRuntimeGlobal(n));
    expect(notInNode).toEqual([]);
    //   (3) contenido exacto pineado (provenance del deploy real, #18).
    expect([...EDGE_MISSING_REAL].sort()).toEqual([
      "DOMException",
      "FinalizationRegistry",
      "WeakRef",
    ]);
  });

  it("F. los GLOBALS_OVERCLAIMS están restados de SAFE_GLOBALS", () => {
    // Invariante directo (no solo el indirecto de Test A en la celda 22.22):
    // los nombres que el floor no provee no deben estar en la whitelist.
    const leaked = GLOBALS_OVERCLAIMS.filter((name) => SAFE_GLOBALS.has(name));
    expect(leaked).toEqual([]);
  });

  // G. PIN de contenido de los allowlists bucket-1/2 (snapshot del barrido contra @edge-runtime/vm).
  // El barrido conductual de las 96 filas vive en #190 (requiere @edge-runtime/vm como devDep — choca
  // con peers, #184). Aquí se PINEA el RESULTADO derivado (los Sets exactos) sin el VM, igual que §150
  // pinea SAFE_GLOBALS sin el runtime: si Node/Edge/VM cambian, se regenera y este pin revienta primero.
  // REGENERAR (post-#184): correr el barrido del scratchpad —`new EdgeVM()` + enumerar miembros de cada
  // root host-populated, intersección Node∩Edge para bucket-1, test de contaminación con un miembro
  // Node-only (performance: eventLoopUtilization presente = VM contaminado → convergencia)— y re-fijar.
  it("G. SAFE_PARTIAL_MEMBERS (bucket-1 allowlist) = snapshot VM-derivado exacto", () => {
    const dump = Object.fromEntries(
      Object.entries(SAFE_PARTIAL_MEMBERS).map(
        ([k, v]) => [k, [...v].sort()],
      ),
    );
    expect(dump).toEqual({
      // performance: VM contaminado para miembros → solo convergencia {now,timeOrigin}, resto complemento.
      performance: ["now", "timeOrigin"],
      // console: VM-fiel (table/Console undefined aunque Node los tiene) → los 12 Edge-present.
      console: [
        "assert", "count", "debug", "dir", "error", "info",
        "log", "time", "timeEnd", "timeLog", "trace", "warn",
      ],
      // crypto NO está: el global Web Crypto = {subtle,getRandomValues,randomUUID} IDÉNTICO en los 3
      // runtimes → cero miembro divergente → WHOLESALE para presencia. La invocación-unbound se cubre
      // por RECEIVER_BOUND_MEMBERS (eje ortogonal), no por allowlist de presencia. Ver Test H (tabla 3-runtime).
    });
  });

  it("G. PARTIAL_SAFE_GLOBAL_MEMBERS (bucket-2 denylist) + CONSTRUCTION_DENIED_MEMBERS = snapshot exacto", () => {
    const deny = Object.fromEntries(
      Object.entries(
        PARTIAL_SAFE_GLOBAL_MEMBERS,
      ).map(([k, v]) => [k, [...v].sort()]),
    );
    expect(deny).toEqual({
      // WebAssembly: ban-de-LLAMADA (los que compilan bytes); `Module` va en construction-ban aparte.
      WebAssembly: ["compile", "compileStreaming", "instantiateStreaming"],
      // URL: blob-URL browser/Node-only, present-but-throws en workerd (Auditoría B R5 §2.1 / #11 / D3).
      URL: ["createObjectURL", "revokeObjectURL"],
    });
    const ctor = Object.fromEntries(
      Object.entries(
        CONSTRUCTION_DENIED_MEMBERS,
      ).map(([k, v]) => [k, [...v].sort()]),
    );
    expect(ctor).toEqual({ WebAssembly: ["Module"] });
  });
});
