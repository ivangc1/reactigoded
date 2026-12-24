import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface DialogFooterProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * DialogFooter — el pie, con los botones al final. Sigue a la vista aunque el contenido
 * se desplace.
 *
 * @server-safe
 */
export function DialogFooter({
  className,
  children,
  ref,
  ...rest
}: DialogFooterProps) {
  return (
    <div ref={ref} className={cn("ig-dialog-footer", className)} {...rest}>
      {children}
    </div>
  );
}
