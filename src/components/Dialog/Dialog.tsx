"use client";

import {
  useCallback,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  SUPPRESS_NO_HANDLER_WARN,
  useControllableState,
} from "@/hooks/useControllableState";
import { DialogContext, type DialogContextValue } from "./DialogContext";

export interface DialogProps {
  /**
   * Estado abierto/cerrado en **modo controlled**. Tu app gestiona el
   * estado y debe actualizarlo en respuesta a `onOpenChange`.
   *
   * **D6 (beta.24)**: `open` ahora es opcional. Patrón controlled/
   * uncontrolled DS-wide:
   *
   *   - Pasas `open` → controlled.
   *   - Omites `open` (y opcionalmente pasas `defaultOpen`) → uncontrolled.
   *     El Dialog gestiona su estado interno; `DialogTrigger` y `DialogClose`
   *     llaman al setter del provider sin necesidad de useState externo.
   */
  open?: boolean | undefined;
  /**
   * Valor inicial en **modo uncontrolled** (cuando `open` es undefined).
   * Por defecto `false` (cerrado). Ignorado en modo controlled.
   */
  defaultOpen?: boolean | undefined;
  /**
   * Callback cuando el estado cambia. Dispara en ambos modos:
   * - Controlled: único mecanismo para que el consumer actualice `open`. Si no
   *   lo cambia, el diálogo sigue abierto, también con Escape: así se pregunta
   *   antes de cerrar.
   * - Uncontrolled: actúa como observer.
   */
  onOpenChange?: ((open: boolean) => void) | undefined;
  children: ReactNode;
}

/**
 * Dialog — Provider para el patrón compound canónico (D6 beta.24).
 *
 * Renderiza solo un contexto; no produce DOM por sí mismo. El modal real
 * vive en `<DialogContent>` (el `<dialog>` HTML nativo) y opcionalmente
 * un `<DialogTrigger>` para abrir desde la UI.
 *
 * Pre-D6 `Dialog` era el `<dialog>` mismo. Migración mecánica: envolver
 * los children actuales en `<DialogContent>`:
 *
 * ```diff
 * - <Dialog open={x} onOpenChange={fn}>
 * -   <DialogHeader />
 * -   <DialogBody>...</DialogBody>
 * - </Dialog>
 * + <Dialog open={x} onOpenChange={fn}>
 * +   <DialogContent>
 * +     <DialogHeader />
 * +     <DialogBody>...</DialogBody>
 * +   </DialogContent>
 * + </Dialog>
 * ```
 *
 * @example
 * // Uncontrolled (nuevo en D6):
 * <Dialog defaultOpen={false}>
 *   <DialogTrigger>Abrir</DialogTrigger>
 *   <DialogContent>
 *     <DialogHeader>Confirmar <DialogClose /></DialogHeader>
 *     <DialogBody>¿Seguro?</DialogBody>
 *     <DialogFooter><Button>Aceptar</Button></DialogFooter>
 *   </DialogContent>
 * </Dialog>
 *
 * @example
 * // Controlled:
 * const [open, setOpen] = useState(false);
 * <Dialog open={open} onOpenChange={setOpen}>
 *   <DialogContent>
 *     <DialogHeader>Confirmar <DialogClose /></DialogHeader>
 *     ...
 *   </DialogContent>
 * </Dialog>
 */
export function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: DialogProps) {
  const { value: openValue, setValue: setOpen } = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen ?? false,
    onChange: onOpenChange,
    // `open` sin `onOpenChange` es un diálogo de solo mirar (una demo): vale
    // y no se avisa. Mismo criterio que Stepper (D5).
    [SUPPRESS_NO_HANDLER_WARN]: true,
  });

  const contentId = useId();
  const [headerId, setHeaderId] = useState<string | null>(null);
  const setHeaderIdStable = useCallback((id: string | null) => {
    setHeaderId(id);
  }, []);
  const [titleIds, setTitleIds] = useState<string | null>(null);
  const setTitleIdsStable = useCallback((ids: string | null) => {
    setTitleIds(ids);
  }, []);
  const [bodyIds, setBodyIds] = useState<readonly string[]>([]);
  const addBody = useCallback((id: string) => {
    setBodyIds((ids) => [...ids, id]);
    return () => {
      setBodyIds((ids) => ids.filter((other) => other !== id));
    };
  }, []);

  const ctx = useMemo<DialogContextValue>(
    () => ({
      open: openValue,
      setOpen,
      contentId,
      headerId,
      setHeaderId: setHeaderIdStable,
      titleIds,
      setTitleIds: setTitleIdsStable,
      bodyIds,
      addBody,
    }),
    [
      openValue,
      setOpen,
      contentId,
      headerId,
      setHeaderIdStable,
      titleIds,
      setTitleIdsStable,
      bodyIds,
      addBody,
    ],
  );

  return <DialogContext.Provider value={ctx}>{children}</DialogContext.Provider>;
}
