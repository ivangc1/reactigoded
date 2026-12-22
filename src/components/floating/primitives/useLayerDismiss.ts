"use client";

import { useEffect } from "react";
import { useDismiss, type ElementProps, type UseDismissProps } from "@floating-ui/react";

type DismissContext = Parameters<typeof useDismiss>[0];

/** Payload del evento `openchange` que emite el contexto de Floating UI. */
function esCierrePorEscape(data: unknown): data is { event: Event } {
  if (typeof data !== "object" || data === null) return false;
  const { open, reason, event } = data as Record<string, unknown>;
  return open === false && reason === "escape-key" && event instanceof Event;
}

/**
 * useLayerDismiss — `useDismiss` de Floating UI para una capa flotante del DS
 * (`Menu`, `Tooltip` y los futuros `Popover`/`Combobox`): cierra con Escape y
 * con click fuera igual que `useDismiss`, y además **consume el Escape que
 * cierra la capa**.
 *
 * Floating UI cierra la capa en el `keydown` de Escape, pero no llama a
 * `preventDefault()`. Si la capa vive dentro de un `<dialog>` modal (`Dialog`,
 * `AlertDialog`), el navegador ejecuta después la acción por defecto de esa
 * misma tecla, que es la petición de cierre del diálogo: un solo Escape
 * cerraba el menú (o el tooltip) **y** el diálogo. Cancelar ese `keydown`
 * cancela también la petición de cierre, así que cada Escape cierra solo la
 * capa de arriba y el siguiente llega al diálogo (patrón WAI-ARIA APG: Escape
 * cierra el menú y devuelve el foco a su botón; en un tooltip, lo oculta y el
 * foco no se mueve).
 *
 * Se apoya en el canal `openchange` del contexto, que recibe el evento nativo
 * y el motivo de todo cambio de apertura: consume exactamente los Escapes que
 * Floating UI usa para cerrar, también los que llegan por el `onKeyDown` del
 * trigger y los de un cierre en cascada de `<FloatingTreeRoot>`. Un Escape
 * que no cierra nada (capa cerrada, composición IME en curso) no se toca.
 *
 * Toda capa flotante del DS cierra con este hook, nunca con `useDismiss`
 * directo; `useLayerDismiss.test.tsx` lo comprueba sobre `src/components`.
 *
 * @example interno de un componente flotante del DS
 * ```tsx
 * const dismiss = useLayerDismiss(context, { bubbles: { escapeKey: true } });
 * const { getReferenceProps, getFloatingProps } = useInteractions([dismiss]);
 * ```
 *
 * @internal
 */
export function useLayerDismiss(
  context: DismissContext,
  props?: UseDismissProps,
): ElementProps {
  const { events } = context;
  useEffect(() => {
    const consumirEscape = (data: unknown) => {
      if (esCierrePorEscape(data) && data.event.cancelable) {
        data.event.preventDefault();
      }
    };
    events.on("openchange", consumirEscape);
    return () => {
      events.off("openchange", consumirEscape);
    };
  }, [events]);
  return useDismiss(context, props);
}
