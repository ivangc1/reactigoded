import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export type BadgeVariant =
  | "neutral"
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type BadgeAppearance = "solid" | "outline";

export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Color. `brand` por defecto; `neutral`, ninguno. */
  variant?: BadgeVariant | undefined;
  /** Con fondo (`solid`, por defecto) o solo con borde (`outline`). */
  appearance?: BadgeAppearance | undefined;
  /** Talla. `md` por defecto. */
  size?: BadgeSize | undefined;
  /** Con los extremos redondos. */
  pill?: boolean | undefined;
  /**
   * Modo "punto": un círculo sin texto. Cuando `dot=true`, los `children`
   * se ignoran visualmente y se mueven a `aria-label` para SR. Útil como
   * indicador de estado (online, notificación, etc.).
   */
  dot?: boolean | undefined;
  ref?: Ref<HTMLSpanElement> | undefined;
}

/**
 * Badge — un estado, una categoría o un contador. No se pulsa: para eso están
 * `Chip` y `Button`.
 *
 * @example
 * <Badge>Nuevo</Badge>
 * <Badge variant="success" pill>Activo</Badge>
 * <Badge variant="danger" appearance="outline">Bloqueado</Badge>
 * <Badge variant="neutral">Borrador</Badge>
 * <Badge variant="success" dot>Conectado</Badge>
 *
 * @server-safe
 */
export function Badge({
  variant = "brand",
  appearance = "solid",
  size = "md",
  pill = false,
  dot = false,
  className,
  children,
  ref,
  role: roleProp,
  "aria-label": ariaLabelProp,
  ...rest
}: BadgeProps) {
  const ariaLabel =
    dot && !ariaLabelProp && typeof children === "string"
      ? children
      : ariaLabelProp;
  // En modo dot el span es un indicador visual sin texto: aria-label sobre
  // un span requiere role para no violar `aria-prohibited-attr`. Aplicamos
  // role="img" si el consumer no especifica otro, salvo que tampoco haya
  // aria-label (entonces el dot es 100% decorativo y no necesita role).
  const role = roleProp ?? (dot && ariaLabel ? "img" : undefined);
  const outline = appearance === "outline";
  return (
    <span
      {...rest}
      ref={ref}
      role={role}
      className={cn(
        "ig-badge",
        variant === "neutral"
          ? outline && "ig-badge-outline"
          : outline
            ? `ig-badge-outline-${variant}`
            : `ig-badge-${variant}`,
        size !== "md" && `ig-badge-${size}`,
        pill && "ig-badge-pill",
        dot && "ig-badge-dot",
        className,
      )}
      aria-label={ariaLabel}
    >
      {dot ? null : children}
    </span>
  );
}
