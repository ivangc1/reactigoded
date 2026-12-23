import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
  Ref,
} from "react";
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
    ref?: Ref<HTMLAnchorElement> | undefined;
  };

type AsButton = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
    ref?: Ref<HTMLButtonElement> | undefined;
  };

export type SidebarItemProps = AsAnchor | AsButton;

/**
 * SidebarItem — una entrada de la barra: un enlace si recibe `href`; si no, un
 * `<button>`. Con la barra plegada solo se ve el icono, pero lo que lleva dentro
 * sigue siendo su nombre para un lector de pantalla.
 *
 * @server-safe
 */
export function SidebarItem({
  icon,
  active,
  className,
  children,
  "aria-current": ariaCurrent = active ? "page" : undefined,
  ...rest
}: SidebarItemProps) {
  const shared = {
    "aria-current": ariaCurrent,
    className: cn(
      "ig-sidebar-item",
      active && "ig-sidebar-item-active",
      className,
    ),
  };
  const content = (
    <>
      {hasContent(icon) && (
        <span className="ig-sidebar-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="ig-sidebar-text">{children}</span>
    </>
  );
  return rest.href !== undefined ? (
    <a {...rest} {...shared}>
      {content}
    </a>
  ) : (
    <button {...rest} {...shared} type={rest.type ?? "button"}>
      {content}
    </button>
  );
}
