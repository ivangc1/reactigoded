"use client";

import { createContext, useContext } from "react";

/**
 * Lo que `Dialog` reparte a sus partes. No se exporta: su forma puede cambiar.
 *
 * @internal
 */
export interface DialogContextValue {
  open: boolean;
  /** Cambia `open` y avisa en `onOpenChange`. */
  setOpen: (open: boolean) => void;
  /** El id del `<dialog>`, para el `aria-controls` del `DialogTrigger`. */
  contentId: string;
  /** Los ids del título, para el `aria-labelledby`. `null` si no hay `DialogHeader`. */
  titleIds: string | null;
  /** Lo apunta `DialogHeader`. */
  setTitleIds: (ids: string | null) => void;
  /** Los ids de los `DialogBody`: el mensaje de un `AlertDialogContent`. */
  bodyIds: readonly string[];
  /** Apunta un `DialogBody` y devuelve cómo borrarlo. */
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
 * El `Dialog` de alrededor, para las partes que también valen fuera de uno.
 *
 * @internal
 */
export function useDialogContextOptional(): DialogContextValue | null {
  return useContext(DialogContext);
}

/**
 * El `Dialog` de alrededor. Lanza un error si no lo hay.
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
