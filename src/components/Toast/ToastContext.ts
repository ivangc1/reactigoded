"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ToastVariant } from "./Toast";

export interface ToastOptions {
  /** El título. */
  title?: ReactNode | undefined;
  /** El mensaje, debajo del título. */
  message?: ReactNode | undefined;
  /** Color. `neutral` por defecto: ninguno. */
  variant?: ToastVariant | undefined;
  /**
   * Cuánto dura, en ms. Con `0` o `Infinity`, hasta que se cierre. Por defecto, el
   * `defaultDuration` de `ToastProvider`. No corre mientras el puntero está sobre
   * un toast o el foco está dentro.
   *
   * Si el toast lleva un botón, pon `0`: con teclado o lector de pantalla se tarda
   * en llegar a él.
   */
  duration?: number | undefined;
  /** El icono. Cada color trae el suyo: `false` lo quita y un nodo lo cambia. */
  icon?: ReactNode | undefined;
  /** Pinta la ×. `true` por defecto. */
  dismissible?: boolean | undefined;
  /**
   * Se ha cerrado: con la ×, por tiempo, por `maxToasts` o con `dismiss()`. Ya está
   * fuera de la cola, así que desde aquí puedes lanzar otro.
   */
  onDismiss?: (() => void) | undefined;
}

export interface ToastEntry extends ToastOptions {
  id: string;
}

export interface ToastContextValue {
  /** Crea un toast y devuelve su id. */
  toast: (options: ToastOptions) => string;
  /** Cierra un toast por id. */
  dismiss: (id: string) => void;
  /** Cierra todos los toasts. */
  dismissAll: () => void;
}

/**
 * D11 (beta.24 gate review): alias canónico del return de
 * `useToast()`. Convención DS-wide `Use{Name}Return` (cf.
 * `UseThemeReturn`, `UseControllableStateReturn`). El interfaz
 * underlying `ToastContextValue` queda exportado para consumers que
 * necesitan tipar el shape del Provider en mocks o adapters, pero
 * el nombre que el consumer tipea al destructurar `useToast()` es
 * `UseToastReturn`.
 *
 * @public
 */
export type UseToastReturn = ToastContextValue;

export const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Hook para disparar toasts desde cualquier componente envuelto en un
 * `<ToastProvider>`. Lanza error si se llama fuera del Provider — no
 * intentes hacer try/catch del hook, monta el Provider en la raíz de tu
 * app (igual que `<QueryClientProvider>` o similares).
 *
 * @example
 * // En la raíz de tu app:
 * <ToastProvider position="top-right" defaultDuration={5000}>
 *   <App />
 * </ToastProvider>
 *
 * // En un componente hijo:
 * function SaveButton() {
 *   const { toast } = useToast();
 *   return (
 *     <Button
 *       onClick={async () => {
 *         try {
 *           await save();
 *           toast({ variant: "success", title: "Guardado" });
 *         } catch (err) {
 *           toast({ variant: "danger", title: "Error", message: String(err) });
 *         }
 *       }}
 *     >
 *       Guardar
 *     </Button>
 *   );
 * }
 *
 * @example
 * // Dismiss programático (devuelve un id):
 * function NotificationOnFlight() {
 *   const { toast, dismiss } = useToast();
 *   useEffect(() => {
 *     const id = toast({ variant: "info", title: "Subiendo…", duration: 0 });
 *     uploadFile().finally(() => { dismiss(id); });
 *   }, [toast, dismiss]);
 *   return null;
 * }
 *
 * @returns `{ toast, dismiss, dismissAll }` — todas estables (memoizadas).
 * @throws Error si se llama fuera de `<ToastProvider>`.
 *
 * @public
 */
export function useToast(): UseToastReturn {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast() debe usarse dentro de <ToastProvider>");
  }
  return ctx;
}
