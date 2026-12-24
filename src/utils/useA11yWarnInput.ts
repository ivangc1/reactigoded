"use client";

import { useEffect, useRef, type RefObject } from "react";
import { lacksName } from "./lacksName";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

// Lo oculto no se lee, y los botones toman el nombre de `value` o de `alt`.
const NOT_A_FIELD = /^(hidden|submit|reset|button|image)$/;

const hasNoName = (el: Field) =>
  !NOT_A_FIELD.test(el.type) &&
  !el.getAttribute("placeholder")?.trim() &&
  lacksName(el, el.labels ?? []);

/**
 * useA11yWarnInput — en desarrollo, avisa de un campo sin nombre: ni
 * `<Label htmlFor>`, ni un `<label>` alrededor, ni `aria-label`, ni
 * `aria-labelledby`, ni `title`, ni `placeholder`. Una vez por campo.
 *
 * Mira en cada pintado y no solo en el primero: el nombre puede quedarse
 * vacío después.
 *
 * @param ref - El elemento del DOM.
 * @param componentName - El componente que sale en el mensaje.
 */
export function useA11yWarnInput(
  ref: RefObject<Field | null>,
  componentName: "Input" | "Textarea" | "NativeSelect",
) {
  const warnedRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV || warnedRef.current) return;
    const el = ref.current;
    if (!el || !hasNoName(el)) return;
    warnedRef.current = true;
    console.warn(
      `[reactigoded] <${componentName}> no tiene nombre para un lector de pantalla. ` +
        "Ponle un <Label htmlFor> con el mismo `id`, o `aria-label`.",
    );
  });
}
