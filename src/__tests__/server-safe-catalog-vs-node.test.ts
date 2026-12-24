// @vitest-environment node
//
// Con el entorno `node`, `globalThis` es el de Node; con el de las demás pruebas tendría también lo del navegador.

/**
 * Las listas de globales de `check-server-safe-markers.mjs`, contra el Node que corre la prueba.
 *
 * `SAFE_GLOBALS` es lo que un módulo del servidor puede usar: los globales de JavaScript y los de Node, menos
 * los que no tienen todos los servidores. Lo que no está en ella es un fallo. Aquí se comprueba que todo lo que
 * dice existe en Node (la CI lo mira en la versión más antigua que se admite y en la 26), que lo que se niega no
 * se ha colado, y que nadie la cambia sin querer.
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

/** Con `in`, y no con `typeof`: el global `undefined` existe, y `typeof` diría que no. */
function isRuntimeGlobal(name: string): boolean {
  return name in (globalThis as object);
}

/** Los tiene Node y aun así se niegan: no los tienen todos los servidores, o llevan a los demás. */
const STABLE_NODE_OVERLAPS = ["globalThis", "process", "Buffer", "navigator"];

/** Lo que solo tiene el navegador, o no tienen todos los servidores: nunca puede estar en `SAFE_GLOBALS`. */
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
  // El `globalThis` de Node.
  "global",
  // Solo de Node. `setTimeout`, `setInterval` y `queueMicrotask` son estándar, y sí valen.
  "setImmediate",
  "clearImmediate",
];

/**
 * `SAFE_GLOBALS`, entero. Si cambia (una versión nueva de `globals`, algo más que se niega), hay que mirarlo y
 * cambiarlo aquí: un global nuevo puede estar en Node y no en los demás servidores.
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

/** Los da `globals` como de Node y no están en todas las versiones que se han admitido, o piden una opción. */
const GLOBALS_OVERCLAIMS = [
  "AsyncDisposableStack",
  "CloseEvent",
  "DisposableStack",
  "ErrorEvent",
  "Float16Array",
  "QuotaExceededError",
  "Storage",
  "SuppressedError",
  "Temporal",
  "URLPattern",
];

describe("las listas de globales, contra Node", () => {
  it("todo lo de SAFE_GLOBALS existe en este Node", () => {
    const absent: string[] = [];
    for (const name of SAFE_GLOBALS) {
      if (!isRuntimeGlobal(name)) absent.push(name);
    }
    expect(absent).toEqual([]);
  });

  it("lo que se niega a propósito no está en SAFE_GLOBALS", () => {
    const leaked: string[] = [];
    for (const name of INTENTIONAL_DENY) {
      if (SAFE_GLOBALS.has(name)) leaked.push(name);
    }
    expect(leaked).toEqual([]);
  });

  it("lo del navegador no está en SAFE_GLOBALS", () => {
    const leaked = MUST_STAY_FLAGGED.filter((name) => SAFE_GLOBALS.has(name));
    expect(leaked).toEqual([]);
  });

  it("lo que se niega aunque Node lo tenga, Node lo tiene", () => {
    const missing = STABLE_NODE_OVERLAPS.filter(
      (name) => !isRuntimeGlobal(name),
    );
    expect(missing).toEqual([]);
    const undocumented = STABLE_NODE_OVERLAPS.filter(
      (name) => !INTENTIONAL_DENY.has(name),
    );
    expect(undocumented).toEqual([]);
  });

  it("SAFE_GLOBALS es la lista de arriba, sin más ni menos", () => {
    expect([...SAFE_GLOBALS].sort()).toEqual([...SAFE_GLOBALS_PIN].sort());
  });

  it("SharedArrayBuffer no vale, porque Cloudflare Workers no lo tiene; Atomics, sí", () => {
    expect(SAFE_GLOBALS.has("SharedArrayBuffer")).toBe(false);
    expect(SAFE_GLOBALS.has("Atomics")).toBe(true);
  });

  it("lo que tiene Node y falta en Vercel Edge no está en SAFE_GLOBALS", () => {
    const leaked = [...EDGE_MISSING_GLOBALS].filter((n) => SAFE_GLOBALS.has(n));
    expect(leaked).toEqual([]);
    const notInNode = [...EDGE_MISSING_GLOBALS].filter(
      (n) => !isRuntimeGlobal(n),
    );
    expect(notInNode).toEqual([]);
    expect(EDGE_MISSING_GLOBALS.has("BroadcastChannel")).toBe(true);
  });

  it("lo que falta en Vercel Edge de verdad, aunque `@edge-runtime/vm` diga que está, tampoco", () => {
    const leaked = [...EDGE_MISSING_REAL].filter((n) => SAFE_GLOBALS.has(n));
    expect(leaked).toEqual([]);
    const notInNode = [...EDGE_MISSING_REAL].filter((n) => !isRuntimeGlobal(n));
    expect(notInNode).toEqual([]);
    expect([...EDGE_MISSING_REAL].sort()).toEqual([
      "DOMException",
      "FinalizationRegistry",
      "WeakRef",
    ]);
  });

  it("lo que `globals` da por hecho y no está en todos los Node, tampoco", () => {
    const leaked = GLOBALS_OVERCLAIMS.filter((name) => SAFE_GLOBALS.has(name));
    expect(leaked).toEqual([]);
  });

  // Estas listas salieron de recorrer los miembros en Node y en `@edge-runtime/vm`, que no está instalado aquí.
  it("de `performance` y `console`, solo lo que hay en todas partes", () => {
    const dump = Object.fromEntries(
      Object.entries(SAFE_PARTIAL_MEMBERS).map(
        ([k, v]) => [k, [...v].sort()],
      ),
    );
    expect(dump).toEqual({
      performance: ["now", "timeOrigin"],
      console: [
        "assert", "count", "debug", "dir", "error", "info",
        "log", "time", "timeEnd", "timeLog", "trace", "warn",
      ],
    });
  });

  it("no se puede compilar WebAssembly ni usar los `blob:` de URL", () => {
    const deny = Object.fromEntries(
      Object.entries(
        PARTIAL_SAFE_GLOBAL_MEMBERS,
      ).map(([k, v]) => [k, [...v].sort()]),
    );
    expect(deny).toEqual({
      WebAssembly: ["compile", "compileStreaming", "instantiateStreaming"],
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
