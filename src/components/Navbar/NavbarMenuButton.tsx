import { type ButtonHTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";

export interface NavbarMenuButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Si el menú asociado está expandido. */
  expanded?: boolean | undefined;
  /** ID del elemento que controla (para `aria-controls`). */
  controlsId?: string | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * NavbarMenuButton — botón hamburguesa que sólo se muestra en mobile vía CSS
 * (`@media max-width: 768px`). Pensado para abrir un menú lateral o drawer.
  *
 * @server-safe
 */
export function NavbarMenuButton({
  className,
  expanded,
  controlsId,
  children,
  "aria-label": ariaLabel = "Abrir menú",
  ref,
  ...rest
}: NavbarMenuButtonProps) {
  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      aria-label={ariaLabel}
      aria-expanded={expanded}
      aria-controls={controlsId}
      className={cn("ig-navbar-menu-button", className)}
    >
      {children ?? <span aria-hidden="true">☰</span>}
    </button>
  );
}
