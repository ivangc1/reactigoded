import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface SidebarDividerProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * SidebarDivider — la línea que separa dos grupos de items.
 *
 * @server-safe
 */
export function SidebarDivider({ className, ...rest }: SidebarDividerProps) {
  return (
    <div
      role="separator"
      {...rest}
      className={cn("ig-sidebar-divider", className)}
    />
  );
}
