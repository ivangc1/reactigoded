"use client";

import type { ChangeEvent, InputHTMLAttributes, ReactNode, Ref } from "react";
import { useCallback, useRef } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { composeRefs } from "@/components/Slot";

export type CheckboxVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  /** Color cuando está marcada. Por defecto, `"brand"`. */
  variant?: CheckboxVariant | undefined;
  /** El texto de al lado, que es también su nombre. */
  children?: ReactNode | undefined;
  /**
   * A medias: una raya en vez de la marca, y un lector de pantalla lo dice. Es para
   * la casilla que marca o desmarca otras, cuando unas lo están y otras no. Sigue así
   * al pulsarla, hasta que la quites. Con el formulario se envía lo que diga `checked`.
   */
  indeterminate?: boolean | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * Checkbox — un `<input type="checkbox">` dentro de su `<label>`: se marca también
 * pulsando el texto.
 *
 * `className`, `style` y `hidden` van al `<label>`; lo demás, al `<input>`. Con
 * `aria-invalid` se pinta como un error.
 *
 * @example
 * <Checkbox defaultChecked>Acepto los términos</Checkbox>
 * <Checkbox checked={todas} indeterminate={algunas && !todas} onChange={cambiaTodas}>
 *   Todas
 * </Checkbox>
 */
export function Checkbox({
  variant = "brand",
  className,
  style,
  hidden,
  children,
  ref,
  indeterminate = false,
  onChange,
  ...rest
}: CheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const setRefs = useCallback(
    (el: HTMLInputElement | null) => composeRefs(inputRef, ref)?.(el),
    [ref],
  );

  // No hay atributo para esto en HTML. Antes de pintar, para que no se vea un momento
  // la casilla vacía.
  useIsoLayoutEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    // Al pulsarla, el navegador la quita.
    event.currentTarget.indeterminate = indeterminate;
    onChange?.(event);
  };

  return (
    <label className={cn("ig-checkbox", `ig-tone-${variant}`, className)} style={style} hidden={hidden}>
      <input
        {...rest}
        ref={setRefs}
        type="checkbox"
        // Con `checked` y sin `onChange`, React avisa de que no se podrá marcar.
        onChange={onChange || indeterminate ? handleChange : undefined}
      />
      <span className="ig-checkbox-mark" aria-hidden="true" />
      {hasContent(children) && <span>{children}</span>}
    </label>
  );
}
