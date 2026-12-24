"use client";

import {
  useCallback,
  useRef,
  type Ref,
  type SelectHTMLAttributes,
} from "react";
import { cn } from "@/utils/cn";
import { useA11yWarnInput } from "@/utils/useA11yWarnInput";
import { composeRefs } from "@/components/Slot";

export type NativeSelectSize = "sm" | "md" | "lg";
export type NativeSelectState = "default" | "invalid" | "valid";

export interface NativeSelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  /** Por defecto, `"md"`. No es el `size` de HTML, que son las filas a la vista. */
  size?: NativeSelectSize | undefined;
  /**
   * `invalid` pinta el borde de error y pone `aria-invalid`; `valid` solo pinta el
   * suyo. Manda tu `aria-invalid`: `true` pinta también el de error, y `false` lo quita.
   */
  state?: NativeSelectState | undefined;
  ref?: Ref<HTMLSelectElement> | undefined;
}

/**
 * NativeSelect — un `<select>` con el aspecto de los demás campos. La lista que se
 * abre la pinta el navegador.
 *
 * Para que un lector de pantalla diga la ayuda y el error al llegar al campo, pon
 * sus `id` en `aria-describedby`, separados por un espacio.
 *
 * En desarrollo avisa por consola si el campo no tiene nombre para un lector de
 * pantalla: ponle un `<Label htmlFor>` o `aria-label`.
 *
 * @example
 * <Label htmlFor="pais">País</Label>
 * <NativeSelect id="pais" value={pais} onChange={(e) => setPais(e.target.value)}>
 *   <option value="es">España</option>
 *   <option value="mx">México</option>
 * </NativeSelect>
 */
export function NativeSelect({
  size = "md",
  state = "default",
  "aria-invalid": ariaInvalid = state === "invalid" ? true : undefined,
  className,
  children,
  ref,
  ...rest
}: NativeSelectProps) {
  const internalRef = useRef<HTMLSelectElement>(null);
  useA11yWarnInput(internalRef, "NativeSelect");
  const setRefs = useCallback(
    (el: HTMLSelectElement | null) => composeRefs(internalRef, ref)?.(el),
    [ref],
  );

  return (
    <select
      {...rest}
      ref={setRefs}
      className={cn(
        "ig-native-select",
        size !== "md" && `ig-native-select-${size}`,
        state === "invalid" && String(ariaInvalid) !== "false" && "ig-native-select-invalid",
        state === "valid" && "ig-native-select-valid",
        className,
      )}
      aria-invalid={ariaInvalid}
    >
      {children}
    </select>
  );
}
