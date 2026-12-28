/**
 * Sube a la capa de arriba del navegador un nodo nuestro que solo coloca lo que lleva dentro. Ahí nada
 * de lo que lo rodea lo recorta, lo mueve ni lo atenúa, y el último en llegar queda encima.
 *
 * Sus estilos van en él, y no en la hoja: para el navegador es un `popover`, y tu CSS puede tener una
 * regla para los tuyos.
 *
 * @server-safe
 * @internal
 */
export function raise(node: HTMLElement, style: Partial<CSSStyleDeclaration>): void {
  // jsdom y happy-dom no tienen esa capa.
  if (!node.isConnected || !("showPopover" in node)) return;
  Object.assign(node.style, { all: "unset", position: "fixed" }, style);
  node.popover = "manual";
  node.hidePopover();
  node.showPopover();
  raiseInside(node);
}

/**
 * Lo de dentro que ya estuviera arriba, otra vez encima: un menú abierto en un diálogo o en un toast
 * que acaba de subir ha quedado debajo.
 *
 * @internal
 */
export function raiseInside(cover: HTMLElement): void {
  for (const portal of cover.querySelectorAll<HTMLElement>("[data-floating-ui-portal][popover]")) {
    portal.hidePopover();
    portal.showPopover();
  }
}
