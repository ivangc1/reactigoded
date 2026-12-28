"use client";

import type { DialogHTMLAttributes, RefObject } from "react";
import { focusedFrom, type Focusable } from "@/utils/focusedFrom";
import { watchShown } from "@/utils/isHidden";
import { raiseInside } from "@/utils/topLayer";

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
  /** Si no tapa la página, porque no se ve (ver `suspendWhileHidden`). */
  suspended?: boolean;
}

/** Los diálogos abiertos, de abajo arriba. */
const openDialogs = new Map<HTMLDialogElement, OpenDialog>();

const inPage = (page: Document) =>
  [...openDialogs].filter(([dialog]) => dialog.ownerDocument === page);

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
 * El de encima, el único que se puede tocar. `null` si ninguno tapa la página. Cada documento
 * tiene el suyo: el de un `<iframe>` no tapa la página que lo lleva. Con `outside`, el de
 * encima de los que no están dentro de ese nodo.
 *
 * @internal
 */
export function topDialog(page: Document, outside?: Node): HTMLDialogElement | null {
  const top = inPage(page).findLast(
    ([dialog, { suspended }]) => !suspended && !outside?.contains(dialog),
  );
  return top?.[0] ?? null;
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
 * Lo pone encima de todos, con el foco en `target`. Si está abierto, solo cambia de
 * sitio cerrándolo, y mientras tanto sale de la lista: happy-dom avisa del cierre en el
 * acto, y no es que lo haya cerrado nadie (ver `isClosedByBrowser`).
 */
function raise(
  dialog: HTMLDialogElement,
  entry: OpenDialog,
  target: Focusable | null | undefined = entry.initialFocus?.current,
): void {
  openDialogs.delete(dialog);
  if (dialog.open) hide(dialog);
  // Con el atributo, el navegador lo enfoca directamente. Con `focus()` después de
  // abrirlo, el primer control ganaría el foco y lo perdería, y los formularios que
  // validan al salir de un campo empezarían con un error.
  target?.setAttribute("autofocus", "");
  show(dialog);
  target?.removeAttribute("autofocus");
  // Si aun así no lo tiene: happy-dom y jsdom, por ejemplo, no enfocan nada al abrir.
  if (target && focusedFrom(target) !== target) target.focus();
  entry.suspended = false;
  openDialogs.set(dialog, entry);
  raiseInside(dialog);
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
 * Lo quita de delante de la página. El navegador devuelve el foco a lo que lo
 * tenía al abrirlo, si sigue ahí. Con «¿Descartar los cambios?», que cierra
 * también el diálogo desde el que se abrió, no sigue.
 */
function lower(dialog: HTMLDialogElement, openers: OpenDialog["openers"]): void {
  sync();
  if (dialog.open) hide(dialog);
  for (const opener of openers) {
    const focused = focusedFrom(dialog);
    if (focused && !dialog.contains(focused)) break;
    opener?.focus({ preventScroll: true });
  }
}

/**
 * Lo cierra y lo quita de la lista.
 *
 * @internal
 */
export function closeDialog(dialog: HTMLDialogElement): void {
  const entry = openDialogs.get(dialog);
  if (!entry) return;
  openDialogs.delete(dialog);
  // Si ya no tapaba la página, el foco volvió entonces.
  lower(dialog, entry.suspended ? [] : entry.openers);
}

// No es `isHidden`: el `aria-hidden` que le pone a la página el modal de otra librería no la
// esconde a la vista. En jsdom no hay `checkVisibility`.
const isVisible = (el: Element) =>
  !("checkVisibility" in el) || el.checkVisibility({ visibilityProperty: true });

/**
 * Si se ve algo de él. Con `display: none`, nada. Con `visibility: hidden`, lo de dentro puede decir
 * lo contrario, y al empezar una transición para verse aún dice que no.
 */
const isSeen = (dialog: HTMLDialogElement) =>
  isVisible(dialog) ||
  (dialog.checkVisibility() &&
    (dialog.getAnimations().some((one) => (one as CSSTransition).transitionProperty === "visibility") ||
      [...dialog.querySelectorAll("*")].some(isVisible)));

/**
 * Vuelve a abrir, de abajo arriba, los que se ven. Los demás se quedan en su sitio de la lista. Al que
 * ya tapaba la página no se le nota: ni pierde el foco ni aparece otra vez poco a poco.
 */
function restack(dialogs: [HTMLDialogElement, OpenDialog][]): void {
  const focused = focusedFrom(dialogs[0]?.[0] ?? null);
  const seen = dialogs.filter(([dialog]) => isSeen(dialog));
  const covering = seen.filter(([, { suspended }]) => !suspended);
  for (const [i, [dialog, entry]] of seen.entries()) {
    // El foco, al botón que abrió el siguiente, que es adonde volverá al cerrarlo; y en el último,
    // donde estaba.
    const next = seen[i + 1];
    const target = next ? next[1].openers[0] : focused;
    raise(dialog, entry, target && dialog.contains(target) ? target : undefined);
  }
  for (const [dialog, entry] of dialogs) {
    openDialogs.delete(dialog);
    openDialogs.set(dialog, entry);
  }
  sync();
  // Las animaciones que empiezan ahora, suyas o de lo que lleva dentro, ya se vieron.
  for (const [dialog] of covering) {
    for (const one of dialog.getAnimations({ subtree: true })) {
      if (one.playState === "running" && one.currentTime === 0) one.currentTime = 1e6;
    }
  }
}

/** Deja de tapar la página, sin cerrarse. */
function suspend(dialog: HTMLDialogElement, entry: OpenDialog): void {
  entry.suspended = true;
  lower(dialog, entry.openers);
  dialog.setAttribute("open", "hidden");
  // Si con eso se ve, nuestra regla le gana a la tuya, que va en una `@layer`: sin ella.
  if (isSeen(dialog)) dialog.setAttribute("open", "");
  // Escape es para el último que se abrió, y ahora el navegador cree que es este.
  restack(inPage(dialog.ownerDocument));
}

/**
 * Vuelve a poner delante de la página uno que ya se ve, y a la vez los demás que estén igual. Si hay
 * otro encima, espera a que se cierre: quien lo usa no pierde el foco.
 */
function resume(dialog: HTMLDialogElement): void {
  const all = inPage(dialog.ownerDocument);
  const free = all.slice(all.findLastIndex(([, { suspended }]) => !suspended) + 1);
  if (free.some(([one]) => one === dialog)) restack(free);
}

/**
 * Mientras no se vea nada de él, porque lo esconde tu CSS, deja de tapar la página sin cerrarse: el
 * navegador seguiría sin dejar tocarla, y en un móvil no hay Escape. Se queda con el atributo
 * `open`, para saber cuándo volvería a verse. Devuelve cómo dejar de mirar.
 *
 * @internal
 */
export function suspendWhileHidden(dialog: HTMLDialogElement): () => void {
  const page = dialog.ownerDocument;
  const view = page.defaultView ?? window;
  let timer: number | undefined;
  const look = (waited = false) => {
    const entry = openDialogs.get(dialog);
    // Si está en la lista sin `open`, lo ha cerrado el navegador, y su aviso está al llegar. Y donde
    // nada ocupa sitio, como en happy-dom o en un `<iframe>` escondido, no se sabe si se ve.
    if (!entry || !dialog.open || page.documentElement.clientWidth === 0) return;
    if (isSeen(dialog)) {
      if (entry.suspended) resume(dialog);
      return;
    }
    // Con otro a la vista encima, la app puede haberlo apartado para preguntar algo.
    const top = topDialog(page);
    if (!entry.suspended && top && isSeen(top)) return;
    if (waited && !entry.suspended) suspend(dialog, entry);
    // Con un margen: al cerrarse el de encima, puede tardar un poco en volver a verse. Y después se
    // sigue mirando: si lo enseña un `:has()`, no avisa nada.
    timer ??= view.setTimeout(() => {
      timer = undefined;
      look(true);
    }, 250);
  };
  const onChange = () => { look(); };
  const stop = watchShown(dialog, onChange, { itself: true });
  // Si lo que lo esconde es un `:has()`, se nota en que pierde el foco o, si no lo tenía, en que
  // alguien intenta pulsar la página. En un microtask: abrir o cerrar otro también mueve el foco,
  // y la lista está a medias.
  const listening = new AbortController();
  const later = () => { queueMicrotask(onChange); };
  for (const type of ["focusout", "pointerdown"]) {
    view.addEventListener(type, later, { signal: listening.signal, capture: true });
  }
  return () => {
    stop();
    listening.abort();
    view.clearTimeout(timer);
  };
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
