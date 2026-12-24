import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface ErrorTextProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement> | undefined;
}

/**
 * ErrorText — el error de un campo. Pon su `id` en el `aria-describedby` del campo:
 * un lector de pantalla lo dice al llegar a él.
 *
 * Además anuncia sus cambios, sin interrumpir, si ya estaba en la página: déjalo
 * puesto y vacío mientras no haya error. Para varios a la vez, mejor un resumen en un
 * solo `Alert`.
 *
 * @example
 * <Input id="correo" aria-describedby="error" aria-invalid={error !== ""} />
 * <ErrorText id="error">{error}</ErrorText>
 *
 * @server-safe
 */
export function ErrorText({ className, children, ref, ...rest }: ErrorTextProps) {
  return (
    <p aria-live="polite" ref={ref} className={cn("ig-error-text", className)} {...rest}>
      {children}
    </p>
  );
}
