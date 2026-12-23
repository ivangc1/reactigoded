import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Cabecera de una `Card`, con una línea debajo. Suele llevar el título.
 *
 * @server-safe
 */
export function CardHeader({
  className,
  children,
  ref,
  ...rest
}: CardHeaderProps) {
  return (
    <div ref={ref} className={cn("ig-card-header", className)} {...rest}>
      {children}
    </div>
  );
}
