"use client";

import { topDialog } from "@/components/Dialog/openDialogs";
import { focusedFrom } from "@/utils/focusedFrom";

/**
 * El nodo en el que se montan los toasts, para poder mudarlos sin que React se entere: si
 * cambiara el portal, los montaría de nuevo, y perderían el foco y volverían a entrar.
 *
 * @internal
 */
export function createHost(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const host = document.createElement("div");
  host.style.display = "contents";
  return host;
}

/**
 * Lo pone al final de la página o, si hay un `Dialog` abierto, dentro del de encima: un
 * diálogo tapa lo que no lleva dentro, y no deja pulsarlo ni que se oiga.
 *
 * Dentro, los toasts van en la capa de arriba del navegador (`popover`), y así el diálogo no
 * los recorta ni los atenúa. Se enseñan otra vez en cada cambio: el último en entrar es el que
 * queda encima.
 *
 * Devuelve `false` si el navegador no sabe mudar un nodo (`moveBefore`) y ha habido que
 * quitarlo y ponerlo. Ahí no avisa de que el puntero ya no está encima.
 *
 * @internal
 */
export function placeHost(host: HTMLElement): boolean {
  const dialog = topDialog();
  const parent = dialog ?? document.body;
  let moved = true;
  if (host.parentNode !== parent) {
    if (host.isConnected && "moveBefore" in Element.prototype) {
      parent.moveBefore(host, null);
    } else {
      moved = false;
      // Tampoco avisa de que se ha ido el foco.
      const focused = focusedFrom(host);
      if (focused instanceof HTMLElement && host.contains(focused)) focused.blur();
      parent.append(host);
    }
  }
  const region = host.firstElementChild;
  if (region instanceof HTMLElement && "showPopover" in HTMLElement.prototype) {
    // Quitarlo lo saca de la capa de arriba. Sin diálogos, la región es un `<div>` más.
    region.removeAttribute("popover");
    if (dialog) {
      region.popover = "manual";
      region.showPopover();
    }
  }
  return moved;
}
