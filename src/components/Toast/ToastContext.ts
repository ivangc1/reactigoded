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
  /** Una clase para este: la de un color tuyo, por ejemplo. */
  className?: string | undefined;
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

export interface UseToastReturn {
  /** Lanza un toast y devuelve su id. */
  toast: (options: ToastOptions) => string;
  /** Cierra el toast de ese id. */
  dismiss: (id: string) => void;
  /** Los cierra todos. */
  dismissAll: () => void;
}

export const ToastContext = createContext<UseToastReturn | null>(null);

/**
 * useToast — lanza toasts, y los cierra, desde cualquier componente que esté dentro
 * de un `ToastProvider`. Fuera, da un error.
 *
 * Las funciones que da no cambian: puedes ponerlas en las dependencias de un efecto.
 *
 * @public
 *
 * @example
 * function Subir({ fichero }: { fichero: File }) {
 *   const { toast, dismiss } = useToast();
 *   return (
 *     <Button
 *       onClick={async () => {
 *         const id = toast({ title: "Subiendo…", duration: 0 });
 *         try {
 *           await subir(fichero);
 *           toast({ variant: "success", title: "Subido" });
 *         } catch (error) {
 *           toast({ variant: "danger", title: "No se ha subido", message: String(error) });
 *         } finally {
 *           dismiss(id);
 *         }
 *       }}
 *     >
 *       Subir
 *     </Button>
 *   );
 * }
 */
export function useToast(): UseToastReturn {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast() debe usarse dentro de <ToastProvider>");
  }
  return ctx;
}
