"use client";

import { isShadowRoot } from "./nodes";

/** Lo que puede tener el foco: HTML, o un enlace de un `<svg>`. */
export type Focusable = Element & HTMLOrSVGElement;

/**
 * El elemento con el foco, visto desde este nodo, o `null` si no lo tiene ninguno. Para la página,
 * el de un shadow root o el de un `<iframe>` es el elemento que los lleva, y no el de dentro: aquí
 * se pregunta donde está el nodo.
 *
 * @internal
 */
export function focusedFrom(node: Node | null): Focusable | null {
  const root = node?.getRootNode();
  if (root && isShadowRoot(root)) {
    return (root.activeElement as Focusable | null) ?? focusedFrom(root.host);
  }
  const { activeElement, body, defaultView } = node?.ownerDocument ?? document;
  // Con el foco en la página que lo lleva, un `<iframe>` puede seguir diciendo el último suyo.
  const frame = defaultView?.frameElement;
  if (frame) {
    const outside = focusedFrom(frame);
    if (outside !== frame) return outside;
  }
  return activeElement === body ? null : (activeElement as Focusable | null);
}
