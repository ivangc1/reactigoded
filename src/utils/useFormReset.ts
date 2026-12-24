"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";

/**
 * Llama a `onReset` cuando el formulario del control vuelve a sus valores
 * iniciales: con `<button type="reset">`, con `form.reset()` o tras cada envío
 * de un `<form action={fn}>`, que React restablece solo.
 *
 * @param ref - El campo, o un botón del control: algo que tenga `.form`.
 *
 * @internal
 */
export function useFormReset(
  ref: RefObject<HTMLInputElement | HTMLButtonElement | null>,
  onReset: () => void,
): void {
  const latest = useRef(onReset);
  useIsoLayoutEffect(() => {
    latest.current = onReset;
  });

  useEffect(() => {
    const root = ref.current?.getRootNode();
    const handleReset = (event: Event) => {
      if (event.target !== ref.current?.form) return;
      // El evento llega antes de que el navegador reponga los valores, y quien
      // lleva el formulario puede cancelarlo.
      setTimeout(() => {
        if (!event.defaultPrevented) latest.current();
      });
    };
    // En la captura, por si alguien detiene el evento.
    root?.addEventListener("reset", handleReset, true);
    return () => {
      root?.removeEventListener("reset", handleReset, true);
    };
  }, [ref]);
}
