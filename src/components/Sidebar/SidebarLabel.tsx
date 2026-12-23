import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface SidebarLabelProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * SidebarLabel — el rótulo de un grupo de items. Va encima de ellos, no los
 * envuelve. Con la barra plegada no se ve.
 *
 * @server-safe
 */
export function SidebarLabel({ className, ...rest }: SidebarLabelProps) {
  return <div {...rest} className={cn("ig-sidebar-label", className)} />;
}
