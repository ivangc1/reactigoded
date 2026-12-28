"use client";

import { useId, useMemo, type ReactNode } from "react";
import { useControllableState } from "@/hooks/useControllableState";
import { useShownParts } from "@/utils/useShownParts";
import { DialogContext, type DialogContextValue } from "./DialogContext";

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
  const [titleIds, headers] = useShownParts(openValue);
  const [bodyIds, bodies] = useShownParts(openValue);

  const ctx = useMemo<DialogContextValue>(
    () => ({
      open: openValue,
      setOpen,
      contentId,
      titleIds,
      headers,
      bodyIds,
      bodies,
    }),
    [openValue, setOpen, contentId, titleIds, headers, bodyIds, bodies],
  );

  return <DialogContext.Provider value={ctx}>{children}</DialogContext.Provider>;
}
