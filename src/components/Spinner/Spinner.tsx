import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export type SpinnerVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface SpinnerProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "role"> {
  /** El color. Por defecto, `"brand"`. */
  variant?: SpinnerVariant | undefined;
  /** El tamaño. Por defecto, `"md"`. */
  size?: SpinnerSize | undefined;
  ref?: Ref<HTMLSpanElement> | undefined;
}

/**
 * Spinner — un aro que gira mientras algo carga, y que lo dice: es una zona de
 * aviso (`role="status"`) con un texto que no se ve.
 *
 * El texto es «Cargando…»; pon el tuyo en `aria-label`. Si ya se lee al lado, que
 * no se oiga dos veces: `aria-hidden="true"`.
 *
 * @example
 * <Spinner />
 * <Spinner variant="success" size="lg" aria-label="Procesando el pago…" />
 * <p role="status"><Spinner size="sm" aria-hidden="true" /> Guardando…</p>
 *
 * @server-safe
 */
export function Spinner({
  variant = "brand",
  size = "md",
  "aria-label": label = "Cargando…",
  className,
  ref,
  ...rest
}: SpinnerProps) {
  return (
    <span
      {...rest}
      ref={ref}
      role="status"
      className={cn(
        "ig-spinner",
        `ig-spinner-${variant}`,
        size !== "md" && `ig-spinner-${size}`,
        className,
      )}
    >
      {/* Dentro y no en `aria-label`: de una zona de aviso se lee el contenido. */}
      <span className="ig-sr-only">{label}</span>
    </span>
  );
}
