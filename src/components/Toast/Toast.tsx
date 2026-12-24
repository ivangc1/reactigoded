import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";

export type ToastVariant =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "brand"
  | "secondary";

// L-06: defaults unificados a símbolos Unicode con peso visual similar.
// Pre-fix: 4 eran Unicode (✓ ✕ ★ •) y 2 eran ASCII plain ('!' e 'i') —
// renderizados como letras del flow text en lugar de iconos.
//
// Variation Selector text (︎) en warning/info: fuerza render glifo
// monocromático en sistemas que por defecto los pintarían como emoji
// color (iOS Safari, Chrome con segoe-ui-emoji). Sin VS-15, "⚠" puede
// salir como triángulo amarillo grande contraste contra el resto.
const DEFAULT_ICONS: Record<Exclude<ToastVariant, "neutral">, string> = {
  success: "✓",
  warning: "⚠︎",
  danger: "✕",
  info: "ℹ︎",
  brand: "★",
  secondary: "•",
};

export interface ToastProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Color/semántica del toast. Por defecto `"neutral"` (sin border-left coloreado). */
  variant?: ToastVariant | undefined;
  /** Título destacado en la parte superior. */
  title?: ReactNode | undefined;
  /** Mensaje secundario (también acepta `children`). */
  message?: ReactNode | undefined;
  /**
   * Icono al inicio. `undefined` muestra el icono por defecto del variant
   * (excepto "neutral", que no tiene). Pasa `false` para ocultarlo o un nodo
   * propio para sustituirlo.
   */
  icon?: ReactNode | false | undefined;
  /** Si se muestra el botón "×". Alias estandarizado con `Alert`. */
  dismissible?: boolean | undefined;
  /** Callback al pulsar el botón "×". */
  onClose?: (() => void) | undefined;
  /** Texto a11y para el botón de cerrar. Por defecto `"Cerrar"`. */
  closeLabel?: string | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Lo que `ToastProvider` le pasa además a cada `Toast`. No va en `ToastProps`
 * porque esa es pública (como `StepInternalProps` en `Step`).
 *
 * @internal
 */
export interface ToastInternalProps {
  /** Está dentro de una región viva, que es la que lo anuncia. */
  inLiveRegion?: boolean | undefined;
}

/**
 * Toast — notificación efímera presentational.
 *
 * Para el patrón habitual (cola de toasts con auto-dismiss) usa
 * `ToastProvider` + `useToast()`: ahí los anuncia el contenedor, que ya está en
 * la página cuando llegan. Suelto, se anuncia él, con `role="status"` y
 * `aria-live="polite"`. Los variants `danger`/`warning` llevan siempre
 * `role="alert"` (assertive).
 *
 * @example
 * <ToastProvider position="bottom-right">
 *   <App />
 * </ToastProvider>
 *
 * function SaveButton() {
 *   const { toast } = useToast();
 *   return (
 *     <Button onClick={() => toast({ variant: "success", title: "Guardado" })}>
 *       Guardar
 *     </Button>
 *   );
 * }
  *
 * @server-safe
 */
export function Toast({
  variant = "neutral",
  title,
  message,
  icon,
  dismissible = true,
  onClose,
  // i18n: ES default deliberado (D12). Override: closeLabel.
  closeLabel = "Cerrar",
  className,
  children,
  ref,
  ...rest
}: ToastProps) {
  const { inLiveRegion, ...divRest } = rest as typeof rest & ToastInternalProps;
  const isAlertRole = variant === "danger" || variant === "warning";
  const role = isAlertRole ? "alert" : inLiveRegion ? undefined : "status";
  const resolvedIcon =
    icon === false
      ? null
      : icon !== undefined
        ? icon
        : variant === "neutral"
          ? null
          : DEFAULT_ICONS[variant];

  return (
    <div
      {...divRest}
      ref={ref}
      role={role}
      // Un `alert` ya es una región viva. Con `aria-live` además, VoiceOver de
      // iOS lo lee dos veces.
      aria-live={role === "status" ? "polite" : undefined}
      className={cn(
        "ig-toast",
        variant !== "neutral" && `ig-toast-${variant}`,
        className,
      )}
    >
      {resolvedIcon !== null && (
        <span className="ig-toast-icon" aria-hidden="true">
          {resolvedIcon}
        </span>
      )}
      <div className="ig-toast-content">
        {title !== undefined && <div className="ig-toast-title">{title}</div>}
        {(message !== undefined || children !== undefined) && (
          <div className="ig-toast-message">{message ?? children}</div>
        )}
      </div>
      {dismissible && (
        <button
          type="button"
          className="ig-toast-close"
          aria-label={closeLabel}
          onClick={onClose}
        >
          ×
        </button>
      )}
    </div>
  );
}
