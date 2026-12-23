import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Varios `Avatar` en fila, cada uno montado sobre el anterior. Los que no caben se
 * cuentan en uno más: `<Avatar initials="+5" alt="Cinco más" />`.
 *
 * @server-safe
 */
export function AvatarGroup({
  className,
  children,
  ref,
  ...rest
}: AvatarGroupProps) {
  return (
    <div ref={ref} className={cn("ig-avatar-group", className)} {...rest}>
      {children}
    </div>
  );
}
