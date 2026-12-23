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

export type TextareaState = "default" | "invalid" | "valid";

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Auto-resize basado en contenido. */
  auto?: boolean | undefined;
  /**
   * `invalid` pinta el borde de error y pone `aria-invalid`; `valid` solo pinta el
   * suyo. Un `aria-invalid` tuyo pinta también el de error.
   */
  state?: TextareaState | undefined;
  ref?: Ref<HTMLTextAreaElement> | undefined;
}

/**
 * Textarea — `<textarea>` estilizado. `auto=true` activa auto-grow basado en
 * contenido (clase `ig-textarea-auto`).
 *
 * **Soporte de `auto`**: usa `field-sizing: content` (CSS), que está en
 * Chrome y Edge 123, Safari 26.2 y Firefox 152:
 * https://developer.mozilla.org/docs/Web/CSS/Reference/Properties/field-sizing
 *
 * En un navegador anterior el textarea se queda en las líneas de `rows`. Si
 * necesitas que crezca también ahí, gestiona el alto vía JS desde el consumer,
 * idealmente envuelto en un `@supports not (field-sizing: content)`.
 *
 * Detección runtime para activar fallback JS:
 * ```js
 * const needsJsFallback = !CSS.supports('field-sizing', 'content');
 * ```
 *
 * Y a nivel CSS:
 * ```css
 * @supports not (field-sizing: content) {
 *   // estilos del fallback
 * }
 * ```
 *
 * En desarrollo avisa por consola si el campo no tiene nombre para un lector de
 * pantalla: ponle un `<Label htmlFor>` o `aria-label`.
 *
 * @example
 * <Textarea placeholder="Cuéntanos…" rows={4} />
 * <Textarea state="invalid" aria-describedby={errorId} />
 * <Textarea auto value={text} onChange={(e) => setText(e.target.value)} />
 */
export function Textarea({
  auto = false,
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
        auto && "ig-textarea-auto",
        state === "invalid" && "ig-textarea-invalid",
        state === "valid" && "ig-textarea-valid",
        className,
      )}
      aria-invalid={ariaInvalid}
    />
  );
}
