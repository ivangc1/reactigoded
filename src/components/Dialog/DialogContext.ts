"use client";

import { createContext, useContext } from "react";

/**
 * Lo que `Dialog` (el provider) reparte a sus partes: `DialogContent`,
 * `DialogTrigger`, `DialogHeader`, `DialogBody`, `DialogClose` y
 * `AlertDialogContent`. No se exporta: su forma puede cambiar.
 *
 * @internal
 */
export interface DialogContextValue {
  /** Estado abierto/cerrado del Dialog. */
  open: boolean;
  /**
   * Actualiza el estado de apertura. En modo uncontrolled actualiza el
   * state interno; en controlled dispara `onOpenChange`. Con `options.silent`
   * no avisa: para sincronizar con una prop, que no es cosa del usuario.
   */
  setOpen: (open: boolean, options?: { silent?: boolean | undefined }) => void;
  /**
   * ID del `<dialog>` (DialogContent), usado por `DialogTrigger` como
   * `aria-controls` y por `aria-haspopup="dialog"` para anunciar la
   * relación al SR. Estable durante la vida del Dialog provider.
   */
  contentId: string;
  /**
   * ID del DialogHeader registrado. Detecta un segundo header y, si el header
   * no registra título (`titleIds`), nombra el dialog vía `aria-labelledby`.
   */
  headerId: string | null;
  /** Registra/limpia el id del header. Lo invoca DialogHeader al montar. */
  setHeaderId: (id: string | null) => void;
  /**
   * IDREF(s) del título que DialogHeader separa de sus controles (el `h1`–`h6`
   * hijo directo, o el texto y los elementos no interactivos), para el
   * `aria-labelledby` del dialog. `null` cuando la cabecera entera es el
   * título (no tiene controles) o no hay header.
   */
  titleIds: string | null;
  /** Registra/limpia `titleIds`. Lo invoca DialogHeader. */
  setTitleIds: (ids: string | null) => void;
  /** IDs de los `DialogBody` montados: el mensaje de un `AlertDialogContent`. */
  bodyIds: readonly string[];
  /** Apunta un `DialogBody` y devuelve cómo borrarlo. Lo invoca DialogBody. */
  addBody: (id: string) => () => void;
}

/** @internal */
export const DialogContext = createContext<DialogContextValue | null>(null);

/**
 * El `<dialog>` de alrededor, para lo que flota dentro (`Menu`, `Tooltip`):
 * colgado de `body` quedaría detrás del diálogo y no se podría tocar.
 * `undefined` fuera de un diálogo; `null`, dentro, hasta que el `<dialog>` está
 * montado.
 *
 * @internal
 */
export const DialogElementContext = createContext<
  HTMLDialogElement | null | undefined
>(undefined);

/**
 * Hook interno usado por subcomponentes del Dialog. Devuelve `null` cuando se
 * usa fuera de Dialog (los subcomponentes son tolerantes, no obligan a Dialog).
 *
 * @internal
 */
export function useDialogContextOptional(): DialogContextValue | null {
  return useContext(DialogContext);
}

/**
 * Hook que requiere el Provider — usado por DialogContent y DialogTrigger
 * que no tienen sentido fuera de `<Dialog>`. Lanza error si se usa fuera.
 *
 * @internal
 */
export function useDialogContextRequired(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error(
      "DialogContent / DialogTrigger deben usarse dentro de <Dialog>",
    );
  }
  return ctx;
}
