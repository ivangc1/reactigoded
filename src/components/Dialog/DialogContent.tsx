"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type DialogHTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { composeRefs } from "@/components/Slot";
import { DialogElementContext, useDialogContextRequired } from "./DialogContext";

export type DialogContentSize = "sm" | "md" | "lg" | "xl" | "full";
export type DialogContentBackdrop =
  | "default"
  | "blur"
  | "dark"
  | "light"
  | "none";

export interface DialogContentProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" | "id"> {
  /**
   * Ancho del diálogo: 24rem (`"sm"`), 32 (`"md"`), 48 (`"lg"`) o 64 (`"xl"`), sin
   * pasar del 90 % de la ventana; `"full"` la ocupa entera. Por defecto `"md"`.
   */
  size?: DialogContentSize | undefined;
  /** Estilo del backdrop. Por defecto `"default"`. */
  backdrop?: DialogContentBackdrop | undefined;
  /** Cerrar al hacer click fuera del contenido. Por defecto `true`. */
  closeOnBackdrop?: boolean | undefined;
  /**
   * Cerrar con Escape. Por defecto `true`. Con `false`, Escape no lo cierra por
   * muchas veces que se pulse, ni cierra los `Dialog` que tenga debajo, ni llama
   * a `onCancel`: deja siempre un botón para salir. Si solo quieres preguntar
   * antes, déjalo en `true`, controla `open` y no lo cambies hasta tener la
   * respuesta.
   */
  closeOnEsc?: boolean | undefined;
  /** Estado de carga (aplica `ig-dialog-loading`). */
  loading?: boolean | undefined;
  ref?: Ref<HTMLDialogElement> | undefined;
}

/** Los diálogos abiertos, de abajo arriba, con el `closedby` que pide cada uno. */
const openDialogs = new Map<
  HTMLDialogElement,
  DialogContentProps["closedby"]
>();

/**
 * Apunta uno recién abierto. Si lleva dentro otros ya abiertos, los pone encima:
 * cuando se abren a la vez, el efecto del de dentro corre antes que el del que lo
 * contiene, y el navegador lo deja debajo, tapado y sin responder.
 */
function addToTop(
  dialog: HTMLDialogElement,
  closedby: DialogContentProps["closedby"],
): void {
  const inside = [...openDialogs].filter(([other]) => dialog.contains(other));
  openDialogs.set(dialog, closedby);
  for (const [inner, own] of inside) {
    // Solo así cambia de sitio. Su aviso de cierre no cuenta (ver `onClose`).
    inner.close();
    inner.showModal();
    openDialogs.delete(inner);
    openDialogs.set(inner, own);
  }
}

/**
 * Escape es cosa del de encima: los demás llevan `closedby="none"`. Sin eso,
 * Chromium trata juntos los que se abren sin una pulsación de por medio: un solo
 * Escape los cierra todos o, si el de encima no se deja, cierra el siguiente. No
 * se cancela la tecla porque en el navegador hace más cosas: vacía un campo de
 * búsqueda o cierra un popover nativo.
 */
function syncClosedBy(): void {
  const top = [...openDialogs.keys()].at(-1);
  for (const [dialog, own] of openDialogs) {
    const closedby = dialog === top ? own : "none";
    if (closedby) dialog.setAttribute("closedby", closedby);
    else dialog.removeAttribute("closedby");
  }
}

/**
 * DialogContent — el `<dialog>` HTML nativo gestionado por el Provider
 * `Dialog`. Sale en top-layer (sobre cualquier z-index/overflow ancestro),
 * aplica `role="dialog"` + `aria-modal` automáticos del browser, y reusa
 * el focus trap + restauración nativos.
 *
 * Debe usarse dentro de `<Dialog>`. Si necesitas componer header / body /
 * footer, mete `<DialogHeader>` / `<DialogBody>` / `<DialogFooter>` como
 * children de este componente.
 *
 * @example
 * <Dialog defaultOpen>
 *   <DialogTrigger>Abrir</DialogTrigger>
 *   <DialogContent size="md">
 *     <DialogHeader>Título <DialogClose /></DialogHeader>
 *     <DialogBody>Contenido</DialogBody>
 *   </DialogContent>
 * </Dialog>
 */
