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

// Detrás de `⚠` y de `ℹ` va U+FE0E, que no se ve: sin él, algunos sistemas los
// pintan como emojis de colores.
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
  /** Color. `neutral` por defecto: ninguno. */
  variant?: ToastVariant | undefined;
  /** El título. El mensaje va en `children`. */
  title?: ReactNode | undefined;
  /** El icono. Cada color trae el suyo: `false` lo quita y un nodo lo cambia. */
  icon?: ReactNode | undefined;
  /** Pinta la ×. Por defecto, si hay `onDismiss`. */
  dismissible?: boolean | undefined;
  /** Se ha pulsado la ×. Quitar el toast te toca a ti. */
  onDismiss?: (() => void) | undefined;
  /** El nombre de la ×, que se oye y no se ve. `"Cerrar"` por defecto. */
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
 * Toast — un aviso breve. Para lanzarlos desde cualquier sitio, en cola y que se
 * cierren solos, usa `ToastProvider` y `useToast()`.
 *
 * En la cola lo anuncia el contenedor, que ya está en la página cuando llega;
 * suelto se anuncia él, con `role="status"`. `danger` y `warning` llevan siempre
 * `role="alert"`, que interrumpe a quien usa un lector de pantalla.
 *
 * @example
 * <Toast variant="success" title="Guardado" onDismiss={() => setVisible(false)}>
 *   Tu equipo ya ve los cambios.
 * </Toast>
 *
 * @server-safe
 */
export function Toast({
  variant = "neutral",
  title,
  icon,
  onDismiss,
  dismissible = onDismiss !== undefined,
  closeLabel = "Cerrar",
  role: roleProp,
  "aria-live": ariaLive,
  className,
  children,
  ref,
  ...rest
}: ToastProps) {
  const { inLiveRegion, ...divRest } = rest as typeof rest & ToastInternalProps;
  const isAlertRole = variant === "danger" || variant === "warning";
  const role = roleProp ?? (isAlertRole ? "alert" : inLiveRegion ? undefined : "status");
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
      // Un `alert` ya es una región viva. Con `aria-live` además, VoiceOver de iOS
      // lo lee dos veces.
      aria-live={ariaLive ?? (role === "status" ? "polite" : undefined)}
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
        {children !== undefined && <div className="ig-toast-message">{children}</div>}
      </div>
      {dismissible && (
        <button
          type="button"
          className="ig-toast-close"
          aria-label={closeLabel}
          onClick={
            onDismiss &&
            (() => {
              onDismiss();
            })
          }
        >
          ×
        </button>
      )}
    </div>
  );
}
