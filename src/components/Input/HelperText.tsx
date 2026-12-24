import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface HelperTextProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement> | undefined;
}

/**
 * HelperText — la ayuda de un campo. Pon su `id` en el `aria-describedby` del
 * campo: un lector de pantalla la dice al llegar a él.
 *
 * @example
 * <Input id="correo" aria-describedby="ayuda" />
 * <HelperText id="ayuda">Solo para avisarte del envío.</HelperText>
 *
 * @server-safe
 */
export function HelperText({ className, children, ref, ...rest }: HelperTextProps) {
  return (
    <p ref={ref} className={cn("ig-helper-text", className)} {...rest}>
      {children}
    </p>
  );
}
