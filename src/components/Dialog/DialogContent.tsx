"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type DialogHTMLAttributes,
  type Ref,
  type RefObject,
} from "react";
import { cn } from "@/utils/cn";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { composeRefs } from "@/components/Slot";
import { DialogElementContext, useDialogContextRequired } from "./DialogContext";
import { closeDialog, isClosedByBrowser, openDialog } from "./openDialogs";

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
  /**
   * Deja montado lo de dentro con el diálogo cerrado: al volver a abrirlo, sigue lo
   * que se había escrito. Por defecto `false`: se monta al abrir y se quita al
   * cerrar.
   */
  keepMounted?: boolean | undefined;
  /**
   * Lo que recibe el foco al abrirse. Por defecto, el primer control.
   *
   * `autoFocus` no sirve aquí: React enfoca al montar, y el diálogo aún no se ha
   * abierto.
   */
  initialFocus?: RefObject<HTMLElement | null> | undefined;
  ref?: Ref<HTMLDialogElement> | undefined;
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
  keepMounted = false,
  initialFocus,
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

  // Al abrirse es cuando el lector de pantalla lee el nombre y la descripción. Los
  // apuntan el título y el mensaje al montarse, en un layout effect, y el `<dialog>`
  // no los lleva hasta el render siguiente: se espera a él.
  const [named, setNamed] = useState(false);
  const show = open && named;
  useIsoLayoutEffect(() => {
    setNamed(open);
    // Si un `<Suspense>` lo esconde, al volver corre otra vez esto y se abre.
    return () => {
      setNamed(false);
    };
  }, [open]);
  useIsoLayoutEffect(() => {
    const dialog = innerRef.current;
    setElement(dialog);
    // Al quitarlo sin cerrarlo, el navegador no devuelve el foco; y escondido por
    // un `<Suspense>`, seguiría tapando la página.
    return () => {
      if (dialog) closeDialog(dialog);
    };
  }, []);

  // H-02 (RC1 gate review): drag-out parity tracking. Sin este ref,
  // un mousedown dentro del contenido + mouseup sobre el backdrop
  // disparaba un `click` event con `target === currentTarget` (el
  // <dialog>) — el handler de backdrop lo interpretaba como click
  // legítimo en backdrop y cerraba el modal, abandonando la selección
  // del usuario. Fix: registrar el target del pointerdown; solo
  // considerar backdrop click si AMBOS pointerdown y click tienen
  // target=dialog (no si pointerdown empezó en contenido).
  const pointerdownTargetRef = useRef<EventTarget | null>(null);

  // closeOnEsc=false: `closedby="none"` y, para Safari, que no lo tiene, cancelar
  // el evento `cancel` que precede al cierre (en `onCancel`).
  const closedby = closeOnEsc ? rest.closedby : "none";

  // Abrirse va en un efecto y cerrarse en un layout effect, que corre antes: lo que
  // lo abre (un menú, otro diálogo) se cierra y deja el foco en su sitio, y es ahí
  // adonde vuelve al cerrarse este. Además es antes de pintar: lo de dentro ya se ha
  // quitado, y se vería la caja vacía.
  useEffect(() => {
    const dialog = innerRef.current;
    if (dialog && show) openDialog(dialog, { closedby, initialFocus });
  }, [show, closedby, initialFocus]);
  useIsoLayoutEffect(() => {
    const dialog = innerRef.current;
    if (dialog && !show) closeDialog(dialog);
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
    if (dialog && open) openDialog(dialog, { closedby, initialFocus });
  });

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
        const dialog = e.currentTarget;
        // React hace subir `onClose` por el árbol, aunque el `close` nativo no
        // burbujee: si se ha cerrado un diálogo que está dentro, no es cosa de
        // este.
        if (e.target !== dialog) return;
        // El aviso llega después del cierre, a veces bastante. Si el diálogo ya
        // está abierto otra vez, habla de algo que ya no es verdad.
        if (dialog.open) return;
        const closedByBrowser = isClosedByBrowser(dialog);
        // Nadie ha pedido cerrarlo: lo tiene escondido un `<Suspense>`.
        if (open && !closedByBrowser) return;
        consumerOnClose?.(e);
        // Si lo ha cerrado el estado, el estado ya lo sabe.
        if (!closedByBrowser) return;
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
        {open || keepMounted ? children : null}
      </DialogElementContext.Provider>
    </dialog>
  );
}
