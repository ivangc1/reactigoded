import type { AnchorHTMLAttributes, Ref } from "react";
import { Slot } from "@/components/Slot";
import { cn } from "@/utils/cn";

export interface NavbarLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Marca la página en la que estás (`aria-current="page"`). */
  active?: boolean | undefined;
  /**
   * Pasa su aspecto y sus atributos al elemento que lleva dentro, como el enlace
   * de tu router, en vez de pintar uno propio.
   */
  asChild?: boolean | undefined;
  ref?: Ref<HTMLAnchorElement> | undefined;
}

/**
 * NavbarLink — un enlace de `NavbarNav`. El de la página en la que estás lleva
 * `active`. Un `aria-current` tuyo también lo resalta, y gana al de `active`: con
 * `false` no se resalta.
 *
 * @server-safe
 *
 * @example
 * <NavbarLink href="/precios" active>Precios</NavbarLink>
 *
 * // Con el enlace de un router:
 * <NavbarLink asChild active={pathname === "/precios"}>
 *   <Link href="/precios">Precios</Link>
 * </NavbarLink>
 *
 * // `NavLink` de React Router ya sabe si es la página en la que estás:
 * <NavbarLink asChild>
 *   <NavLink to="/precios">Precios</NavLink>
 * </NavbarLink>
 *
 * // Un botón con su aspecto, que abre un menú:
 * <Menu>
 *   <MenuTrigger asChild>
 *     <NavbarLink asChild>
 *       <button type="button">Productos</button>
 *     </NavbarLink>
 *   </MenuTrigger>
 *   <MenuContent>
 *     <MenuItem href="/facturas">Facturas</MenuItem>
 *   </MenuContent>
 * </Menu>
 */
export function NavbarLink({
  active,
  asChild,
  className,
  children,
  "aria-current": ariaCurrent = active ? "page" : undefined,
  ...rest
}: NavbarLinkProps) {
  const props = {
    ...rest,
    "aria-current": ariaCurrent,
    className: cn(
      "ig-navbar-link",
      active && String(ariaCurrent) !== "false" && "ig-navbar-link-active",
      className,
    ),
  };
  return asChild ? (
    <Slot {...props}>{children}</Slot>
  ) : (
    <a {...props}>{children}</a>
  );
}
