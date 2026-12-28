"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";
import { focusedFrom, type Focusable } from "@/utils/focusedFrom";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { holdsDialog, subscribeOpenDialogs } from "@/components/Dialog/openDialogs";
import { Toast, type ToastInternalProps } from "./Toast";
import { ToastContext, type ToastOptions, type UseToastReturn } from "./ToastContext";
import { createHost, placeHost } from "./toastHost";

export type ToastPosition =
  | "top-right"
  | "top-left"
  | "bottom-right"
  | "bottom-left"
  | "top-center"
  | "bottom-center";

export interface ToastProviderProps {
  /** En qué esquina o borde de la ventana salen. `"top-right"` por defecto. */
  position?: ToastPosition | undefined;
  /** Lo que duran los que no dicen `duration`, en ms. `5000` por defecto. */
  defaultDuration?: number | undefined;
  /**
   * Dónde se pintan. Por defecto, y con `null`, en `document.body` y, mientras haya un
   * `Dialog` abierto o algo a pantalla completa, dentro de él: por encima, y se pueden
   * pulsar. Solo hace falta en un shadow root, en un `<iframe>` o en un `<dialog>` que no
   * sea del DS.
   */
  container?: HTMLElement | RefObject<HTMLElement | null> | null | undefined;
  /**
   * Cuántos caben a la vez. Al pasarse se cierra el más antiguo, con su
   * `onDismiss`. Sin límite por defecto: si no caben en la ventana, la cola se
   * desplaza.
   */
  maxToasts?: number | undefined;
  /**
   * Para no repetir. Si lo que devuelve es igual que con uno que sigue en la cola,
   * el nuevo no sale y `toast()` devuelve el id del que ya estaba.
   *
   * ```tsx
   * <ToastProvider dedupeBy={(t) => `${t.variant}:${t.title}`}>…</ToastProvider>
   * ```
   */
  dedupeBy?: ((toast: ToastOptions) => string) | undefined;
  /** El nombre de la × de sus toasts, que se oye y no se ve. `"Cerrar"` por defecto. */
  closeLabel?: string | undefined;
  /** Tu app: `useToast` funciona en lo que haya dentro. */
  children?: ReactNode | undefined;
}

/** Un toast de la cola. */
interface ToastEntry extends ToastOptions {
  id: string;
}

/** El foco, mientras está dentro de los toasts. */
interface ToastFocus {
  /** El toast que lo tiene. */
  id: string;
  /** Su posición en la cola: si se quita, pasa a ser la del siguiente. */
  index: number;
  /** El foco se ve (`:focus-visible`): el usuario va con teclado. */
  keyboard: boolean;
  /** El elemento que lo tenía antes de entrar en los toasts. */
  from: Focusable | null;
}

interface ToastTimerProps {
  id: string;
  duration: number;
  paused: boolean;
  dismiss: (id: string) => void;
}

// Cierra su toast a los `duration` ms, sin contar el tiempo en pausa. Se queda
// con la duración que había al lanzarlo; `0` o menos no lo cierra nunca. Desde
// 2³¹ ms (24 días) tampoco: `setTimeout` no llega y saltaría al momento.
function ToastTimer({ id, duration, paused, dismiss }: ToastTimerProps) {
  const remainingRef = useRef(duration > 0 && duration < 2 ** 31 ? duration : Infinity);
  useEffect(() => {
    if (paused || remainingRef.current === Infinity) return;
    const start = performance.now();
    const timer = setTimeout(() => { dismiss(id); }, remainingRef.current);
    return () => {
      clearTimeout(timer);
      remainingRef.current -= performance.now() - start;
    };
  }, [id, paused, dismiss]);
  return null;
}

// El sitio de los toasts no avisa si cambia: React lo mira tras cada render.
const noSubscription = () => () => {};

// Si no caben todos, enseña el que entra. Salvo si el puntero o el foco están
// dentro: se está leyendo otro.
function showOnEnter(toast: HTMLDivElement | null) {
  const region = toast?.parentElement;
  if (region && !region.matches(":hover, :focus-within")) {
    region.scrollTop = region.scrollHeight;
  }
}

