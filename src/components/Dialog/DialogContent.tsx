"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type DialogHTMLAttributes,
  type MouseEvent,
  type Ref,
  type RefObject,
  type SyntheticEvent,
} from "react";
import { cn } from "@/utils/cn";
import { labelsOf, lacksName } from "@/utils/lacksName";
import { usedPresses } from "@/utils/usedPresses";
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
  /**
   * El fondo que tapa la página: `"default"` la oscurece, `"dark"` más, `"light"` la
   * aclara, `"blur"` la desenfoca y `"none"` no la tapa, aunque sigue sin poderse
   * tocar. Por defecto `"default"`.
   */
  backdrop?: DialogContentBackdrop | undefined;
  /** Cerrar al pulsar fuera. Por defecto `true`. */
  closeOnBackdrop?: boolean | undefined;
  /**
   * Cerrar con Escape. Por defecto `true`. Con `false`, Escape no lo cierra por
   * muchas veces que se pulse, ni cierra los `Dialog` que tenga debajo, ni llama
   * a `onCancel`: deja siempre un botón para salir. Si solo quieres preguntar
   * antes, déjalo en `true`, controla `open` y no lo cambies hasta tener la
   * respuesta.
   */
  closeOnEsc?: boolean | undefined;
  /**
   * Está trabajando: se atenúa, y no se puede pulsar ni enviar nada de dentro,
   * tampoco con el teclado. Pulsar fuera no lo cierra; Escape sí, y para impedirlo
   * tienes `closeOnEsc={false}` mientras dure. Por defecto `false`.
   */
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

/** En el fondo: el destino es el `<dialog>`, y fuera de su caja. Dentro es un hueco. */
function isOnBackdrop(e: MouseEvent<HTMLDialogElement>): boolean {
  if (e.target !== e.currentTarget) return false;
  const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect();
  return (
    e.clientX <= left || e.clientX >= right || e.clientY <= top || e.clientY >= bottom
  );
}

/**
 * Lo que para `loading`. El ratón no llega (`pointer-events: none`), pero Enter y
 * Espacio también son clics, y Enter en un campo envía el formulario. Lo de otro
 * diálogo abierto encima, desde dentro de este, es cosa suya, y los toasts también.
 */
function block(e: SyntheticEvent<HTMLDialogElement>): void {
  if ((e.target as Element).closest("dialog, .ig-toast-container") !== e.currentTarget) return;
  e.preventDefault();
  e.stopPropagation();
}

/** Si da nombre al diálogo y lleva botones dentro. En un `<h2>`, se entiende que es aposta. */
function mixesButtons(label: Element | null): boolean {
  const header = label?.closest(".ig-dialog-header");
  if (!label || !header || label.matches("h1, h2, h3, h4, h5, h6, [role=heading]")) return false;
  return (
    label.querySelector("button, input, select, textarea, summary, [role=button]") !== null ||
    (label === header && [...label.children].some((el) => el.matches("a[href]")))
  );
}

/** Qué le pasa al nombre del diálogo, para avisar en desarrollo. */
function nameProblem(dialog: HTMLDialogElement): string | undefined {
  if (lacksName(dialog)) {
    return "<DialogContent> no tiene nombre: pon el título en un <DialogHeader>, o dale un `aria-label`.";
  }
  return labelsOf(dialog).some(mixesButtons)
    ? "<DialogHeader> no distingue el título de los botones, y el diálogo se llama como todo junto: pon el título en un <h2> directamente dentro, o dale un `aria-label` a <DialogContent>."
    : undefined;
}

