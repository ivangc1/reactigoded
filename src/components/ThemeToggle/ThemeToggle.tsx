"use client";

import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type Ref,
} from "react";
import { Switch, type SwitchProps } from "@/components/Switch";
import { useControllableState } from "@/hooks/useControllableState";
import { hasUnsavedTheme, type Theme } from "@/hooks/useTheme";

export interface ThemeToggleProps
  extends Omit<SwitchProps, "checked" | "defaultChecked" | "onChange" | "ref"> {
  /**
   * El tema, si lo llevas tú. El interruptor entonces solo avisa con
   * `onThemeChange`: ni cambia la página ni guarda nada.
   */
  theme?: Theme | undefined;
  /**
   * Tema inicial (modo no controlado) si no hay ninguno guardado ni puesto en
   * `<html>`. Por defecto, `"dark"`.
   */
  defaultTheme?: Theme | undefined;
  /**
   * Se llama cuando el usuario cambia el tema con el interruptor, no cuando
   * cambia desde fuera (`useTheme`, otra pestaña).
   */
  onThemeChange?: ((theme: Theme) => void) | undefined;
  /** Clave de localStorage donde se persiste el tema. `null` desactiva la persistencia. */
  storageKey?: string | null | undefined;
  /**
   * Etiqueta del switch. Por defecto muestra "Dark" / "Light" según el modo.
   * Si se proporciona como string fija, se usa siempre; si es función, recibe
   * el tema actual y devuelve el nodo a renderizar.
   */
  label?: React.ReactNode | ((theme: Theme) => React.ReactNode) | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

const DEFAULT_STORAGE_KEY = "theme";

function readStoredTheme(storageKey: string | null): Theme | null {
  if (!storageKey || typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(storageKey);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

function readDomTheme(): Theme | null {
  if (typeof document === "undefined") return null;
  const v = document.documentElement.getAttribute("data-theme");
  return v === "light" || v === "dark" ? v : null;
}

/**
 * El tema con el que arranca un interruptor. Gana lo guardado, porque el
 * atributo puede ser solo el que traía el HTML; salvo que lo haya puesto
 * `useTheme` en esta página y siga sin guardar: ese es el último cambio.
 */
function readInitialTheme(storageKey: string | null): Theme | null {
  const dom = readDomTheme();
  if (dom && hasUnsavedTheme.current) return dom;
  return readStoredTheme(storageKey) ?? dom;
}

/**
 * Pone el tema en `<html>` y lo guarda. Escribe solo lo que cambia:
 * `setAttribute` avisa a quien observe el atributo aunque el valor sea el mismo.
 */
function applyTheme(theme: Theme, storageKey: string | null): void {
  if (readDomTheme() !== theme) {
    document.documentElement.setAttribute("data-theme", theme);
  }
  if (!storageKey) return;
  let saved = true;
  try {
    if (readStoredTheme(storageKey) !== theme) {
      window.localStorage.setItem(storageKey, theme);
    }
  } catch {
    // Modo privado o sin espacio: el tema queda puesto, pero sin guardar.
    saved = false;
  }
  hasUnsavedTheme.current = !saved;
}

/**
 * El tema de un `ThemeToggle` sin controlar, como store externo: el de arranque
 * y, una vez montado, el del último que escriba. Es `null` mientras nadie haya
 * puesto ninguno; entonces vale `defaultTheme`.
 */
function createThemeStore(theme: Theme | null) {
  let notify = () => {};

  const set = (next: Theme, storageKey: string | null) => {
    applyTheme(next, storageKey);
    theme = next;
    notify();
  };

  /** Sigue a los demás: otra pestaña o quien ponga el atributo. */
  const follow = (storageKey: string | null, onStoreChange: () => void) => {
    notify = onStoreChange;
    // Se relee: desde el render ha podido escribir otro (el efecto de montaje
    // de un hermano, por ejemplo).
    const initial = readInitialTheme(storageKey) ?? theme;
    if (initial) set(initial, storageKey);

    // Los dos avisos solo dicen que algo ha cambiado: se mira el valor vivo, no
    // el que traen, que puede ser viejo. `MutationObserver` entrega por lotes, y
    // entre ellos van las escrituras de este interruptor; y seguir un valor
    // viejo de otra pestaña sería deshacer lo que acaba de guardar. Lo que no es
    // un tema, o se ha borrado, no cambia nada.
    const observer = new MutationObserver(() => {
      const next = readDomTheme();
      if (next) set(next, storageKey);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const onStorage = (e: StorageEvent) => {
      const next = e.key === storageKey ? readStoredTheme(storageKey) : null;
      if (next) set(next, storageKey);
    };
    window.addEventListener("storage", onStorage);

    return () => {
      observer.disconnect();
      window.removeEventListener("storage", onStorage);
    };
  };

  return { get: () => theme, set, follow };
}

/** En modo controlado decide el padre: no se sigue a nadie. */
const followNobody = () => () => {};

/**
 * ThemeToggle — toggle de tema light/dark sobre el `Switch` del design system.
 *
 * SSR-safe: en el servidor renderiza `defaultTheme` (`"dark"` por omisión) y el
 * primer render de cliente es IDÉNTICO, porque tanto `localStorage` como
 * `<html data-theme>` se leen vía `useSyncExternalStore` con snapshot de
 * servidor estable. El valor real se aplica en el commit siguiente a la
 * hidratación. Persiste en `localStorage` bajo `storageKey` (default
 * `"theme"`) y aplica el atributo `data-theme` a `<html>`.
 *
 * Si el tema lo llevas tú u otra librería, pásale `theme` y `onThemeChange`: el
 * interruptor solo avisa, y ni cambia la página ni guarda nada.
 *
 * Sin controlar, el tema guardado solo decide al arrancar la página. Después
 * manda el último cambio: un clic, `useTheme`, otra pestaña o cualquiera que
 * escriba el atributo. El interruptor lo sigue y, con `storageKey`, lo guarda.
 *
 * Si la app necesita evitar el flash de tema incorrecto durante hidratación,
 * inyecta en el `<head>` un script que aplique `data-theme` antes del paint.
 * Ese script y este componente NO se pisan: al montarse lee el DOM y el storage
 * vivos, así que un tema ya aplicado por el script gana al default.
 * Consecuencia asumida: si el script resolvió un tema distinto del
 * default, el control puede mostrar el estado anterior durante un frame — los
 * colores de la página ya son correctos desde el primer paint.
 *
 * @example
 * <ThemeToggle />
 * <ThemeToggle defaultTheme="dark" label={(t) => t === "dark" ? "🌙" : "☀️"} />
 *
 * @example
 * // Con next-themes, que guarda y cambia la página por su cuenta:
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
  storageKey = DEFAULT_STORAGE_KEY,
  label,
  ref,
  ...rest
}: ThemeToggleProps) {
  const isControlled = themeProp !== undefined;
  const fallback = defaultTheme ?? "dark";
  const [store] = useState(() =>
    createThemeStore(readInitialTheme(storageKey)),
  );
  const follow = useCallback(
    (onStoreChange: () => void) => store.follow(storageKey, onStoreChange),
    [store, storageKey],
  );
  // El servidor no conoce ni lo guardado ni la página: pinta `fallback`, y el
  // render de hidratación también. El tema real llega en el commit siguiente.
  const theme = useSyncExternalStore(
    isControlled ? followNobody : follow,
    () => store.get() ?? fallback,
    () => fallback,
  );
  const { value: current, setValue: setTheme } = useControllableState<Theme>({
    component: "ThemeToggle",
    prop: "theme",
    value: themeProp,
    derive: () => theme,
    setDerivedValue: (next) => {
      store.set(next, storageKey);
    },
    onChange: onThemeChange,
  });

  // `defaultTheme`, si nadie ha puesto ninguno. Se lee del store y no de
  // `current`, que en la hidratación es el del servidor y pisaría el del script
  // anti-flash y lo guardado.
  useEffect(() => {
    if (!isControlled) applyTheme(store.get() ?? fallback, storageKey);
  }, [store, isControlled, fallback, storageKey]);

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
