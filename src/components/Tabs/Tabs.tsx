"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { useControllableState } from "@/hooks/useControllableState";
import { TabsContext } from "./TabsContext";

export type TabsVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type TabsAppearance = "underline" | "pills";

export type TabsOrientation = "horizontal" | "vertical";

export interface TabsProps extends HTMLAttributes<HTMLDivElement> {
  /** TabsTrigger seleccionado (modo controlado). */
  value?: string | undefined;
  /** TabsTrigger inicial (modo no controlado). */
  defaultValue?: string | undefined;
  /** Callback al cambiar de tab. */
  onValueChange?: ((value: string) => void) | undefined;
  /**
   * Color de la pestaña elegida. Sin él, el de `secondary`; en píldoras, solo en
   * el texto: el relleno es neutro.
   */
  variant?: TabsVariant | undefined;
  /** La elegida, con una línea (por defecto) o, en `"pills"`, con relleno. */
  appearance?: TabsAppearance | undefined;
  /** En `"vertical"`, la lista va al lado del panel y se recorre con ↑ y ↓. */
  orientation?: TabsOrientation | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Tabs — wrapper que provee contexto a `TabsList`+`TabsTrigger`+`TabsContent`.
 *
 * Soporta controlled (`value`+`onValueChange`) y uncontrolled (`defaultValue`).
 * `TabsTrigger` es un `<button role="tab">` y `TabsContent` un `<div role="tabpanel">`
 * conectados por `aria-controls`/`aria-labelledby`. Keyboard nav con flechas
 * (←→ horizontal, ↑↓ vertical) + Home/End.
 *
 * **Auto-selección del primer TabsTrigger desde `1.0.0-beta.3`**: si el consumer no
 * pasa ni `value` ni `defaultValue`, el primer `TabsTrigger` que se monte sin estar
 * deshabilitado queda seleccionado automáticamente (si lo están todos, el primero).
 * Antes el tablist se quedaba sin tab stop (todos los `tabIndex=-1`), inaccesible
 * por teclado.
 *
 * @example
 * <Tabs defaultValue="perfil">
 *   <TabsList aria-label="Cuenta">
 *     <TabsTrigger value="perfil">Perfil</TabsTrigger>
 *     <TabsTrigger value="seguridad">Seguridad</TabsTrigger>
 *   </TabsList>
 *   <TabsContent value="perfil">Datos personales</TabsContent>
 *   <TabsContent value="seguridad" keepMounted>Contraseña y 2FA</TabsContent>
 * </Tabs>
 */
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  variant,
  appearance = "underline",
  orientation = "horizontal",
  className,
  children,
  ref,
  ...rest
}: TabsProps) {
  const baseId = useId();
  const {
    value: selected,
    setValue: setSelectedRaw,
    isControlled,
  } = useControllableState<string>({
    component: "Tabs",
    prop: "value",
    value,
    defaultValue: defaultValue ?? "",
    onChange: onValueChange,
  });

  // Setter expuesto a `TabsTrigger` (vía context). Es acción del usuario, dispara
  // onValueChange. El auto-select interno y el fallback de defaultValue
  // inválido usan el mismo `setSelectedRaw` con `{ silent: true }` para
  // NO filtrar al consumer.
  const setSelected = useCallback(
    (next: string) => {
      setSelectedRaw(next);
    },
    [setSelectedRaw],
  );

  // Registro de Tabs montados como state (no ref) desde beta.22 / H-26:
  // el render necesita leer el registry para calcular `selectedExists` y
  // `fallback`, y leer un ref durante render dispara la regla react-hooks/refs
  // y puede entregar un snapshot stale.
  //
  // Resuelve dos casos edge sin pisar la intención del consumer:
  //  (a) `<Tabs>` sin `defaultValue`/`value` → `fallback` se auto-selecciona
  //      (el `internal` arrancó como "").
  //  (b) `<Tabs defaultValue="missing">` → tras montar TODOS los Tabs, si
  //      el internal actual no matchea ninguno, se cae a `fallback` +
  //      console.warn dev-only. Lo hacemos en un useEffect independiente,
  //      no dentro del register, para que NO se dispare durante la fase
  //      de registro tab-a-tab. En modo controlled: warning sin
  //      auto-corregir + fallback de tabIndex en TabsTrigger.tsx (H-26).
  //
  // En orden de montaje, el `value` de cada uno y si está deshabilitado.
  const [registered, setRegistered] = useState<ReadonlyMap<string, boolean>>(new Map());
  const warnedRef = useRef(false);

  // `register` y `unregister` con identidad estable; usan el setter functional
  // del state para evitar closure stale.
  const register = useCallback((tabValue: string, isDisabled: boolean) => {
    setRegistered((prev) => new Map(prev).set(tabValue, isDisabled));
  }, []);
  const unregister = useCallback((tabValue: string) => {
    setRegistered((prev) => new Map([...prev].filter(([v]) => v !== tabValue)));
  }, []);

  // El primero que no esté deshabilitado o, si lo están todos, el primero.
  const values = [...registered.keys()];
  const fallback = values.find((v) => !registered.get(v)) ?? values[0];

  // Caso (a): auto-select inmediato de `fallback` cuando el consumer no pasa
  // value/defaultValue. Silent: NO dispara onValueChange — el auto-select no
  // es acción del usuario.
  //
  // Codex P2 sobre commit antiguo: este auto-select corría en
  // `useEffect` (post-paint). En render inicial sin defaultValue,
  // el primer frame pintaba con `selected === ""` (sin tab activo,
  // sin tab stop, sin panel content) y el segundo frame ya tenía el
  // primer TabsTrigger seleccionado — flash visual y transient state
  // inaccesible. `useIsoLayoutEffect` ejecuta el efecto pre-paint
  // en cliente (no-op síncrono en SSR), eliminando el flash sin
  // romper SSR-safety.
  const didAutoSelectRef = useRef(false);
  useIsoLayoutEffect(() => {
    if (didAutoSelectRef.current) return;
    if (isControlled) return;
    if (selected !== "") return;
    if (fallback === undefined) return;
    didAutoSelectRef.current = true;
    setSelectedRaw(fallback, { silent: true });
  }, [fallback, isControlled, selected, setSelectedRaw]);

  // Caso (b): validación post-mount para defaultValue/value inválido.
  // Si el effective no matchea ningún TabsTrigger montado, se cae a `fallback`
  // (silent — no es acción del usuario) y warn dev-only.
  useEffect(() => {
    if (fallback === undefined) return;
    if (selected === "") return; // caso (a) ya cubierto arriba
    if (registered.has(selected)) return;
    if (!warnedRef.current && import.meta.env.DEV) {
      warnedRef.current = true;
      const propName = isControlled ? "value" : "defaultValue";
      const action = isControlled
        ? `El tablist queda sin tab stop accesible. "${fallback}" entra en modo fallback con tabIndex=0 para mantener el tablist navegable; pasa un value que matchee un TabsTrigger para restaurar aria-selected correcto.`
        : `Cayendo a "${fallback}". Pasa un defaultValue que coincida con el value de un TabsTrigger.`;
      console.warn(
        `[reactigoded] <Tabs ${propName}="${selected}"> no matchea ningún <TabsTrigger>. ${action}`,
      );
    }
    if (!isControlled) {
      setSelectedRaw(fallback, { silent: true });
    }
  }, [registered, fallback, selected, isControlled, setSelectedRaw]);

  // H-26: en modo controlled con `value` inválido, el componente NO
  // auto-corrige (warn pero no toca el state). Sin un fallback de
  // tabIndex, TODOS los TabsTrigger tendrían tabIndex=-1 y el tablist quedaría
  // inaccesible por teclado. Calculamos en cada render si el `selected`
  // actual matchea algún TabsTrigger montado; si no, TabsTrigger.tsx aplica
  // tabIndex=0 a `fallback`.
  const selectedExists = registered.has(selected);

  const ctxValue = useMemo(
    () => ({
      selected,
      setSelected,
      baseId,
      orientation,
      register,
      unregister,
      selectedExists,
      fallback,
    }),
    [
      selected,
      setSelected,
      baseId,
      orientation,
      register,
      unregister,
      selectedExists,
      fallback,
    ],
  );

  return (
    <TabsContext.Provider value={ctxValue}>
      <div
        {...rest}
        ref={ref}
        className={cn(
          "ig-tabs",
          variant && `ig-tabs-${variant}`,
          appearance === "pills" && "ig-tabs-pills",
          orientation === "vertical" && "ig-tabs-vertical",
          className,
        )}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}