/**
 * ToastProvider — la cola de toasts. Ponlo en la raíz de tu app y lánzalos desde
 * cualquier componente con `useToast()`. Se cierran solos a los `duration` ms. Salen
 * por encima de un `Dialog` abierto y de lo que esté a pantalla completa.
 *
 * **Anuncio**: el contenedor es una región viva (`aria-live="polite"`) y está
 * en la página desde el principio, también sin toasts, porque un lector de
 * pantalla solo anuncia bien lo que entra en una región que ya conocía. Los
 * `danger` y `warning` llevan además `role="alert"`, que interrumpe; los demás,
 * ningún rol: en tus tests, búscalos por su texto.
 *
 * **Pausa** (WCAG 2.2.1): mientras el puntero está sobre un toast o el foco
 * está dentro, se paran las cuentas atrás de toda la cola; al salir, cada una
 * sigue con lo que le quedaba. También mientras esté abierto un `Dialog` que va
 * en un toast.
 *
 * **Foco al cerrar** (WCAG 2.4.3): si desaparece el toast que tenía el foco,
 * el foco no se pierde en `<body>`. Con teclado pasa al «Cerrar» del toast
 * vecino; si no lo hay, o si se cerró con el puntero, vuelve al elemento que
 * lo tenía antes de entrar en los toasts. Si al cerrar ya se lo ha llevado
 * otro (`onDismiss`, un diálogo que se abre…), se respeta.
 *
 * **Más de uno**: `useToast()` usa el `ToastProvider` más cercano. Si una parte
 * de la app necesita los suyos en otra posición, dale uno propio:
 *
 * ```tsx
 * <ToastProvider position="top-right">
 *   <Cabecera />
 *   <ToastProvider position="bottom-center">
 *     <Pago />
 *   </ToastProvider>
 * </ToastProvider>
 * ```
 *
 * @example
 * <ToastProvider position="top-right">
 *   <App />
 * </ToastProvider>
 */
