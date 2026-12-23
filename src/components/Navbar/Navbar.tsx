import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export type NavbarPosition = "sticky" | "fixed";

export interface NavbarProps extends HTMLAttributes<HTMLElement> {
  /**
   * Para que se quede arriba al bajar por la página. Con `"sticky"` ocupa su sitio.
   * Con `"fixed"` no ocupa ninguno y tapa lo primero de la página: dale al contenido
   * `padding-top: var(--ig-navbar-h)`.
   */
  position?: NavbarPosition | undefined;
  /** Fondo de cristal, que deja ver desenfocado lo que pasa por debajo. */
  glass?: boolean | undefined;
  ref?: Ref<HTMLElement> | undefined;
}

/**
 * Navbar — la barra de arriba de la página (`<header>`), con `NavbarLogo`,
 * `NavbarNav`, `NavbarLink` y `NavbarActions`. En una pantalla pequeña, los enlaces
 * se abren con un `NavbarMenuButton`.
 *
 * `<header>` es el `banner` de la página, y solo puede haber uno: si pones
 * más de una (una galería, por ejemplo), envuelve cada una en
 * `<section aria-label="…">`.
 *
 * @server-safe
 *
 * @example
 * <Navbar position="sticky">
 *   <NavbarLogo href="/">Mi App</NavbarLogo>
 *   <NavbarNav>
 *     <NavbarLink href="/" active>Inicio</NavbarLink>
 *     <NavbarLink href="/precios">Precios</NavbarLink>
 *   </NavbarNav>
 *   <NavbarActions>
 *     <Button appearance="ghost">Entrar</Button>
 *     <Button variant="brand">Crear cuenta</Button>
 *   </NavbarActions>
 * </Navbar>
 */
export function Navbar({ className, position, glass, ...rest }: NavbarProps) {
  return (
    <header
      {...rest}
      className={cn(
        "ig-navbar",
        position && `ig-navbar-${position}`,
        glass && "ig-navbar-glass",
        className,
      )}
    />
  );
}
