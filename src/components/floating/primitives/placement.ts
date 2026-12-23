import type { Placement } from "@floating-ui/react";

/**
 * Dónde ha quedado un flotante, para `data-side` y `data-align`.
 *
 * @server-safe
 */
export function placementData(placement: Placement) {
  const [side, align = "center"] = placement.split("-");
  return { "data-side": side, "data-align": align };
}
