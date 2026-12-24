import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface NavbarNavProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement> | undefined;
}

/**
 * NavbarNav — el `<nav>` de los `NavbarLink`. Se llama «Principal»; si hay más
 * `<nav>` en la página, dale a cada uno su `aria-label`. En pantallas pequeñas lo
 * abre un `NavbarMenuButton`.
 *
 * @server-safe
 */
export function NavbarNav({
  className,
  "aria-label": ariaLabel = "Principal",
  ...rest
}: NavbarNavProps) {
  return (
    <nav
      {...rest}
      aria-label={ariaLabel}
      className={cn("ig-navbar-nav", className)}
    />
  );
}
