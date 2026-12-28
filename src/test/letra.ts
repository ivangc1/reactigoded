import { cdp } from "vitest/browser";

/** La letra que se elige en los ajustes del navegador, no la de `<html>` en el CSS. La normal es 16. */
export const letraDelNavegador = (px: number) =>
  cdp().send("Page.setFontSizes", { fontSizes: { standard: px, fixed: px } });
