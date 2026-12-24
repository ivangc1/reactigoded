import type { ReactNode } from "react";

/**
 * Si React pinta algo con esto: `0` sí; `false`, `null` y `""`, no.
 *
 * @server-safe
 */
export function hasContent(node: ReactNode): boolean {
  return node != null && typeof node !== "boolean" && node !== "";
}
