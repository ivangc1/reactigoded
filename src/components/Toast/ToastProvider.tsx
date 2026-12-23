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
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { Toast, type ToastInternalProps } from "./Toast";
import {
  ToastContext,
  type ToastContextValue,
  type ToastEntry,
  type ToastOptions,
} from "./ToastContext";

export type ToastPosition =
  | "top-right"
  | "top-left"
  | "bottom-right"
  | "bottom-left"
  | "top-center"
  | "bottom-center";

export interface ToastProviderProps {
  /** Posición del contenedor. Por defecto `"top-right"`. */
  position?: ToastPosition | undefined;
  /**
   * Duración por defecto en ms. Toasts individuales pueden sobrescribirla.
   * Por defecto `5000`. La cuenta atrás se pausa mientras el puntero está
   * sobre un toast o el foco está dentro.
   */
  defaultDuration?: number | undefined;
  /**
   * Target HTMLElement para `createPortal`. Default `document.body`.
   * Pasa `null` para renderizar inline (útil en SSR o en tests sin
   * portal).
   *
   * **Caso típico — Toast dentro de Dialog**: `<Dialog>` usa
   * `<dialog>.showModal()` que crea un top-layer del browser. Si el
   * portal del ToastProvider queda en `document.body`, los toasts
   * aparecen *detrás* del backdrop del dialog (invisibles al usuario).
   * Pasar el ref del dialog como container ancla el portal al top-layer
   * y los toasts se renderizan visibles sobre el backdrop. Patrón
   * canónico idéntico al de `Tooltip` y `MenuContent` (gate review H-04,
   * decision C-02).
   *
   * Tipo más restrictivo que `Tooltip`/`MenuContent` (`HTMLElement` solo,
   * no `RefObject`): `createPortal` de react-dom necesita el HTMLElement
   * resuelto; Floating UI (Tooltip/Menu) resuelve refs internamente. Por eso
   * el ejemplo guarda el nodo en un estado con un ref de callback: al montarse
   * el dialog, ese estado provoca el render que ya lo pasa.
   *
   * El `ref` va en `DialogContent`, que es el `<dialog>`. `Dialog` es solo el
   * provider: no crea DOM ni acepta `ref`.
   *
   * @example
   * ```tsx
   * function ConfirmDialog({ open, onOpenChange }: ConfirmDialogProps) {
   *   const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
   *   return (
   *     <Dialog open={open} onOpenChange={onOpenChange}>
   *       <DialogContent ref={setDialog}>
   *         <DialogBody>
   *           <ToastProvider container={dialog}>
   *             <ConfirmFlow />
   *           </ToastProvider>
   *         </DialogBody>
   *       </DialogContent>
   *     </Dialog>
   *   );
   * }
   * ```
   *
   * Ver `docs/decisions/C-02-modal-tooltip-portal.md` para el rationale
   * completo del patrón manual (vs context-based) y los triggers de
   * re-evaluación post-rc.1.
   */
  container?: HTMLElement | null | undefined;
  /**
   * Número máximo de toasts visibles a la vez. Cuando se excede, el más
   * antiguo se desmonta automáticamente (FIFO eviction) y se dispara su
   * `onDismiss`. Por defecto sin límite (M-11 gate review). Útil para
   * evitar spam visual en bucles de errores de red, validación masiva,
   * etc.
   */
  maxToasts?: number | undefined;
  /**
   * Función opcional que extrae una clave de identidad del toast. Si la
   * clave de un toast nuevo coincide con una en cola, el nuevo se ignora
   * y `toast()` devuelve el id del existente (M-11 gate review).
   *
   * Por defecto sin dedupe (cada llamada crea un toast nuevo). Patrón
   * típico:
   *
   * ```tsx
   * <ToastProvider dedupeBy={(t) => `${t.variant}:${t.title}`}>
   * ```
   *
   * Aplica solo en el momento de la inserción — toasts ya en cola no se
   * fusionan retroactivamente si `dedupeBy` cambia.
   */
  dedupeBy?: ((toast: ToastOptions) => string) | undefined;
  /** Texto a11y para el botón de cerrar de sus toasts. Por defecto `"Cerrar"`. */
  closeLabel?: string | undefined;
  children?: ReactNode | undefined;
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
  from: HTMLElement | null;
}

interface ToastTimerProps {
  id: string;
  duration: number;
  paused: boolean;
  dismiss: (id: string) => void;
}