export function DialogContent({
  size = "md",
  backdrop = "default",
  closeOnBackdrop = true,
  closeOnEsc = true,
  loading = false,
  className,
  children,
  ref,
  // Codex P2 sobre PR #72 (DialogContent hereda esos handlers de
  // PR antiguo) + codex P2 sobre PR #86 (mismo motivo para onClose):
  // extraer handlers que el consumer pueda pasar para chainearlos
  // en lugar de shadowear silenciosamente. El consumer puede usar
  // onClose para analytics, cleanup, etc — nuestro wrapper interno
  // lo invoca PRIMERO y luego ejecuta su lógica de sync de state.
  onPointerDown: consumerOnPointerDown,
  onClick: consumerOnClick,
  onCancel: consumerOnCancel,
  onClose: consumerOnClose,
  ...rest
}: DialogContentProps) {
  const { open, setOpen, contentId, headerId, titleIds } =
    useDialogContextRequired();
  const innerRef = useRef<HTMLDialogElement>(null);
  // Un estado y no la ref: lo que flota dentro tiene que enterarse de que llega.
  const [element, setElement] = useState<HTMLDialogElement | null>(null);

  // Al abrirse es cuando el lector de pantalla lee el nombre y la descripción.
  // Si se monta ya abierto, el título y el mensaje se apuntan en un layout effect
  // y el `<dialog>` no los lleva hasta el render siguiente: se espera a él.
  const [named, setNamed] = useState(false);
  useIsoLayoutEffect(() => {
    setElement(innerRef.current);
    setNamed(true);
  }, []);
  const show = open && named;

  // H-02 (RC1 gate review): drag-out parity tracking. Sin este ref,
  // un mousedown dentro del contenido + mouseup sobre el backdrop
  // disparaba un `click` event con `target === currentTarget` (el
  // <dialog>) — el handler de backdrop lo interpretaba como click
  // legítimo en backdrop y cerraba el modal, abandonando la selección
  // del usuario. Fix: registrar el target del pointerdown; solo
  // considerar backdrop click si AMBOS pointerdown y click tienen
  // target=dialog (no si pointerdown empezó en contenido).
  const pointerdownTargetRef = useRef<EventTarget | null>(null);

  // Sincroniza estado del Provider con el estado nativo del <dialog>.
  useEffect(() => {
    const dialog = innerRef.current;
    if (!dialog) return;
    if (show && !dialog.open) dialog.showModal();
    else if (!show && dialog.open) dialog.close();
  }, [show]);

  // Si se insiste con Escape, Chromium cierra sin dejar cancelarlo. Si `open`
  // sigue en `true` después de pedir el cierre, el padre no lo ha aceptado: se
  // vuelve a abrir. Es un layout effect para ir antes que el diálogo que el padre
  // abra para preguntar, que tiene que quedar encima.
  const closedByBrowserRef = useRef(false);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  useIsoLayoutEffect(() => {
    if (!closedByBrowserRef.current) return;
    closedByBrowserRef.current = false;
    const dialog = innerRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  });

  // closeOnEsc=false: `closedby="none"` y, para Safari, que no lo tiene, cancelar
  // el evento `cancel` que precede al cierre (en `onCancel`).
  const closedby = closeOnEsc ? rest.closedby : "none";
  useEffect(() => {
    const dialog = innerRef.current;
    if (!dialog) return;
    if (!show) openDialogs.delete(dialog);
    // Si ya estaba, conserva su sitio.
    else if (openDialogs.has(dialog)) openDialogs.set(dialog, closedby);
    else addToTop(dialog, closedby);
    syncClosedBy();
  }, [show, closedby]);
  useEffect(() => {
    const dialog = innerRef.current;
    if (!dialog) return;
    return () => {
      openDialogs.delete(dialog);
      syncClosedBy();
    };
  }, []);

  const setRefs = useCallback(
    (node: HTMLDialogElement | null) => composeRefs(innerRef, ref)?.(node),
    [ref],
  );

  const backdropClass = backdrop === "default" ? undefined : `ig-dialog-backdrop-${backdrop}`;

  const ariaLabelledByFromConsumer = rest["aria-labelledby"];

  return (
    // `<dialog>` es interactivo nativo; el onClick detecta clicks en el
    // backdrop (target === currentTarget). jsx-a11y no lo entiende.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events,jsx-a11y/no-noninteractive-element-interactions
    <dialog
      {...rest}
      ref={setRefs}
      id={contentId}
      closedby={closedby}
      className={cn(
        "ig-dialog",
        size !== "md" && `ig-dialog-${size}`,
        backdropClass,
        loading && "ig-dialog-loading",
        className,
      )}
      // Nombre accesible: el del consumer; si no, el título que separa
      // DialogHeader de sus controles; si no, la cabecera entera.
      aria-labelledby={
        ariaLabelledByFromConsumer ?? titleIds ?? headerId ?? undefined
      }
      aria-busy={loading || undefined}
      onCancel={(e) => {
        // Llega también el de lo que hay dentro: otro diálogo, porque React lo
        // hace subir, o un `<input type="file">`.
        if (e.target !== e.currentTarget) return;
        consumerOnCancel?.(e);
        // Si ya no se puede cancelar, lo cierra el navegador y sigue `onClose`.
        if (e.defaultPrevented || !e.cancelable) return;
        // Se pide el cierre al estado, como el botón y el fondo: en controlled,
        // el padre puede no aceptarlo.
        e.preventDefault();
        if (closeOnEsc) setOpen(false);
      }}
      onClose={(e) => {
        // React hace subir `onClose` por el árbol, aunque el `close` nativo no
        // burbujee: si se ha cerrado un diálogo que está dentro, no es cosa de
        // este.
        if (e.target !== e.currentTarget) return;
        // El aviso llega después del cierre, a veces bastante. Si el diálogo ya
        // está abierto otra vez, habla de algo que ya no es verdad.
        if (e.currentTarget.open) return;
        consumerOnClose?.(e);
        // Si lo ha cerrado el estado, el estado ya lo sabe.
        if (!open) return;
        // Lo ha cerrado el navegador (Escape, `close()` a mano, un `<form
        // method="dialog">`): notifica al provider para que actualice el state
        // interno o dispare onOpenChange en controlled.
        closedByBrowserRef.current = true;
        setOpen(false);
        rerender();
      }}
      onPointerDown={(e) => {
        // Codex P2 sobre PR #72: chain consumer handler primero —
        // permite que el consumer haga preventDefault si quiere
        // bloquear el tracking de drag (raro, pero respeta su API).
        consumerOnPointerDown?.(e);
        pointerdownTargetRef.current = e.target;
      }}
      onClick={(e) => {
        // Chain consumer handler primero (mismo motivo que pointerdown).
        consumerOnClick?.(e);
        const pointerdownTarget = pointerdownTargetRef.current;
        // Reset para el siguiente interacción independientemente
        // de si cerramos o no.
        pointerdownTargetRef.current = null;
        // Si el consumer canceló el evento, no cerramos.
        if (e.defaultPrevented) return;
        if (!closeOnBackdrop) return;
        // H-02: cerrar SOLO si el pointerdown empezó en el backdrop
        // (target=dialog) o nunca se registró (click programático).
        if (
          e.target === e.currentTarget &&
          (pointerdownTarget === null ||
            pointerdownTarget === e.currentTarget)
        ) {
          setOpen(false);
        }
      }}
    >
      <DialogElementContext.Provider value={element}>
        {children}
      </DialogElementContext.Provider>
    </dialog>
  );
}
