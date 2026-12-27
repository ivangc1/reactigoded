"use client";

import type { DialogHTMLAttributes, RefObject } from "react";
import { focusedFrom, type Focusable } from "@/utils/focusedFrom";

interface OpenOptions {
  /** El que pide. El que lleva depende de si está encima (ver `sync`). */
  closedby: DialogHTMLAttributes<HTMLDialogElement>["closedby"];
  /** Lo que recibe el foco cada vez que se abre, en vez del primer control. */
  initialFocus: RefObject<HTMLElement | null> | undefined;
}

interface OpenDialog extends OpenOptions {
  /**
   * Adónde vuelve el foco al cerrarlo: a lo que lo tenía al abrirlo y, si eso
   * estaba en otro diálogo que también se ha cerrado, a lo que abrió ese.
   */
  openers: (Focusable | null)[];
}

/** Los diálogos abiertos, de abajo arriba. */
const openDialogs = new Map<HTMLDialogElement, OpenDialog>();

const listeners = new Set<() => void>();

/**
 * Avisa cada vez que se abre o se cierra uno, y devuelve cómo dejar de escuchar. Al
 * cerrarse avisa antes: lo que se haya metido en él (los toasts) sale a tiempo.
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
 * El de encima, el único que se puede tocar. `null` si no hay ninguno abierto. Cada documento
 * tiene el suyo: el de un `<iframe>` no tapa la página que lo lleva. Con `outside`, el de
 * encima de los que no están dentro de ese nodo.
 *
 * @internal
 */
export function topDialog(page: Document, outside?: Node): HTMLDialogElement | null {
  const dialogs = [...openDialogs.keys()].filter((dialog) => dialog.ownerDocument === page);
  return dialogs.findLast((dialog) => !outside?.contains(dialog)) ?? null;
}

/**
 * Si ese nodo lleva dentro alguno de los abiertos.
 *
 * @internal
 */
export function holdsDialog(node: Node | null): boolean {
  return [...openDialogs.keys()].some((dialog) => node?.contains(dialog));
}

/**
 * Escape es cosa del de encima: los demás llevan `closedby="none"`. Sin eso,
 * Chromium trata juntos los que se abren sin una pulsación de por medio: un solo
 * Escape los cierra todos o, si el de encima no se deja, cierra el siguiente. No
 * se cancela la tecla porque en el navegador hace más cosas: vacía un campo de
 * búsqueda o cierra un popover nativo.
 */
function sync(): void {
  for (const [dialog, { closedby: own }] of openDialogs) {
    const closedby = dialog === topDialog(dialog.ownerDocument) ? own : "none";
    if (closedby) dialog.setAttribute("closedby", closedby);
    else dialog.removeAttribute("closedby");
  }
  for (const listener of listeners) listener();
}

// jsdom, donde muchas apps prueban sus pantallas, no tiene `showModal` ni `close`: ahí
// se abre y se cierra con el atributo.
function show(dialog: HTMLDialogElement): void {
  if ("showModal" in HTMLDialogElement.prototype) dialog.showModal();
  else dialog.setAttribute("open", "");
}

function hide(dialog: HTMLDialogElement): void {
  if ("close" in HTMLDialogElement.prototype) {
    dialog.close();
  } else {
    dialog.removeAttribute("open");
    dialog.dispatchEvent(new Event("close"));
  }
}

/**
 * Lo pone encima de todos. Si está abierto, solo cambia de sitio cerrándolo, y
 * mientras tanto sale de la lista: happy-dom avisa del cierre en el acto, y no es
 * que lo haya cerrado nadie (ver `isClosedByBrowser`).
 */
function raise(dialog: HTMLDialogElement, entry: OpenDialog): void {
  openDialogs.delete(dialog);
  if (dialog.open) hide(dialog);
  // Con el atributo, el navegador lo enfoca directamente. Con `focus()` después de
  // abrirlo, el primer control ganaría el foco y lo perdería, y los formularios que
  // validan al salir de un campo empezarían con un error.
  const target = entry.initialFocus?.current;
  target?.setAttribute("autofocus", "");
  show(dialog);
  target?.removeAttribute("autofocus");
  // Si aun así no lo tiene: happy-dom y jsdom, por ejemplo, no enfocan nada al abrir.
  if (target && focusedFrom(target) !== target) target.focus();
  openDialogs.set(dialog, entry);
  // Un menú de dentro que ya estuviera en la capa de arriba (`escapeClipping`) ha quedado debajo.
  for (const portal of dialog.querySelectorAll<HTMLElement>("[data-floating-ui-portal][popover]")) {
    portal.hidePopover();
    portal.showPopover();
  }
}

/**
 * Lo abre encima de los demás; si ya lo está, solo cambia lo que pide.
 *
 * Los que lleve dentro ya abiertos quedan encima de él: cuando se abren a la vez,
 * el efecto del de dentro corre antes que el del que lo contiene, y el navegador
 * lo dejaría debajo, tapado y sin responder.
 *
 * @internal
 */
export function openDialog(dialog: HTMLDialogElement, options: OpenOptions): void {
  const entry = openDialogs.get(dialog);
  if (entry && dialog.open) {
    Object.assign(entry, options);
  } else {
    const inside = [...openDialogs].filter(
      ([other]) => other !== dialog && dialog.contains(other),
    );
    const below = [...openDialogs.values()].at(-1);
    const openers = (entry ?? inside[0]?.[1])?.openers ?? [
      focusedFrom(dialog),
      ...(below?.openers ?? []),
    ];
    raise(dialog, { ...options, openers });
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
  sync();
  if (dialog.open) hide(dialog);
  for (const opener of entry.openers) {
    const focused = focusedFrom(dialog);
    if (focused && !dialog.contains(focused)) break;
    opener?.focus({ preventScroll: true });
  }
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
