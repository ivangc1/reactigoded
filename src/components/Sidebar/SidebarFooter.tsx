import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface SidebarFooterProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * SidebarFooter — el pie de la barra, donde suele ir el `SidebarToggle`.
 *
 * @server-safe
 */
export function SidebarFooter({ className, ...rest }: SidebarFooterProps) {
  return <div {...rest} className={cn("ig-sidebar-footer", className)} />;
}
