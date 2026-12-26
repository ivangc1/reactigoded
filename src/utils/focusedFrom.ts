"use client";

/**
 * El elemento con el foco, visto desde este nodo. Para el documento, el de un shadow root es
 * el que lo lleva, y no el de dentro: aquí se pregunta primero donde está el nodo.
 *
 * @internal
 */
export function focusedFrom(node: Node | null): Element | null {
  const root = node?.getRootNode();
  return root instanceof ShadowRoot
    ? (root.activeElement ?? focusedFrom(root.host))
    : document.activeElement;
}
