import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";
import { hasText } from "@/utils/hasText";
import { wrapText } from "@/utils/wrapText";

export interface NavbarMenuButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * NavbarMenuButton — el botón del menú en pantallas pequeñas; desde 48rem de ancho
 * (768 px) no se ve. En una barra que lo lleva, `NavbarNav` se esconde por debajo de
 * ese ancho y sale bajo la barra mientras el botón tenga `aria-expanded={true}`. Sin
 * él, los enlaces siguen a la vista.
 *
 * Ponlo justo delante de `NavbarNav`: así el tabulador pasa del botón a los enlaces.
 * Se llama «Menú»; si cambias el `☰` por un texto, se llama como el texto. Tiene que
 * ser texto (`{t("menu")}`): el que pinta un componente no lo ve.
 *
 * Para abrir otra cosa mételo en un `DialogTrigger` o un `MenuTrigger` con
 * `asChild`: le ponen ellos `aria-expanded` y `aria-controls`, y `NavbarNav` no sale.
 *
 * @server-safe
 *
 * @example
 * const [open, setOpen] = useState(false);
 *
 * <Navbar>
 *   <NavbarLogo href="/">Acme</NavbarLogo>
 *   <NavbarMenuButton
 *     aria-expanded={open}
 *     aria-controls="menu"
 *     onClick={() => { setOpen(!open); }}
 *   />
 *   <NavbarNav id="menu" onClick={() => { setOpen(false); }}>
 *     <NavbarLink href="/precios">Precios</NavbarLink>
 *   </NavbarNav>
 * </Navbar>
 */
export function NavbarMenuButton({
  className,
  children,
  type = "button",
  "aria-label": ariaLabel = hasText(children) ? undefined : "Menú",
  ...rest
}: NavbarMenuButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={ariaLabel}
      className={cn(
        "ig-btn ig-btn-ghost ig-navbar-menu-button",
        !hasText(children) && "ig-btn-icon",
        className,
      )}
    >
      {hasContent(children) ? wrapText(children) : <span aria-hidden="true">☰</span>}
    </button>
  );
}
