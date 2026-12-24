import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface InputGroupProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * InputGroup — pone en una fila un campo y lo que lo acompaña: `InputAddon`,
 * `NativeSelect` o `Button`. Cada hijo directo es una pieza. Dales la misma `size` a
 * los campos y a los botones.
 *
 * Al lado de un `Input`, un `NativeSelect` mide lo que su texto, y como mucho la
 * mitad del grupo.
 *
 * @example
 * <InputGroup>
 *   <InputAddon>€</InputAddon>
 *   <Input type="number" aria-label="Precio en euros" />
 * </InputGroup>
 *
 * @example
 * <InputGroup>
 *   <NativeSelect aria-label="Prefijo">
 *     <option>+34</option>
 *     <option>+351</option>
 *   </NativeSelect>
 *   <Input type="tel" aria-label="Teléfono" />
 *   <Button>Llamar</Button>
 * </InputGroup>
 *
 * @server-safe
 */
export function InputGroup({
  className,
  children,
  ref,
  ...rest
}: InputGroupProps) {
  return (
    <div ref={ref} className={cn("ig-input-group", className)} {...rest}>
      {children}
    </div>
  );
}
