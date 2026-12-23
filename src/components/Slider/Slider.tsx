"use client";

import type { HTMLAttributes, InputHTMLAttributes, Ref } from "react";
import { useCallback, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { mergeDescribedBy } from "@/utils/mergeDescribedBy";
import { useFormReset } from "@/utils/useFormReset";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { composeRefs } from "@/components/Slot";

export interface SliderProps
  extends Omit<HTMLAttributes<HTMLInputElement>, "defaultChecked">,
    // De los atributos propios de `<input>`, los que hacen algo en un rango.
    Pick<
      InputHTMLAttributes<HTMLInputElement>,
      "autoComplete" | "disabled" | "form" | "list" | "name"
    > {
  /** Valor, si lo llevas tú: guárdalo en `onValueChange`. */
  value?: number | undefined;
  /** Valor inicial, si lo lleva el componente. Por defecto, `min`. */
  defaultValue?: number | undefined;
  /** Por defecto, 0. */
  min?: number | undefined;
  /** Por defecto, 100. */
  max?: number | undefined;
  /** De cuánto en cuánto se mueve. Por defecto, 1; con `"any"`, sin saltos. */
  step?: number | "any" | undefined;
  /** Enseña el valor al lado. */
  showValue?: boolean | undefined;
  /** Cómo se escribe el valor, en la página y para un lector de pantalla. */
  formatValue?: ((value: number) => string) | undefined;
  /** Se llama con el valor nuevo. */
  onValueChange?: ((value: number) => void) | undefined;
  /** No está: el aviso es `onValueChange`, que da el número y no el evento. */
  onChange?: never;
  /**
   * Ids extra para `aria-describedby`: uno, o una lista. Se suman a los de
   * `aria-describedby`.
   */
  describedBy?: string | string[] | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * Slider — un `<input type="range">` con el aspecto del sistema.
 *
 * Si el valor se sale de `min` y `max` o no cae en un paso, el navegador lo
 * ajusta, como en cualquier rango. `showValue` y el lector de pantalla dicen el
 * valor ajustado, que es también el que se envía con el formulario.
 *
 * `className` y `style` van al elemento de fuera, que con `showValue` es la caja
 * que lleva también el número. Lo demás, al `<input>`.
 *
 * @example
 * <Slider
 *   aria-label="Volumen"
 *   value={volumen}
 *   onValueChange={setVolumen}
 *   showValue
 *   formatValue={(v) => `${v} %`}
 * />
 */
export function Slider({
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue = min,
  showValue = false,
  formatValue,
  onValueChange,
  describedBy,
  "aria-describedby": ariaDescribedBy,
  "aria-valuetext": ariaValueText,
  className,
  style,
  ref,
  ...rest
}: SliderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const setRefs = useCallback(
    (el: HTMLInputElement | null) => composeRefs(inputRef, ref)?.(el),
    [ref],
  );

  // Se enseña lo que tiene el `<input>` y no lo que se le pasó: el navegador
  // ajusta el valor, y lo cambia él solo al restablecer el formulario o al
  // volver atrás. Hasta que se monta no hay de dónde leerlo.
  const [shown, setShown] = useState(() =>
    Math.min(Math.max(value ?? defaultValue, min), max),
  );
  const readInput = () => {
    if (inputRef.current) setShown(Number(inputRef.current.value));
  };
  useIsoLayoutEffect(readInput);
  useFormReset(inputRef, readInput);
  const text = formatValue ? formatValue(shown) : String(shown);

  const input = (
    <input
      {...rest}
      ref={setRefs}
      type="range"
      className={cn("ig-slider", !showValue && className)}
      style={showValue ? undefined : style}
      min={min}
      max={max}
      step={step}
      aria-valuetext={ariaValueText ?? (formatValue && text)}
      aria-describedby={mergeDescribedBy(ariaDescribedBy, describedBy)}
      {...(value === undefined ? { defaultValue } : { value })}
      // Con `value` y sin `onValueChange`, React avisa de que no se podrá mover.
      onChange={
        onValueChange || value === undefined
          ? (event) => {
              const next = Number(event.target.value);
              // Si el padre no acepta el valor, React repone el de antes y a
              // veces lo cuenta como otro cambio.
              if (next === shown) return;
              if (value === undefined) setShown(next);
              onValueChange?.(next);
            }
          : undefined
      }
    />
  );

  if (!showValue) return input;
  return (
    <div className={cn("ig-slider-group", className)} style={style}>
      {input}
      <span className="ig-slider-value" aria-hidden="true">
        {text}
      </span>
    </div>
  );
}
