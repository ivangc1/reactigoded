import { raise } from "@/utils/topLayer";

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

/**
 * De dónde cuelga lo que flota, si no dices otra cosa. Un `<dialog>` modal, un `popover`, lo que
 * está a pantalla completa (que también es `:modal`) y los toasts van por encima de lo que no
 * llevan dentro: si el botón está en uno, de él. El `Dialog` llega aparte, por su contexto:
 * mientras se abre no tapa nada.
 *
 * `undefined` es `document.body`; `null`, que el `<dialog>` aún se está montando.
 *
 * @internal
 */
export function portalRoot(dialog: HTMLElement | null | undefined, button: Element | null) {
  let cover: HTMLElement | null | undefined;
  try {
    cover = button?.closest<HTMLElement>(":modal, :popover-open, .ig-toast-container");
  } catch {
    // jsdom no conoce esos selectores.
  }
  return cover && !cover.contains(dialog ?? cover.ownerDocument.body) ? cover : dialog;
}

/**
 * Lo que cuelga de un diálogo, de un `popover`, de un toast o de tu `container` se vería recortado
 * por ello: por su `overflow`, por un `clip-path`, por un cristal que le llega después… Su portal va
 * en la capa de arriba, como los toasts, y ahí no lo recorta nada.
 *
 * Lo que cuelga de la página se queda como está, y ahí manda su `z-index`. Y la ayuda de una opción
 * va dentro del portal de su menú, que ya está donde debe.
 *
 * @internal
 */
export function escapeClipping(floating: HTMLElement | null): void {
  const portal = floating?.parentElement;
  if (!portal || portal.parentElement?.matches("body, [data-floating-ui-portal]")) return;
  // Si tu ref cambia en cada render, llega otra vez cuando ya está arriba.
  if (portal.popover) return;
  raise(portal, { top: "0", insetInline: "0" });
  // Los toasts anuncian lo que entra en ellos, y esto se lee al enfocarlo.
  portal.ariaLive = "off";
}
