"use client";

import type { DialogHTMLAttributes } from "react";

type ClosedBy = DialogHTMLAttributes<HTMLDialogElement>["closedby"];

interface OpenDialog {
  /** El que pide. El que lleva depende de si está encima (ver `sync`). */
  closedby: ClosedBy;
  /**
   * Adónde vuelve el foco al cerrarlo: a lo que lo tenía al abrirlo y, si eso
   * estaba en otro diálogo que también se ha cerrado, a lo que abrió ese.
   */
  openers: (Element | null)[];
}

/** Los diálogos abiertos, de abajo arriba. */
const openDialogs = new Map<HTMLDialogElement, OpenDialog>();

const listeners = new Set<() => void>();

/**
 * Avisa cada vez que se abre o se cierra uno, y devuelve cómo dejar de escuchar:
 * `useSyncExternalStore(subscribeOpenDialogs, topDialog, () => null)`.
 *
 * @internal
 */
export function subscribeOpenDialogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * El de encima, el único que se puede tocar. `null` si no hay ninguno abierto.
 *
 * @internal
 */
export function topDialog(): HTMLDialogElement | null {
  return [...openDialogs.keys()].at(-1) ?? null;
}

/**
 * Escape es cosa del de encima: los demás llevan `closedby="none"`. Sin eso,
 * Chromium trata juntos los que se abren sin una pulsación de por medio: un solo
 * Escape los cierra todos o, si el de encima no se deja, cierra el siguiente. No
 * se cancela la tecla porque en el navegador hace más cosas: vacía un campo de
 * búsqueda o cierra un popover nativo.
 */
function sync(): void {
  const top = topDialog();
  for (const [dialog, { closedby: own }] of openDialogs) {
    const closedby = dialog === top ? own : "none";
    if (closedby) dialog.setAttribute("closedby", closedby);
    else dialog.removeAttribute("closedby");
  }
  for (const listener of listeners) listener();
}

/**
 * Lo pone encima de todos. Si está abierto, solo cambia de sitio cerrándolo, y
 * mientras tanto sale de la lista: happy-dom avisa del cierre en el acto, y no es
 * que lo haya cerrado nadie (ver `isClosedByBrowser`).
 */
function raise(dialog: HTMLDialogElement, entry: OpenDialog): void {
  openDialogs.delete(dialog);
  if (dialog.open) dialog.close();
  dialog.showModal();
  openDialogs.set(dialog, entry);
}

/**
 * Lo abre encima de los demás; si ya lo está, solo cambia su `closedby`.
 *
 * Los que lleve dentro ya abiertos quedan encima de él: cuando se abren a la vez,
 * el efecto del de dentro corre antes que el del que lo contiene, y el navegador
 * lo dejaría debajo, tapado y sin responder.
 *
 * @internal
 */
export function openDialog(dialog: HTMLDialogElement, closedby: ClosedBy): void {
  const entry = openDialogs.get(dialog);
  if (entry && dialog.open) {
    entry.closedby = closedby;
  } else {
    const inside = [...openDialogs].filter(
      ([other]) => other !== dialog && dialog.contains(other),
    );
    const below = [...openDialogs.values()].at(-1);
    const openers = (entry ?? inside[0]?.[1])?.openers ?? [
      document.activeElement,
      ...(below?.openers ?? []),
    ];
    raise(dialog, { closedby, openers });
    for (const [inner, own] of inside) raise(inner, own);
  }
  sync();
}

/**
 * Lo cierra y lo quita de la lista. El navegador devuelve el foco a lo que lo
 * tenía al abrirlo, si sigue ahí. Con «¿Descartar los cambios?», que cierra
 * también el diálogo desde el que se abrió, no sigue.
 *
 * @internal
 */
export function closeDialog(dialog: HTMLDialogElement): void {
  const entry = openDialogs.get(dialog);
  if (!entry) return;
  openDialogs.delete(dialog);
  if (dialog.open) dialog.close();
  for (const opener of entry.openers) {
    const focused = document.activeElement;
    if (focused && focused !== document.body && !dialog.contains(focused)) break;
    if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
  }
  sync();
}

/**
 * Si lo ha cerrado el navegador (Escape, `close()` a mano, un `<form
 * method="dialog">`) y no `closeDialog`, que lo habría quitado de la lista.
 *
 * @internal
 */
export function isClosedByBrowser(dialog: HTMLDialogElement): boolean {
  return openDialogs.has(dialog) && !dialog.open;
}
