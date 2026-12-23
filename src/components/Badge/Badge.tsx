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
  /** Un punto de color. Los hijos no se ven, pero se leen: di con ellos qué indica. */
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
  ...rest
}: BadgeProps) {
  const outline = appearance === "outline";
  return (
    <span
      // Un `<span>` sin rol no admite `aria-label`.
      role={dot && rest["aria-label"] ? "img" : undefined}
      {...rest}
      ref={ref}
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
    >
      {dot ? <span className="ig-sr-only">{children}</span> : children}
    </span>
  );
}
