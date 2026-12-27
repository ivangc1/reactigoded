"use client";

import { topDialog } from "@/components/Dialog/openDialogs";
import { focusedFrom } from "@/utils/focusedFrom";
import { raise } from "@/utils/topLayer";

/**
 * El nodo en el que se montan los toasts, para poder mudarlos sin que React se entere: si
 * cambiara el portal, los montaría de nuevo, y perderían el foco y volverían a entrar.
 *
 * @internal
 */
export function createHost(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const host = document.createElement("div");
  // La marca de los portales de lo que flota: por ella se encuentran para subirlos.
  host.setAttribute("data-floating-ui-portal", "");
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
 * Dentro, los toasts van en la capa de arriba del navegador, y así el diálogo no los recorta ni
 * los atenúa. Suben otra vez en cada cambio: el último en llegar es el que queda encima.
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
  if (cover) {
    // Ocupa la ventana, y con `contain` es quien coloca la región. Si no, podría hacerlo un diálogo con
    // `transform`.
    raise(host, { inset: "0", contain: "layout", pointerEvents: "none" });
  } else {
    // Como al principio: sin nada que lo tape, es un `<div>` que no se nota.
    host.removeAttribute("popover");
    host.removeAttribute("style");
    host.style.display = "contents";
  }
  return moved;
}
