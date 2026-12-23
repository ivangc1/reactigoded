import type { AnchorHTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface NavbarLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Marca la página en la que estás (`aria-current="page"`). */
  active?: boolean | undefined;
  ref?: Ref<HTMLAnchorElement> | undefined;
}

/**
 * NavbarLink — un enlace de `NavbarNav`. El de la página en la que estás lleva
 * `active`. Un `aria-current` tuyo también lo resalta, y gana al de `active`.
 *
 * @server-safe
 */
export function NavbarLink({
  active,
  className,
  children,
  "aria-current": ariaCurrent = active ? "page" : undefined,
  ...rest
}: NavbarLinkProps) {
  return (
    <a
      {...rest}
      aria-current={ariaCurrent}
      className={cn(
        "ig-navbar-link",
        active && "ig-navbar-link-active",
        className,
      )}
    >
      {children}
    </a>
  );
}