// Cierra su toast a los `duration` ms, sin contar el tiempo en pausa. Se queda
// con la duración que había al lanzarlo; `0` o menos no lo cierra nunca.
function ToastTimer({ id, duration, paused, dismiss }: ToastTimerProps) {
  const remainingRef = useRef(duration > 0 ? duration : Infinity);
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

// Si no caben todos, enseña el que entra. Salvo si el puntero o el foco están
// dentro: se está leyendo otro.
function showOnEnter(toast: HTMLDivElement | null) {
  const region = toast?.parentElement;
  if (region && !region.matches(":hover, :focus-within")) {
    region.scrollTop = region.scrollHeight;
  }
}

/**
 * ToastProvider — pone `useToast()` a disposición y renderiza la cola de
 * toasts en un portal fixed con la posición elegida. Cada toast se
 * auto-dismisea a los `duration` ms (o `defaultDuration` del provider).
 *
 * **Anuncio**: el contenedor es una región viva (`aria-live="polite"`) y está
 * en la página desde el principio, también sin toasts, porque un lector de
 * pantalla solo anuncia bien lo que entra en una región que ya conocía. Los
 * `danger` y `warning` llevan además `role="alert"`, que interrumpe; los demás,
 * ningún rol: en tus tests, búscalos por su texto.
 *
 * **Pausa** (WCAG 2.2.1): mientras el puntero está sobre un toast o el foco
 * está dentro, se paran las cuentas atrás de toda la cola; al salir, cada una
 * sigue con lo que le quedaba.
 *
 * **Foco al cerrar** (WCAG 2.4.3): si desaparece el toast que tenía el foco,
 * el foco no se pierde en `<body>`. Con teclado pasa al «Cerrar» del toast
 * vecino; si no lo hay, o si se cerró con el puntero, vuelve al elemento que
 * lo tenía antes de entrar en los toasts. Si al cerrar ya se lo ha llevado
 * otro (`onDismiss`, un diálogo que se abre…), se respeta.
 *
 * **Patrón canónico (single-instance global)**: un solo provider en la
 * raíz de la app, una sola posición, una sola cola. Patrón recomendado
 * para el 95% de los casos:
 *
 * ```tsx
 * <ToastProvider position="top-right">
 *   <Routes />
 * </ToastProvider>
 * ```
 *
 * **Multi-instance (workaround C-06 gate review)**: si necesitas emitir
 * a posiciones distintas según el sub-árbol (ej: errores críticos en
 * `bottom-center`, notificaciones en `top-right`), anida providers con
 * scopes geográficos. `useToast()` siempre se conecta al ancestro
 * `ToastProvider` más cercano vía Context — el provider más interno
 * sobreescribe al externo dentro de su sub-árbol.
 *
 * ```tsx
 * <ToastProvider position="top-right">             // Notifications scope
 *   <Routes>
 *     <Route path="/critical-flow" element={
 *       <ToastProvider position="bottom-center">   // Errors scope
 *         <CriticalFlow />
 *       </ToastProvider>
 *     } />
 *   </Routes>
 * </ToastProvider>
 * ```
 *
 * Limitación conocida: dentro de un sub-árbol gana un solo provider.
 * Para mezclar tipos (errores + notificaciones) en el mismo sub-árbol
 * hay que refactorizar el layout. API con `scope` nombrado evaluada
 * para 1.1.0+ si emerge demanda real. Ver
 * `docs/decisions/C-06-toast-multi-instance.md`.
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
  // M-11: snapshot del state para dedupe lookup síncrono. Se ACTUALIZA
  // DENTRO DE CADA SETTER (toast / dismiss / dismissAll), NO en
  // useEffect — eso eliminaría la stale window que codex P1 detectó:
  // tras `dismiss(id); toast(sameKey)` en el mismo tick, el ref está
  // fresco porque dismiss lo actualizó síncronamente.
  const toastsRef = useRef<ToastEntry[]>([]);

  // M-11: side effects (ref update, onDismiss dispatch)
  // ocurren FUERA del setter para que (a) sean síncronos respecto al
  // próximo `toast()` lookup en el mismo handler — codex P1: tras
  // `dismiss(id); toast(sameKey)`, toastsRef ya refleja el dismiss; y
  // (b) en strict mode dev (que double-invoca setters) los efectos no
  // se duplican. `setToasts(value)` directo (no callback) recibe el
  // next computado fuera; React coalesce el batch correctamente.
  //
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

  const toast = useCallback(
    (options: ToastOptions) => {
      // M-11 dedupe: lookup síncrono contra toastsRef (actualizado
      // sync en cada setter). Codex P1 sobre PR #38 detectó la stale
      // window cuando toastsRef se sincronizaba en useEffect — tras
      // `dismiss(id); toast(sameKey)` en mismo tick, la ref aún tenía
      // la entry removida. Fix: dismiss/dismissAll/toast actualizan
      // toastsRef.current dentro de su setter functional, garantizando
      // que el siguiente lookup ve el state real.
      if (dedupeBy) {
        const newKey = dedupeBy(options);
        const existing = toastsRef.current.find(
          (t) => dedupeBy(t) === newKey,
        );
        if (existing) return existing.id;
      }

      seqRef.current += 1;
      const id = `${idPrefix}-${String(seqRef.current)}`;
      const entry: ToastEntry = { id, ...options };

      // Compute next FUERA del setter (mismo razonamiento que dismiss):
      // sync update de toastsRef + side effects sin doble-invoke.
      const next = [...toastsRef.current, entry];
      const dropped = next.splice(0, next.length - (maxToasts ?? Infinity));
      toastsRef.current = next;
      setToasts(next);
      dropped.forEach((t) => t.onDismiss?.());
      return id;
    },
    [idPrefix, maxToasts, dedupeBy],
  );

  // Pausa: el toast bajo el puntero y el que tiene el foco. Cuentan solo si
  // siguen en la cola: el navegador no avisa (`pointerleave`, `blur`) cuando
  // se quita el nodo.
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const paused = toasts.some((t) => t.id === hoveredId || t.id === focusedId);

  const regionRef = useRef<HTMLDivElement>(null);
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
    // Si no está en `<body>`, ya se lo ha llevado otro.
    if (document.activeElement === document.body) {
      // Con el puntero, directo a donde estaba: dejarlo en el vecino pararía
      // la cola hasta el siguiente clic y desviaría lo que se teclee.
      const neighbour = focus.keyboard
        ? (region.children[focus.index] ?? region.lastElementChild)
        : null;
      const target =
        neighbour?.querySelector<HTMLElement>(".ig-toast-close") ?? focus.from;
      target?.focus({ preventScroll: !focus.keyboard });
    }
    if (!region.contains(document.activeElement)) focusRef.current = null;
  }, [toasts]);

  // SSR-safe: durante render server `document` no existe; durante el primer
  // render cliente document.body sí existe pero usar el portal ya rompería
  // hydration mismatch (server pintó inline → cliente pinta vía portal).
  // Solución idiomática React 19: `useSyncExternalStore` con server snapshot
  // `false` y client snapshot `true`. El primer render cliente coincide con
  // server (mounted=false → inline); React detecta el cambio sin necesidad
  // de setState dentro de useEffect (que la regla `set-state-in-effect`
  // prohíbe).
  const mounted = useSyncExternalStore(
    () => () => {
      /* no resubscriptions: 'mounted' is a one-shot transition */
    },
    () => true,
    () => false,
  );

  const value = useMemo<ToastContextValue>(
    () => ({ toast, dismiss, dismissAll }),
    [toast, dismiss, dismissAll],
  );

  // Resuelve container del portal:
  // - container === null → render inline siempre.
  // - container HTMLElement → ese.
  // - container undefined + cliente montado → document.body.
  // - todo lo demás (server o pre-mount) → null = render inline.
  const portalTarget =
    container === null
      ? null
      : container !== undefined
        ? container
        : mounted
          ? document.body
          : null;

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
          region.contains(document.activeElement)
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
            {...(t.variant !== undefined ? { variant: t.variant } : {})}
            {...(t.title !== undefined ? { title: t.title } : {})}
            {...(t.message !== undefined ? { message: t.message } : {})}
            {...(t.icon !== undefined ? { icon: t.icon } : {})}
            dismissible={t.dismissible ?? true}
            closeLabel={closeLabel}
            onClose={() => { dismiss(t.id); }}
            onPointerEnter={() => { setHoveredId(t.id); }}
            onPointerLeave={() => { setHoveredId(null); }}
            onFocus={(e) => {
              const from = e.relatedTarget;
              focusRef.current = {
                id: t.id,
                index,
                keyboard: e.target.matches(":focus-visible"),
                // Al pasar de un toast a otro, sigue siendo el de fuera.
                from: focusRef.current
                  ? focusRef.current.from
                  : from instanceof HTMLElement
                    ? from
                    : null,
              };
              setFocusedId(t.id);
            }}
          />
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
