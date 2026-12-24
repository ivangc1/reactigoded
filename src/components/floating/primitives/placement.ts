/**
 * Dónde se coloca algo que flota: el lado y, detrás del guion, con qué borde se
 * alinea. Sin guion, centrado.
 */
export type FloatingPlacement =
  | "top"
  | "top-start"
  | "top-end"
  | "right"
  | "right-start"
  | "right-end"
  | "bottom"
  | "bottom-start"
  | "bottom-end"
  | "left"
  | "left-start"
  | "left-end";

/**
 * Dónde ha quedado, para `data-side` y `data-align`.
 *
 * @server-safe
 */
export function placementData(placement: FloatingPlacement) {
  const [side, align = "center"] = placement.split("-");
  return { "data-side": side, "data-align": align };
}
