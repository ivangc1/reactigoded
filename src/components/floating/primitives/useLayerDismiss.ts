"use client";

import { useEffect } from "react";
import { useDismiss, type ElementProps, type UseDismissProps } from "@floating-ui/react";
import { usedPresses } from "@/utils/usedPresses";

type DismissContext = Parameters<typeof useDismiss>[0];

/** Lo que manda Floating UI en `openchange`, si es un cierre por ese motivo. */
function esCierrePor(
  motivo: "escape-key" | "outside-press",
  data: unknown,
): data is { event: Event } {
  if (typeof data !== "object" || data === null) return false;
  const { open, reason, event } = data as Record<string, unknown>;
  return open === false && reason === motivo && event instanceof Event;
}

/**
 * useLayerDismiss — `useDismiss` de Floating UI para `Menu` y `Tooltip`: cierra con
 * Escape y al pulsar fuera, y además **esa tecla o esa pulsación no sirve para nada
 * más**.
 *
 * Dentro de un `Dialog` hace falta: el Escape que cierra el menú es también el que
 * le pide al navegador que cierre el diálogo, y el clic fuera del menú cae en el
 * fondo del diálogo. Con uno se cerraban los dos. Al Escape se le hace
 * `preventDefault()`, que cancela lo del navegador; la pulsación se apunta en
 * `usedPresses`, que mira `DialogContent`.
 *
 * Sale de `openchange`, que trae el evento nativo y el motivo de cada cambio: se
 * gastan justo los que cierran algo. Un Escape que no cierra nada (cerrado, o a
 * media composición de un carácter) no se toca.
 *
 * Todo lo que flota se cierra con esto y nunca con `useDismiss` directo;
 * `useLayerDismiss.test.tsx` lo comprueba sobre `src/components`.
 *
 * @example
 * const dismiss = useLayerDismiss(context);
 * const { getReferenceProps, getFloatingProps } = useInteractions([dismiss]);
 *
 * @internal
 */
export function useLayerDismiss(
  context: DismissContext,
  props?: UseDismissProps,
): ElementProps {
  const { events } = context;
  useEffect(() => {
    const gastar = (data: unknown) => {
      if (esCierrePor("escape-key", data) && data.event.cancelable) {
        data.event.preventDefault();
      }
      if (esCierrePor("outside-press", data)) usedPresses.add(data.event);
    };
    events.on("openchange", gastar);
    return () => {
      events.off("openchange", gastar);
    };
  }, [events]);
  return useDismiss(context, props);
}
