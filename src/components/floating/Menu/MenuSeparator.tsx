import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface MenuSeparatorProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * MenuSeparator — separador horizontal entre grupos de items.
 *
 * @server-safe
 */
export function MenuSeparator({
  className,
  ref,
  ...rest
}: MenuSeparatorProps) {
  return (
    <div
      {...rest}
      ref={ref}
      role="separator"
      className={cn("ig-menu-separator", className)}
    />
  );
}
