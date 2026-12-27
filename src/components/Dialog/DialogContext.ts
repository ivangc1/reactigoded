"use client";

import { createContext, useContext, type RefObject } from "react";
import { isHidden, watchShown } from "@/utils/isHidden";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";

/** Una cabecera, que da nombre al diálogo, o un cuerpo, que le da el mensaje. */
export interface DialogPart {
  /** Los ids de lo que se lee de ella, separados por espacios. */
  ids: string;
  /** Si no se ve, aunque el diálogo esté abierto. */
  hidden: boolean;
}

/** Apunta la parte que lleva este id; con `null`, la borra. */
export type SetDialogPart = (id: string, part: DialogPart | null) => void;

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
  /** Los ids del título, para el `aria-labelledby`. */
  titleIds: string | undefined;
  /** Lo usa `DialogHeader`. */
  setTitle: SetDialogPart;
  /** Los ids del mensaje, para el `aria-describedby` de un `AlertDialogContent`. */
  bodyIds: string | undefined;
  /** Lo usa `DialogBody`. */
  setBody: SetDialogPart;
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

/**
 * Apunta en el `Dialog` una parte que le da nombre o mensaje. De layout, para que ya los tenga
 * cuando se abre. Y cada vez que se pinta o que puede verse otra cosa: depende de si está oculta
 * y de lo que pinten los componentes de dentro.
 *
 * @internal
 */
export function useDialogPart(
  set: SetDialogPart | undefined,
  ref: RefObject<Element | null>,
  id: string | undefined,
  readIds?: (el: Element, root: Element) => string,
): void {
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!set || !el || id === undefined) return;
    let last: DialogPart | undefined;
    const sync = () => {
      const dialog = el.closest("dialog") ?? el.ownerDocument.documentElement;
      const hidden = isHidden(el, dialog);
      // De la que no se ve nada se lee lo que diría si se viera.
      const ids = readIds?.(el, hidden ? el : dialog) ?? id;
      if (last?.ids === ids && last.hidden === hidden) return;
      last = { ids, hidden };
      set(id, last);
    };
    sync();
    return watchShown(el, sync, readIds && el.querySelectorAll("[id]"));
  });
  useIsoLayoutEffect(
    () => () => {
      if (id !== undefined) set?.(id, null);
    },
    [set, id],
  );
}
