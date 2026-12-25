"use client";

import {
  useCallback,
  useRef,
  type Ref,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/utils/cn";
import { useA11yWarnInput } from "@/utils/useA11yWarnInput";
import { composeRefs } from "@/components/Slot";

export type TextareaSize = "sm" | "md" | "lg";
export type TextareaState = "default" | "invalid" | "valid";

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Por defecto, `"md"`. */
  size?: TextareaSize | undefined;
  /**
   * Empieza en una línea y crece con lo que se escribe, hasta media pantalla; `rows`
   * no cuenta. Sí cuenta en un navegador sin `field-sizing` (antes de Chrome 123,
   * Safari 26.2 y Firefox 152), que se queda en esas líneas.
   */
  autoSize?: boolean | undefined;
  /**
   * `invalid` pinta el borde de error y pone `aria-invalid`; `valid` solo pinta el
   * suyo. Manda tu `aria-invalid`: `true` pinta también el de error, y `false` lo quita.
   */
  state?: TextareaState | undefined;
  ref?: Ref<HTMLTextAreaElement> | undefined;
}

/**
 * Textarea — `<textarea>` estilizado. Mide las líneas de `rows`; sin `rows`, `6.25rem`.
 *
 * Para que un lector de pantalla diga la ayuda y el error al llegar al campo, pon
 * sus `id` en `aria-describedby`, separados por un espacio.
 *
 * En desarrollo avisa por consola si el campo no tiene nombre para un lector de
 * pantalla: ponle un `<Label htmlFor>` o `aria-label`.
 *
 * @example
 * <Label htmlFor="notas">Notas</Label>
 * <Textarea id="notas" rows={2} />
 * <Textarea aria-label="Mensaje" autoSize />
 */
export function Textarea({
  size = "md",
  autoSize = false,
  state = "default",
  "aria-invalid": ariaInvalid = state === "invalid" ? true : undefined,
  className,
  ref,
  ...rest
}: TextareaProps) {
  const internalRef = useRef<HTMLTextAreaElement>(null);
  useA11yWarnInput(internalRef, "Textarea");
  const setRefs = useCallback(
    (el: HTMLTextAreaElement | null) => composeRefs(internalRef, ref)?.(el),
    [ref],
  );

  return (
    <textarea
      {...rest}
      ref={setRefs}
      className={cn(
        "ig-textarea",
        size !== "md" && `ig-textarea-${size}`,
        autoSize && "ig-textarea-auto",
        state === "invalid" && String(ariaInvalid) !== "false" && "ig-textarea-invalid",
        state === "valid" && "ig-textarea-valid",
        className,
      )}
      aria-invalid={ariaInvalid}
    />
  );
}
