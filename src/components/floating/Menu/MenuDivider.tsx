import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface MenuDividerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * MenuDivider — la línea que separa dos grupos de items.
 *
 * @server-safe
 */
export function MenuDivider({
  className,
  ref,
  ...rest
}: MenuDividerProps) {
  return (
    <div
      {...rest}
      ref={ref}
      role="separator"
      className={cn("ig-menu-divider", className)}
    />
  );
}
