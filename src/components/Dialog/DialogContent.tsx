"use client";

import {
  useEffect,
  useRef,
  type DialogHTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { useDialogContextRequired } from "./DialogContext";

export type DialogContentSize = "sm" | "md" | "lg" | "xl" | "full";
export type DialogContentBackdrop =
  | "default"
  | "blur"
  | "dark"
  | "light"
  | "none";

export interface DialogContentProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" | "id"> {
  /** Tamaño del modal. Por defecto `"md"`. */
  size?: DialogContentSize | undefined;
  /** Estilo del backdrop. Por defecto `"default"`. */
  backdrop?: DialogContentBackdrop | undefined;
  /** Cerrar al hacer click fuera del contenido. Por defecto `true`. */
  closeOnBackdrop?: boolean | undefined;
  /** Permitir cerrar con la tecla ESC. Por defecto `true`. */
  closeOnEsc?: boolean | undefined;
  /** Estado de carga (aplica `ig-dialog-loading`). */
  loading?: boolean | undefined;
  ref?: Ref<HTMLDialogElement> | undefined;
}

/** Los diálogos abiertos, de abajo arriba. */
const openDialogs = new Set<HTMLDialogElement>();

/**
 * Apunta uno recién abierto. Si lleva dentro otros ya abiertos, los pone encima:
 * cuando se abren a la vez, el efecto del de dentro corre antes que el del que lo
 * contiene, y el navegador lo deja debajo, tapado y sin responder.
 */
function addToTop(dialog: HTMLDialogElement): void {
  const inside = [...openDialogs].filter((other) => dialog.contains(other));
  openDialogs.add(dialog);
  for (const inner of inside) {
    // Solo así cambia de sitio. Su aviso de cierre no cuenta (ver `onClose`).
    inner.close();
    inner.showModal();
    openDialogs.delete(inner);
    openDialogs.add(inner);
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
  onClose: consumerOnClose,
  ...rest
}: DialogContentProps) {
  const { open, setOpen, contentId, headerId, titleIds } =
    useDialogContextRequired();
  const innerRef = useRef<HTMLDialogElement>(null);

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
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);
  useEffect(() => {
    const dialog = innerRef.current;
    if (!dialog || !open) return;
    addToTop(dialog);
    return () => {
      openDialogs.delete(dialog);
    };
  }, [open]);

  // Bloquear ESC si closeOnEsc=false (el evento `cancel` precede al cierre).
  useEffect(() => {
    const dialog = innerRef.current;
    if (!dialog || closeOnEsc) return;
    const onCancel = (e: Event) => {
      e.preventDefault();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => {
      dialog.removeEventListener("cancel", onCancel);
    };
  }, [closeOnEsc]);

  const handleRef = (node: HTMLDialogElement | null) => {
    innerRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) (ref as { current: HTMLDialogElement | null }).current = node;
  };

  const backdropClass =
    backdrop === "default"
      ? undefined
      : backdrop === "none"
        ? "ig-dialog-no-backdrop"
        : `ig-dialog-backdrop-${backdrop}`;

  const ariaLabelledByFromConsumer = rest["aria-labelledby"];

  return (
    // `<dialog>` es interactivo nativo; el onClick detecta clicks en el
    // backdrop (target === currentTarget). jsx-a11y no lo entiende.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events,jsx-a11y/no-noninteractive-element-interactions
    <dialog
      {...rest}
      ref={handleRef}
      id={contentId}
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
        setOpen(false);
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
      {children}
    </dialog>
  );
}
