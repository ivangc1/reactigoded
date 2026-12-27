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
