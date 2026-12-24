/** Lo que pide el equipo de quien mira la página (tema, contraste, menos movimiento…), simulado en Chromium. */
import { cdp } from "vitest/browser";

const NADA = {
  "prefers-color-scheme": "light",
  "prefers-contrast": "no-preference",
  "prefers-reduced-motion": "no-preference",
  "prefers-reduced-transparency": "no-preference",
  "forced-colors": "none",
};

/**
 * Simula lo que se le diga, y nada más: lo que falte queda como si nadie lo pidiera, y no como lo tenga el equipo que
 * corre las pruebas. Sin argumentos, no se pide nada.
 */
export const emula = (pide: Partial<typeof NADA> = {}, media: "screen" | "print" = "screen") =>
  cdp().send("Emulation.setEmulatedMedia", {
    media,
    features: Object.entries({ ...NADA, ...pide }).map(([name, value]) => ({ name, value })),
  });
