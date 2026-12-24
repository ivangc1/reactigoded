import type { ReactNode } from "react";

/**
 * Si React pinta algo con esto: `0` sí; `false`, `null` y `""`, no. De una lista, si pinta algo de
 * lo que lleva: con `{a && …}{b && …}`, los `children` pueden ser `[false, false]`.
 *
 * @server-safe
 */
export function hasContent(node: ReactNode): boolean {
  if (Array.isArray(node)) return node.some((child: ReactNode) => hasContent(child));
  return node != null && typeof node !== "boolean" && node !== "";
}
