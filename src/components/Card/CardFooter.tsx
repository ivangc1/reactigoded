import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Pie de una `Card`, con una línea encima. Suele llevar las acciones.
 *
 * @server-safe
 */
export function CardFooter({
  className,
  children,
  ref,
  ...rest
}: CardFooterProps) {
  return (
    <div ref={ref} className={cn("ig-card-footer", className)} {...rest}>
      {children}
    </div>
  );
}
