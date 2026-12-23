"use client";

import {
  useCallback,
  useState,
  useSyncExternalStore,
  type Ref,
} from "react";
import { Switch, type SwitchProps } from "@/components/Switch";
import { useControllableState } from "@/hooks/useControllableState";
import {
  hasUnsavedTheme,
  isTheme,
  readDomTheme,
  readTheme,
  subscribeDomTheme,
  subscribeSystemTheme,
  type Theme,
} from "@/hooks/useTheme";

export interface ThemeToggleProps
  extends Omit<SwitchProps, "checked" | "defaultChecked" | "onChange" | "ref"> {
  /**
   * El tema, si lo llevas tú. El interruptor entonces solo avisa con
   * `onThemeChange`: ni cambia la página ni guarda nada.
   */
  theme?: Theme | undefined;
  /**
   * El tema con el que arranca la página mientras nadie elija uno. Sin él, el
   * del sistema; en el servidor, `"dark"`.
   */
  defaultTheme?: Theme | undefined;
  /**
   * Se llama cuando el usuario cambia el tema con el interruptor, no cuando
   * cambia desde fuera (`useTheme`, otra pestaña).
   */
  onThemeChange?: ((theme: Theme) => void) | undefined;
  /**
   * La clave de `localStorage` donde se guarda el tema que alguien elige; por
   * defecto, `"theme"`. Con `null` no se guarda.
   */
  storageKey?: string | null | undefined;
  /**
   * Etiqueta del switch. Por defecto muestra "Dark" / "Light" según el modo.
   * Si se proporciona como string fija, se usa siempre; si es función, recibe
   * el tema actual y devuelve el nodo a renderizar.
   */
  label?: React.ReactNode | ((theme: Theme) => React.ReactNode) | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * El tema de `<html>` que no ha elegido nadie, si es uno de esos: el que traía la
 * página o un `defaultTheme`. No se guarda.
 */
let unchosenTheme: Theme | null = null;

function readStoredTheme(storageKey: string | null): Theme | null {
  if (!storageKey) return null;
  try {
    const theme = window.localStorage.getItem(storageKey);
    return isTheme(theme) ? theme : null;
  } catch {
    return null;
  }
}

/** Lo que ha dejado sin guardar `useTheme` o, si no, lo guardado. */
const readChosenTheme = (storageKey: string | null): Theme | null =>
  (hasUnsavedTheme.current ? readDomTheme() : null) ??
  readStoredTheme(storageKey);

/** Lo escribe solo si cambia, para no despertar a quien observe el atributo. */
function applyTheme(theme: Theme): void {
  if (readDomTheme() !== theme) {
    document.documentElement.dataset["theme"] = theme;
  }
}

function saveTheme(theme: Theme, storageKey: string | null): void {
  unchosenTheme = null;
  if (!storageKey) return;
  try {
    window.localStorage.setItem(storageKey, theme);
    hasUnsavedTheme.current = false;
  } catch {
    // Modo privado o sin espacio: el tema queda puesto, pero sin guardar.
    hasUnsavedTheme.current = true;
  }
}

/** El tema que haya en `<html>` no lo ha elegido nadie. */
function markUnchosen(): void {
  unchosenTheme = readDomTheme();
  hasUnsavedTheme.current = false;
}

/** El tema de un `ThemeToggle` sin controlar: el que se ve en la página. */
function createThemeStore() {
  /** `null` hasta que se monta. */
  let notify: (() => void) | null = null;

  /** Antes de montarse, el que va a poner: así no pinta uno y luego otro. */
  const get = (storageKey: string | null, defaultTheme: Theme | undefined) =>
    notify
      ? readTheme()
      : (readChosenTheme(storageKey) ??
        readDomTheme() ??
        defaultTheme ??
        readTheme());

  const choose = (theme: Theme, storageKey: string | null) => {
    hasUnsavedTheme.current = true;
    applyTheme(theme);
    saveTheme(theme, storageKey);
    notify?.();
  };

  /** Pone el tema de arranque y sigue a los demás. */
  const follow = (
    storageKey: string | null,
    defaultTheme: Theme | undefined,
    onStoreChange: () => void,
  ) => {
    notify = onStoreChange;
    const chosen = readChosenTheme(storageKey);
    if (chosen) {
      choose(chosen, storageKey);
    } else {
      if (defaultTheme && !readDomTheme()) applyTheme(defaultTheme);
      markUnchosen();
    }

    // Los avisos solo dicen que algo ha cambiado: se mira el valor vivo, no el
    // que traen, que puede ser viejo. `MutationObserver` entrega por lotes, y
    // seguir un valor viejo de otra pestaña sería deshacer lo que este
    // interruptor acaba de guardar.
    const stopDom = subscribeDomTheme(() => {
      const theme = readDomTheme();
      if (!theme) markUnchosen();
      else if (hasUnsavedTheme.current || theme !== unchosenTheme) {
        saveTheme(theme, storageKey);
      }
      onStoreChange();
    });
    const stopSystem = subscribeSystemTheme(onStoreChange);
    const onStorage = (e: StorageEvent) => {
      const theme = e.key === storageKey ? readStoredTheme(storageKey) : null;
      if (theme) choose(theme, storageKey);
    };
    window.addEventListener("storage", onStorage);

    return () => {
      stopDom();
      stopSystem();
      window.removeEventListener("storage", onStorage);
    };
  };

  return { get, choose, follow };
}

/** Con `theme` decide el padre: no se sigue a nadie. */
const followNobody = () => () => {};

/**
 * ThemeToggle — un `Switch` que pasa la página de claro a oscuro: encendido es
 * oscuro.
 *
 * Mientras nadie elija un tema enseña el del sistema, y no pone ni guarda nada.
 * Al usarlo pone `data-theme` en `<html>` y lo guarda en `localStorage`; lo
 * guardado decide la próxima vez que se abra la página. Con `defaultTheme`, la
 * página arranca en ese tema y no en el del sistema.
 *
 * Una vez montado manda el último cambio, lo haga él, `useTheme`, otra pestaña o
 * tu código: lo sigue y lo guarda. Si se quita `data-theme`, vuelve al sistema.
 *
 * Si el tema lo llevas tú u otra librería, pásale `theme` y `onThemeChange`: el
 * interruptor solo avisa, y ni cambia la página ni guarda nada.
 *
 * El servidor no sabe qué tema hay: pinta `defaultTheme` (`"dark"` si no lo
 * pones), y el interruptor toma el de verdad justo después de hidratar. Para que
 * la página salga ya con el guardado, pon en el `<head>` el script del README.
 *
 * @example
 * <ThemeToggle />
 * <ThemeToggle defaultTheme="dark" label={(t) => t === "dark" ? "🌙" : "☀️"} />
 *
 * @example
 * // Con next-themes, que guarda y cambia la página por su cuenta:
 * import { useTheme } from "next-themes";
 * const { resolvedTheme, setTheme } = useTheme();
 * <ThemeToggle
 *   theme={resolvedTheme === "light" ? "light" : "dark"}
 *   onThemeChange={setTheme}
 * />
 */
export function ThemeToggle({
  theme: themeProp,
  defaultTheme,
  onThemeChange,
  storageKey = "theme",
  label,
  ref,
  ...rest
}: ThemeToggleProps) {
  const [store] = useState(createThemeStore);
  const follow = useCallback(
    (onStoreChange: () => void) =>
      store.follow(storageKey, defaultTheme, onStoreChange),
    [store, storageKey, defaultTheme],
  );
  const theme = useSyncExternalStore(
    themeProp === undefined ? follow : followNobody,
    () => themeProp ?? store.get(storageKey, defaultTheme),
    () => themeProp ?? defaultTheme ?? "dark",
  );
  const { value: current, setValue: setTheme } = useControllableState<Theme>({
    component: "ThemeToggle",
    prop: "theme",
    value: themeProp,
    derive: () => theme,
    setDerivedValue: (next) => {
      store.choose(next, storageKey);
    },
    onChange: onThemeChange,
  });

  const toggle = useCallback(() => {
    const next: Theme = current === "dark" ? "light" : "dark";
    setTheme(next);
  }, [current, setTheme]);

  const renderedLabel =
    typeof label === "function"
      ? label(current)
      : label !== undefined
        ? label
        : current === "dark"
          ? "Dark"
          : "Light";

  // Permite que el consumer sobreescriba `aria-label` (i18n). Si no pasa
  // nada, default ES. Antes de 1.0.0-beta.3 el hardcoded ganaba al rest
  // por el orden de props, ahora respeta lo que venga.
  const { "aria-label": ariaLabelOverride, ...switchRest } = rest;

  return (
    <Switch
      {...switchRest}
      {...(ref !== undefined ? { ref } : {})}
      aria-label={ariaLabelOverride ?? "Cambiar entre tema claro y oscuro"}
      checked={current === "dark"}
      onChange={toggle}
    >
      {renderedLabel}
    </Switch>
  );
}
