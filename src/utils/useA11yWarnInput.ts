"use client";

import { useEffect, useRef, type RefObject } from "react";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** ¿Un lector de pantalla no tendría con qué nombrar este campo? */
function hasNoName(el: Field): boolean {
  // Lo oculto no se lee, y los botones toman el nombre de `value` o de `alt`.
  if (/^(hidden|submit|reset|button|image)$/.test(el.type)) return false;
  const says = (node: Element | null) =>
    node !== null &&
    (node.textContent.trim() !== "" ||
      node.querySelector("[aria-label], [alt]:not([alt=''])") !== null);
  const text = (attribute: string) => el.getAttribute(attribute)?.trim() ?? "";
  const root = el.getRootNode() as Document | ShadowRoot;
  return !(
    text("aria-labelledby")
      .split(/\s+/)
      .some((id) => id !== "" && says(root.getElementById(id))) ||
    text("aria-label") !== "" ||
    [...(el.labels ?? [])].some(says) ||
    text("title") !== "" ||
    text("placeholder") !== ""
  );
}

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
