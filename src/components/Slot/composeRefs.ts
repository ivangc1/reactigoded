import type { Ref } from "react";

/** Da el nodo a una ref, y devuelve su limpieza si la tiene. */
function setRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") return ref(node);
  if (ref) ref.current = node;
  return undefined;
}

/**
 * Junta varias refs en una: el nodo les llega a todas. Si alguna devuelve su limpieza, la
 * que sale también, y al llamarla se limpia esa y las demás se quedan a `null`. Sin ninguna
 * ref devuelve `null`.
 *
 * @internal
 * @server-safe
 */
export function composeRefs<T>(
  ...refs: Array<Ref<T> | undefined>
): ((node: T | null) => (() => void) | undefined) | null {
  if (!refs.some(Boolean)) return null;
  return (node) => {
    const cleanups = refs.map((ref) => setRef(ref, node));
    // Sin limpieza que hacer, React llamará a esta ref con `null`.
    if (!cleanups.some(Boolean)) return undefined;
    return () => {
      refs.forEach((ref, i) => {
        const cleanup = cleanups[i];
        if (cleanup) cleanup();
        else setRef(ref, null);
      });
    };
  };
}