/**
 * DialogContent — la ventana. Es el `<dialog>` del navegador, abierto como modal:
 * tapa la página, que no se puede tocar ni desplazar, y se cierra con Escape o al
 * pulsar fuera.
 *
 * Al abrirse, el foco va al primer control (o a `initialFocus`) y no sale del
 * diálogo; al cerrarse, vuelve a lo que lo abrió. Su nombre es el título del
 * `<DialogHeader>`. Si no lleva cabecera, o quieres otro, ponle un `aria-label`.
 *
 * Va dentro de `<Dialog>`. Si no cabe en la ventana se desplaza el `<DialogBody>`, y
 * la cabecera y el pie se quedan a la vista.
 *
 * @example
 * <Dialog>
 *   <DialogTrigger asChild>
 *     <Button>Editar</Button>
 *   </DialogTrigger>
 *   <DialogContent size="lg">
 *     <DialogHeader>
 *       <h2>Editar el perfil</h2>
 *       <DialogClose />
 *     </DialogHeader>
 *     <DialogBody>…</DialogBody>
 *     <DialogFooter>
 *       <Button>Guardar</Button>
 *     </DialogFooter>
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
  // Primero corre el de la app. `preventDefault()` en `onClick` u `onCancel` evita el
  // cierre.
  onPointerDown: consumerOnPointerDown,
  onClick: consumerOnClick,
  onClickCapture: consumerOnClickCapture,
  onSubmitCapture: consumerOnSubmitCapture,
  onCancel: consumerOnCancel,
  onClose: consumerOnClose,
  ...rest
}: DialogContentProps) {
  const { open, setOpen, contentId, titleIds } = useDialogContextRequired();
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

  // Si la última pulsación empezó en el fondo. `null` si no ha habido: un `click()`
  // hecho desde código también vale.
  const pressedBackdropRef = useRef<boolean | null>(null);

  // closeOnEsc=false: `closedby="none"`. Safari no lo tiene y manda `cancel` antes de
  // cerrar: ahí se cancela, y la app no se entera (en `onCancel`).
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

  const warnedRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const dialog = innerRef.current;
    if (warnedRef.current || !show || !dialog) return;
    const problem = nameProblem(dialog);
    if (problem === undefined) return;
    warnedRef.current = true;
    console.warn(`[reactigoded] ${problem}`);
  }, [show]);

  const setRefs = useCallback(
    (node: HTMLDialogElement | null) => composeRefs(innerRef, ref)?.(node),
    [ref],
  );

  const backdropClass = backdrop === "default" ? undefined : `ig-dialog-backdrop-${backdrop}`;

  return (
    // El `onClick` es solo para el fondo; con el teclado está Escape.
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
      aria-labelledby={
        rest["aria-labelledby"] ??
        (rest["aria-label"] ? undefined : (titleIds ?? undefined))
      }
      aria-busy={loading || rest["aria-busy"]}
      onCancel={(e) => {
        // Llega también el de lo que hay dentro: otro diálogo, porque React lo
        // hace subir, o un `<input type="file">`.
        if (e.target !== e.currentTarget) return;
        if (closeOnEsc) consumerOnCancel?.(e);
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
        consumerOnPointerDown?.(e);
        pressedBackdropRef.current =
          isOnBackdrop(e) && !usedPresses.has(e.nativeEvent);
      }}
      onClick={(e) => {
        consumerOnClick?.(e);
        // Seleccionar un texto arrastrando y soltar fuera acaba en un clic en el
        // fondo. Solo cuenta el que también ha empezado ahí.
        const pressedBackdrop = pressedBackdropRef.current ?? true;
        pressedBackdropRef.current = null;
        if (e.defaultPrevented || !closeOnBackdrop) return;
        if (pressedBackdrop && isOnBackdrop(e)) setOpen(false);
      }}
      onClickCapture={(e) => {
        consumerOnClickCapture?.(e);
        if (loading) block(e);
      }}
      onSubmitCapture={(e) => {
        consumerOnSubmitCapture?.(e);
        if (loading) block(e);
      }}
    >
      <DialogElementContext.Provider value={element}>
        {open || keepMounted ? children : null}
      </DialogElementContext.Provider>
    </dialog>
  );
}
