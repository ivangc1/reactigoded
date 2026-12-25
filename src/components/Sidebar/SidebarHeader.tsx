import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";
import { wrapText } from "@/utils/wrapText";

export interface SidebarHeaderProps extends HTMLAttributes<HTMLDivElement> {
  /** Icono o logo, al principio. Se ve también con la barra plegada. */
  icon?: ReactNode | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * SidebarHeader — cabecera de la barra: un `icon` y, a su lado, el título. Con la
 * barra plegada queda solo el icono, así que el `SidebarToggle` no va aquí, sino en
 * `SidebarFooter`: desaparecería con el título.
 *
 * @server-safe
 */
export function SidebarHeader({
  icon,
  className,
  children,
  ref,
  ...rest
}: SidebarHeaderProps) {
  return (
    <div
      ref={ref}
      className={cn("ig-sidebar-header", className)}
      {...rest}
    >
      {wrapText(icon)}
      {hasContent(children) && (
        <span className="ig-sidebar-text">{children}</span>
      )}
    </div>
  );
}
