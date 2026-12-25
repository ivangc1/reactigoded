"use client";

import {
  useCallback,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useControllableState } from "@/hooks/useControllableState";
import {
  DialogContext,
  type DialogContextValue,
  type DialogPart,
  type SetDialogPart,
} from "./DialogContext";

export interface DialogProps {
  /** Si está abierto, cuando lo lleva tu app. Sin él, se lleva solo. */
  open?: boolean | undefined;
  /** Si empieza abierto, cuando se lleva solo. Por defecto `false`. */
  defaultOpen?: boolean | undefined;
  /**
   * Avisa al abrirse y al cerrarse. Si llevas `open`, cámbialo aquí; si no lo cambias,
   * el diálogo sigue abierto, también con Escape: así se pregunta antes de cerrar.
   */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** El `DialogTrigger`, si lo hay, y el `DialogContent`. */
  children: ReactNode;
}

/** Los ids de las cabeceras o los cuerpos que se ven, y cómo apuntar uno. */
function useParts(): [ids: string | undefined, set: SetDialogPart] {
  const [parts, setParts] = useState<ReadonlyMap<string, DialogPart>>(() => new Map());
  const set = useCallback<SetDialogPart>((id, part) => {
    setParts((old) => {
      const before = old.get(id);
      if (before?.ids === part?.ids && before?.hidden === part?.hidden) return old;
      const next = new Map(old);
      if (part) next.set(id, part);
      else next.delete(id);
      return next;
    });
  }, []);
  const all = [...parts.values()];
  const shown = all.filter((part) => !part.hidden);
  // Si no se ve ninguno, están para que se lean.
  const ids = (shown.length > 0 ? shown : all).map((part) => part.ids).join(" ");
  return [ids || undefined, set];
}

/**
 * Dialog — una ventana que tapa la página hasta que se cierra. No pinta nada: lleva si
 * está abierta y junta sus partes, el `DialogTrigger` que la abre y el `DialogContent`,
 * que es la ventana.
 *
 * Para confirmar algo que no se puede deshacer, `AlertDialog`.
 *
 * @example
 * <Dialog>
 *   <DialogTrigger asChild>
 *     <Button>Editar</Button>
 *   </DialogTrigger>
 *   <DialogContent>
 *     <DialogHeader>
 *       <h2>Editar el perfil</h2>
 *       <DialogClose />
 *     </DialogHeader>
 *     <DialogBody>…</DialogBody>
 *   </DialogContent>
 * </Dialog>
 *
 * @example
 * // Desde tu código, sin botón que lo abra:
 * const [open, setOpen] = useState(false);
 * <Dialog open={open} onOpenChange={setOpen}>
 *   <DialogContent>…</DialogContent>
 * </Dialog>
 */
export function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: DialogProps) {
  const { value: openValue, setValue: setOpen } = useControllableState<boolean>({
    component: "Dialog",
    prop: "open",
    value: open,
    defaultValue: defaultOpen ?? false,
    onChange: onOpenChange,
  });

  const contentId = useId();
  const [titleIds, setTitle] = useParts();
  const [bodyIds, setBody] = useParts();

  const ctx = useMemo<DialogContextValue>(
    () => ({
      open: openValue,
      setOpen,
      contentId,
      titleIds,
      setTitle,
      bodyIds,
      setBody,
    }),
    [openValue, setOpen, contentId, titleIds, setTitle, bodyIds, setBody],
  );

  return <DialogContext.Provider value={ctx}>{children}</DialogContext.Provider>;
}
