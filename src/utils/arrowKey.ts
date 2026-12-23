"use client";

import type { KeyboardEvent } from "react";

/**
 * La tecla pulsada, con izquierda y derecha cambiadas si el texto va de derecha a
 * izquierda: ahí la flecha izquierda señala al siguiente.
 */
export function arrowKey({ key, currentTarget }: KeyboardEvent): string {
  if (key !== "ArrowLeft" && key !== "ArrowRight") return key;
  if (getComputedStyle(currentTarget).direction !== "rtl") return key;
  return key === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
}
