import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
  Ref,
} from "react";
import { Slot } from "@/components/Slot";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";

interface CommonProps {
  /** Icono al principio. Con la barra plegada es lo único que se ve. */
  icon?: ReactNode | undefined;
  /** Marca la página en la que estás (`aria-current="page"`). */
  active?: boolean | undefined;
}

type AsAnchor = CommonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    asChild?: false | undefined;
    ref?: Ref<HTMLAnchorElement> | undefined;
  };

type AsButton = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
    /**
     * Pasa su aspecto y sus atributos al elemento que lleva dentro, como el enlace
     * de tu router, en vez de pintar uno propio.
     */
    asChild?: boolean | undefined;
    ref?: Ref<HTMLButtonElement> | undefined;
  };

export type SidebarItemProps = AsAnchor | AsButton;

/**
 * SidebarItem — una entrada de la barra: un enlace si recibe `href`; si no, un
 * `<button>`. Con la barra plegada solo se ve el icono, pero lo que lleva dentro
 * sigue siendo su nombre para un lector de pantalla.
 *
 * @server-safe
 *
 * @example
 * <SidebarItem href="/clientes" icon={<IconoClientes />} active>Clientes</SidebarItem>
 *
 * // Con el enlace de un router. `NavLink` de React Router ya sabe si es la
 * // página en la que estás; con los demás lo dice `active`.
 * <SidebarItem asChild icon={<IconoClientes />} active={pathname === "/clientes"}>
 *   <Link href="/clientes">Clientes</Link>
 * </SidebarItem>
 */
export function SidebarItem({
  icon,
  active,
  asChild,
  className,
  children,
  "aria-current": ariaCurrent = active ? "page" : undefined,
  ...rest
}: SidebarItemProps) {
  const shared = {
    "aria-current": ariaCurrent,
    className: cn(
      "ig-sidebar-item",
      active && String(ariaCurrent) !== "false" && "ig-sidebar-item-active",
      className,
    ),
  };
  const withIcon = (text: ReactNode) => (
    <>
      {hasContent(icon) && (
        <span className="ig-sidebar-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="ig-sidebar-text">{text}</span>
    </>
  );
  if (asChild) {
    return (
      <Slot {...rest} {...shared} wrapChildren={withIcon}>
        {children}
      </Slot>
    );
  }
  return rest.href !== undefined ? (
    <a {...rest} {...shared}>
      {withIcon(children)}
    </a>
  ) : (
    <button {...rest} {...shared} type={rest.type ?? "button"}>
      {withIcon(children)}
    </button>
  );
}
