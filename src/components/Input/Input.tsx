"use client";

import {
  useCallback,
  useRef,
  type InputHTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { useA11yWarnInput } from "@/utils/useA11yWarnInput";
import { composeRefs } from "@/components/Slot";

export type InputSize = "sm" | "md" | "lg";
export type InputState = "default" | "invalid" | "valid";

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  /** Por defecto, `"md"`. */
  size?: InputSize | undefined;
  /**
   * `invalid` pinta el borde de error y pone `aria-invalid`; `valid` solo pinta el
   * suyo. Manda tu `aria-invalid`: `true` pinta también el de error, y `false` lo quita.
   */
  state?: InputState | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * Input — un campo de texto, número, fecha, búsqueda, archivo o color, según su
 * `type`. Las casillas, los radios y los rangos tienen su componente: `Checkbox`,
 * `Radio` y `Slider`.
 *
 * Para que un lector de pantalla diga la ayuda y el error al llegar al campo, pon
 * sus `id` en `aria-describedby`, separados por un espacio.
 *
 * En desarrollo avisa por consola si el campo no tiene nombre para un lector de
 * pantalla: ponle un `<Label htmlFor>` o `aria-label`.
 *
 * @example
 * <Label htmlFor="correo" required>Correo</Label>
 * <Input id="correo" type="email" required aria-describedby="ayuda error" state="invalid" />
 * <HelperText id="ayuda">Solo para avisarte del envío.</HelperText>
 * <ErrorText id="error">Falta la arroba.</ErrorText>
 */
export function Input({
  size = "md",
  state = "default",
  "aria-invalid": ariaInvalid = state === "invalid" ? true : undefined,
  className,
  ref,
  ...rest
}: InputProps) {
  const internalRef = useRef<HTMLInputElement>(null);
  useA11yWarnInput(internalRef, "Input");
  const setRefs = useCallback(
    (el: HTMLInputElement | null) => composeRefs(internalRef, ref)?.(el),
    [ref],
  );

  return (
    <input
      {...rest}
      ref={setRefs}
      className={cn(
        "ig-input",
        size !== "md" && `ig-input-${size}`,
        state === "invalid" && String(ariaInvalid) !== "false" && "ig-input-invalid",
        state === "valid" && "ig-input-valid",
        className,
      )}
      aria-invalid={ariaInvalid}
    />
  );
}
