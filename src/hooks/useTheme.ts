"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

export interface UseThemeReturn {
  /** El tema que se ve: el de `<html data-theme>` o, si no lleva, el del sistema. */
  theme: Theme;
  /** Pone un tema en la página. */
  setTheme: (theme: Theme) => void;
  /** Cambia al otro tema. */
  toggleTheme: () => void;
}

/**
 * El tema de `<html data-theme>` está sin guardar: lo ha cambiado `useTheme`,
 * que no guarda nada, y ningún `ThemeToggle` lo ha hecho aún (o no ha podido).
 * El `ThemeToggle` que se monte entonces arranca con ese y no con el guardado.
 *
 * @internal
 */
export const hasUnsavedTheme = { current: false };

/** @internal */
export const isTheme = (value: string | null | undefined): value is Theme =>
  value === "light" || value === "dark";

/** El tema que se ha puesto en `<html>`, si hay alguno. @internal */
export const readDomTheme = (): Theme | null => {
  const theme = document.documentElement.dataset["theme"];
  return isTheme(theme) ? theme : null;
};

/** `null` donde no hay `matchMedia`, como en jsdom: entonces vale el oscuro. */
const matchLightSystem = () =>
  typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: light)")
    : null;

/** El tema que se ve. Si `<html>` no lleva ninguno, el del sistema, como en el CSS. @internal */
export const readTheme = (): Theme =>
  readDomTheme() ?? (matchLightSystem()?.matches ? "light" : "dark");

/** @internal */
export const subscribeDomTheme = (notify: () => void): (() => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => {
    observer.disconnect();
  };
};

/** @internal */
export const subscribeSystemTheme = (notify: () => void): (() => void) => {
  const system = matchLightSystem();
  system?.addEventListener("change", notify);
  return () => {
    system?.removeEventListener("change", notify);
  };
};

const subscribeTheme = (notify: () => void): (() => void) => {
  const stopDom = subscribeDomTheme(notify);
  const stopSystem = subscribeSystemTheme(notify);
  return () => {
    stopDom();
    stopSystem();
  };
};

const setTheme = (theme: Theme): void => {
  hasUnsavedTheme.current = true;
  document.documentElement.dataset["theme"] = theme;
};

const toggleTheme = (): void => {
  setTheme(readTheme() === "dark" ? "light" : "dark");
};

/**
 * El tema de la página, y cómo cambiarlo.
 *
 * `theme` es el que se ve: el de `<html data-theme>` o, mientras no lleve
 * ninguno, el del sistema, igual que en el CSS. Sigue a quien lo cambie: otro
 * `useTheme`, `<ThemeToggle>`, tu código o el propio sistema.
 *
 * No guarda nada: eso lo hace `<ThemeToggle>`. Se pueden usar a la vez: el
 * interruptor sigue los cambios de este hook y los guarda, esté ya montado o se
 * monte después.
 *
 * En el servidor devuelve `dark`, y el de verdad justo después de hidratar.
 *
 * @example
 * function BotonDeTema() {
 *   const { theme, toggleTheme } = useTheme();
 *   return (
 *     <button type="button" onClick={toggleTheme} aria-label="Cambiar de tema">
 *       {theme === "dark" ? "☀️" : "🌙"}
 *     </button>
 *   );
 * }
 *
 * @example
 * // Para volver al del sistema, sin `data-theme` y sin nada guardado:
 * localStorage.removeItem("theme");
 * document.documentElement.removeAttribute("data-theme");
 *
 * @public
 */
export function useTheme(): UseThemeReturn {
  const theme = useSyncExternalStore<Theme>(subscribeTheme, readTheme, () => "dark");
  return { theme, setTheme, toggleTheme };
}
