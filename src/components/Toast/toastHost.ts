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

/** Lo que tapa la página a pantalla completa. Un `<video>` no cuenta: no enseña lo que le metas. */
function fullscreenHost(host: HTMLElement): Element | null {
  const { body, fullscreenElement: full } = document;
  if (!full || full.contains(body) || host.contains(full)) return null;
  return full.matches("video, iframe, canvas, img, svg") ? null : full;
}

/**
 * Lo pone al final de la página o, si hay un `Dialog` abierto, dentro del de encima: un
 * diálogo tapa lo que no lleva dentro, y no deja pulsarlo ni que se oiga. Lo que esté a
 * pantalla completa, igual.
 *
 * Dentro, los toasts van en la capa de arriba del navegador (`popover`), y así el diálogo no
 * los recorta ni los atenúa. Se enseñan otra vez en cada cambio: el último en entrar es el que
 * queda encima.
 *
 * Lo que se abre desde un toast, como un `Dialog` en su mensaje, va dentro de ellos y ya sale por
 * encima: ahí no se pueden meter.
 *
 * Devuelve `false` si el navegador no sabe mudar un nodo (`moveBefore`) y ha habido que
 * quitarlo y ponerlo. Ahí no avisa de que el puntero ya no está encima.
 *
 * @internal
 */
export function placeHost(host: HTMLElement): boolean {
  const cover = topDialog(document, host) ?? fullscreenHost(host);
  const parent = cover ?? document.body;
  let moved = true;
  if (host.parentNode !== parent) {
    if (host.isConnected && "moveBefore" in Element.prototype) {
      parent.moveBefore(host, null);
    } else {
      moved = false;
      // Tampoco avisa de que se ha ido el foco.
      const focused = focusedFrom(host);
      if (focused && host.contains(focused)) focused.blur();
      parent.append(host);
    }
  } else if (host.contains(topDialog(document)) || host.contains(document.fullscreenElement)) {
    // Enseñarlos otra vez los pondría encima de lo que se ha abierto desde uno de ellos.
    return true;
  }
  const region = host.firstElementChild as HTMLElement | null;
  if (region && "showPopover" in HTMLElement.prototype) {
    // Quitarlo lo saca de la capa de arriba. Sin nada que la tape, la región es un `<div>` más.
    region.removeAttribute("popover");
    if (cover) {
      region.popover = "manual";
      region.showPopover();
    }
  }
  return moved;
}
