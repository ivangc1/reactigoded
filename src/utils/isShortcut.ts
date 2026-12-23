import type { KeyboardEvent } from "react";

/**
 * Con Alt, Ctrl o Meta, una flecha es un atajo del navegador o del sistema (Alt+←
 * es «atrás»): los componentes que se mueven con las flechas la dejan pasar.
 * Mayúsculas no cuenta: con ella, los radios del navegador se mueven igual.
 *
 * @server-safe
 */
export const isShortcut = (event: KeyboardEvent): boolean =>
  event.altKey || event.ctrlKey || event.metaKey;
