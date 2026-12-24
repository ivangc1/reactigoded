import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface InputAddonProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement> | undefined;
}

/**
 * InputAddon — un texto o un icono antes o después del campo, en un `InputGroup`.
 *
 * Un lector de pantalla no lo dice al llegar al campo: si hace falta para
 * entenderlo, dilo también en su etiqueta.
 *
 * @server-safe
 */
export function InputAddon({
  className,
  children,
  ref,
  ...rest
}: InputAddonProps) {
  return (
    <span ref={ref} className={cn("ig-input-addon", className)} {...rest}>
      {children}
    </span>
  );
}