export function ToastProvider({
  position = "top-right",
  defaultDuration = 5000,
  container,
  maxToasts,
  dedupeBy,
  closeLabel,
  children,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const idPrefix = useId();
  const seqRef = useRef(0);
  // La cola al día: el estado no cambia hasta el render, y en un mismo clic se
  // puede cerrar un toast y lanzar otro.
  const toastsRef = useRef<ToastEntry[]>([]);

  // `onDismiss` va siempre el último, con la cola ya actualizada: si lanza
  // otro toast, su `setToasts` no lo pisa el nuestro.
  const dismiss = useCallback((id: string) => {
    const found = toastsRef.current.find((t) => t.id === id);
    if (!found) return;
    const next = toastsRef.current.filter((t) => t.id !== id);
    toastsRef.current = next;
    setToasts(next);
    found.onDismiss?.();
  }, []);

  const dismissAll = useCallback(() => {
    const all = toastsRef.current;
    toastsRef.current = [];
    setToasts([]);
    all.forEach((t) => t.onDismiss?.());
  }, []);

  // Lo último que has pasado, para que `toast()` no cambie de identidad aunque
  // escribas `dedupeBy` en línea: repetiría los efectos que dependen de ella.
  const latest = useRef({ maxToasts, dedupeBy });
  useIsoLayoutEffect(() => {
    latest.current = { maxToasts, dedupeBy };
  });

  const toast = useCallback(
    (options: ToastOptions) => {
      const { maxToasts, dedupeBy } = latest.current;
      if (dedupeBy) {
        const newKey = dedupeBy(options);
        const existing = toastsRef.current.find(
          (t) => dedupeBy(t) === newKey,
        );
        if (existing) return existing.id;
      }

      seqRef.current += 1;
      const id = `${idPrefix}-${String(seqRef.current)}`;
      // El `id` detrás: `options` puede ser un objeto de la app con el suyo.
      const next: ToastEntry[] = [...toastsRef.current, { ...options, id }];
      const dropped = next.splice(0, next.length - (maxToasts ?? Infinity));
      toastsRef.current = next;
      setToasts(next);
      dropped.forEach((t) => t.onDismiss?.());
      return id;
    },
    [idPrefix],
  );

  const regionRef = useRef<HTMLDivElement>(null);

  // Pausa: el toast bajo el puntero y el que tiene el foco. Cuentan solo si
  // siguen en la cola: el navegador no avisa (`pointerleave`, `blur`) cuando
  // se quita el nodo.
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  // Y el que lleva un `Dialog` abierto, que se quitaría con él. Lo de arriba no
  // basta: si un botón suyo se deshabilita al pulsarlo, el foco se pierde.
  const withDialog = useSyncExternalStore(
    subscribeOpenDialogs,
    () => holdsDialog(regionRef.current),
    () => false,
  );
  const paused =
    withDialog || toasts.some((t) => t.id === hoveredId || t.id === focusedId);

  const focusRef = useRef<ToastFocus | null>(null);

  // Recoloca el foco si se fue con su toast.
  useIsoLayoutEffect(() => {
    const focus = focusRef.current;
    const region = regionRef.current;
    if (!focus || !region) return;
    const index = toasts.findIndex((t) => t.id === focus.id);
    if (index >= 0) {
      focusRef.current = { ...focus, index };
      return;
    }
    // Si lo tiene alguien, ya se lo ha llevado otro.
    if (!focusedFrom(region)) {
      // Con el puntero, directo a donde estaba: dejarlo en el vecino pararía
      // la cola hasta el siguiente clic y desviaría lo que se teclee.
      // Solo los toasts: de la región cuelga también la ayuda que uno tenga a la vista.
      const left = region.querySelectorAll(":scope > .ig-toast");
      const neighbour = focus.keyboard ? (left[focus.index] ?? left[left.length - 1]) : null;
      const target: Focusable | null =
        neighbour?.querySelector<HTMLElement>(":scope > .ig-close") ?? focus.from;
      target?.focus({ preventScroll: !focus.keyboard });
    }
    if (!region.contains(focusedFrom(region))) focusRef.current = null;
  }, [toasts]);

  // En el servidor y al hidratar no hay portal: se pinta aquí mismo. Una ref se
  // mira otra vez con todo ya montado, que es cuando tiene su nodo.
  const [host] = useState(createHost);
  const portalTarget = useSyncExternalStore(
    noSubscription,
    () => (container && "current" in container ? container.current : container) ?? host,
    () => null,
  );
  useIsoLayoutEffect(() => {
    if (!host || portalTarget !== host) return;
    const place = () => {
      if (!placeHost(host)) setHoveredId(null);
    };
    place();
    const unsubscribe = subscribeOpenDialogs(place);
    document.addEventListener("fullscreenchange", place);
    return () => {
      unsubscribe();
      document.removeEventListener("fullscreenchange", place);
      host.remove();
    };
  }, [host, portalTarget]);

  const value = useMemo<UseToastReturn>(
    () => ({ toast, dismiss, dismissAll }),
    [toast, dismiss, dismissAll],
  );

  const containerNode = (
    <div
      ref={regionRef}
      className={cn("ig-toast-container", `ig-toast-container-${position}`)}
      aria-live="polite"
      onBlur={(e) => {
        // No sale si va a otro control de los toasts, ni si es la ventana la
        // que pierde el foco (ahí el elemento activo no cambia).
        const region = e.currentTarget;
        if (
          region.contains(e.relatedTarget) ||
          region.contains(focusedFrom(region))
        ) {
          return;
        }
        focusRef.current = null;
        setFocusedId(null);
      }}
    >
      {toasts.map((t, index) => (
        <Fragment key={t.id}>
          <Toast
            ref={showOnEnter}
            {...({ inLiveRegion: true } satisfies ToastInternalProps)}
            variant={t.variant}
            className={t.className}
            title={t.title}
            icon={t.icon}
            dismissible={t.dismissible}
            closeLabel={closeLabel}
            onDismiss={() => { dismiss(t.id); }}
            onPointerEnter={() => { setHoveredId(t.id); }}
            onPointerLeave={() => { setHoveredId(null); }}
            onFocus={(e) => {
              focusRef.current = {
                id: t.id,
                index,
                keyboard: e.target.matches(":focus-visible"),
                // Al pasar de un toast a otro, sigue siendo el de fuera.
                from: focusRef.current
                  ? focusRef.current.from
                  : (e.relatedTarget as Focusable | null),
              };
              setFocusedId(t.id);
            }}
          >
            {t.message}
          </Toast>
          <ToastTimer
            id={t.id}
            duration={t.duration ?? defaultDuration}
            paused={paused}
            dismiss={dismiss}
          />
        </Fragment>
      ))}
    </div>
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {portalTarget ? createPortal(containerNode, portalTarget) : containerNode}
    </ToastContext.Provider>
  );
}
