import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface SidebarNavProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement> | undefined;
}

/**
 * SidebarNav — el `<nav>` de los `SidebarItem`. Se llama «Menú lateral»; si hay
 * otro igual en la página, dale a cada uno su `aria-label`.
 *
 * @server-safe
 */
export function SidebarNav({
  className,
  "aria-label": ariaLabel = "Menú lateral",
  ...rest
}: SidebarNavProps) {
  return (
    <nav
      {...rest}
      aria-label={ariaLabel}
      className={cn("ig-sidebar-nav", className)}
    />
  );
}
