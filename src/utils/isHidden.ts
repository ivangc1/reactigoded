"use client";

const HIDDEN = '[aria-hidden="true"], [hidden], [inert]';

/**
 * Si se esconde él, con un atributo o con su estilo. De lo que tiene alrededor no dice nada, y
 * por eso no usa `checkVisibility()`: puede ir dentro de algo que aún no se ve, como un diálogo
 * cerrado.
 *
 * @internal
 */
export function hidesItself(el: Element): boolean {
  if (el.matches(HIDDEN)) return true;
  const { display, visibility } = getComputedStyle(el);
  if (display === "none") return true;
  // `visibility` se hereda: si es la del de fuera, quien se esconde es ese.
  const parent = el.parentElement;
  return (
    visibility !== "visible" &&
    parent !== null &&
    visibility !== getComputedStyle(parent).visibility
  );
}

/**
 * Si lo esconde algo de aquí a `root`: él mismo o lo que lo envuelve, sin contar `root`.
 *
 * @internal
 */
export function isHidden(el: Element, root: Element | null): boolean {
  if (el === root) return false;
  return hidesItself(el) || (el.parentElement !== null && isHidden(el.parentElement, root));
}
