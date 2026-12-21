// Sondas del bloque JS de .oxlintrc.json (@eslint/js recommended, globals de Node,
// ES2024): reglas nursery, semántica de opciones y entorno de globals.

export function j01(entrada) {
  let valor = 1; // [J01] eslint(no-useless-assignment) — nursery
  valor = entrada + globalNoDeclarado; // [J02] eslint(no-undef) — nursery
  return valor;
}

export function o1(entrada, f) {
  try {
    return JSON.parse(entrada);
  } catch (err) {} // [O1] eslint(no-unused-vars) — caughtErrors: "all" + [O2] eslint(no-empty)
  if ((entrada = f())) return entrada; // [NEG O4n] no-cond-assign "except-parens": entre paréntesis se permite
  return null;
}

export function v36n(f) {
  let r = 0; // [NEG V36n] no-useless-assignment calla: el valor inicial se observa si f lanza
  try {
    r = f();
  } catch {
    // ignorar
  }
  return r;
}

// [NEG V38] globals de Node (env.node, como globals.node en ESLint): callan.
export const deNode = [process, Buffer, structuredClone, fetch, URL, navigator, setImmediate, queueMicrotask];

// [NEG ES2024] globals hasta ES2024 (env.es2024): callan.
export const hastaEs2024 = [globalThis, WeakRef, FinalizationRegistry, AggregateError, SharedArrayBuffer, Atomics];

// [NEG V39] globals ES2025+ que ESLint (ecmaVersion 2024) reportaba como no-undef en JS.
// Oxlint 1.98 calla: su no-undef no consulta `env` para los built-ins de ECMAScript
// (divergencia deliberada con el perfil anterior). Si un bump lo cambia, estas líneas lo enseñan.
export const es2025 = [
  AsyncDisposableStack,
  DisposableStack,
  Float16Array,
  Iterator,
  SuppressedError,
];
