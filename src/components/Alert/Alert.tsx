"use client";

import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";
import { useControllableState } from "@/hooks/useControllableState";

export type AlertVariant =
  | "neutral"
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface AlertProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Color. `info` por defecto; `neutral`, ninguno. */
  variant?: AlertVariant | undefined;
  /** Un icono delante. No se lee: lo que diga, dilo también con palabras. */
  icon?: ReactNode | undefined;
  /** El título. El mensaje va en `children`. */
  title?: ReactNode | undefined;
  /** Pinta una × que lo cierra. */
  dismissible?: boolean | undefined;
  /** El nombre de la ×, que se oye y no se ve. `"Cerrar"` por defecto. */
  closeLabel?: string | undefined;
  /** Si está abierto. Con `onOpenChange`, lo llevas tú. */
  open?: boolean | undefined;
  /** Si empieza abierto, cuando no pasas `open`. `true` por defecto. */
  defaultOpen?: boolean | undefined;
  /** Se ha pulsado la ×: recibe `false`. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Alert — un mensaje en la página, con color, título e icono si quieres.
 *
 * `danger` y `warning` llevan `role="alert"`: si aparecen de pronto, un lector de
 * pantalla los lee al momento. Los demás llevan `role="status"`, que no interrumpe;
 * si aparecen de pronto puede que no se lean, porque el lector solo sigue con
 * seguridad lo que cambia en una región que ya conocía. Para avisar de que algo ha
 * ido bien, usa `useToast()`. Uno que está siempre en la página no tiene nada que
 * anunciar: ponle `role="note"`.
 *
 * @example
 * <Alert variant="success" title="Guardado">
 *   Tu equipo ya ve los cambios.
 * </Alert>
 * <Alert variant="warning" dismissible open={open} onOpenChange={setOpen}>
 *   Tu plan vence en 3 días.
 * </Alert>
 */
export function Alert({
  variant = "info",
  icon,
  title,
  dismissible = false,
  closeLabel = "Cerrar",
  open,
  defaultOpen = true,
  onOpenChange,
  role = variant === "danger" || variant === "warning" ? "alert" : "status",
  // Un `alert` ya es una región viva. Con `aria-live` además, VoiceOver de iOS lo
  // lee dos veces.
  "aria-live": ariaLive = role === "status" ? "polite" : undefined,
  className,
  children,
  ref,
  ...rest
}: AlertProps) {
  const { value: visible, setValue: setVisible } = useControllableState<boolean>({
    component: "Alert",
    prop: "open",
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  if (!visible) return null;

  return (
    <div
      {...rest}
      ref={ref}
      role={role}
      aria-live={ariaLive}
      className={cn("ig-alert", variant !== "neutral" && `ig-alert-${variant}`, className)}
    >
      {hasContent(icon) && (
        <span className="ig-alert-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="ig-alert-content">
        {hasContent(title) && <div className="ig-alert-title">{title}</div>}
        {hasContent(children) && <div className="ig-alert-description">{children}</div>}
      </div>
      {dismissible && (
        <button
          type="button"
          className="ig-alert-close"
          onClick={() => {
            setVisible(false);
          }}
          aria-label={closeLabel}
        >
          ×
        </button>
      )}
    </div>
  );
}
