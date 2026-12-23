"use client";

import type { ButtonHTMLAttributes, KeyboardEvent, Ref } from "react";
import { cn } from "@/utils/cn";
import { arrowKey } from "@/utils/arrowKey";
import { isShortcut } from "@/utils/isShortcut";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { useTabs } from "./TabsContext";

export interface TabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Identificador único del tab. Debe coincidir con el `value` del `TabsContent` correspondiente. */
  value: string;
  /**
   * No se puede seleccionar. Lleva `aria-disabled` y no el `disabled` nativo:
   * recibe el foco con las flechas, para que se sepa que existe.
   */
  disabled?: boolean | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * TabsTrigger — botón `role="tab"` dentro de `TabsList`. Incluye `aria-selected`,
 * `aria-controls` (sólo el activo: es el único cuyo panel existe siempre) y
 * roving tabindex (sólo el activo es focuseable directamente).
 *
 * Keyboard:
 *   - ←/→ (horizontal) o ↑/↓ (vertical): mueve foco al sibling y lo activa.
 *   - Home/End: lo mismo con el primero y el último.
 *   - Si es una deshabilitada, solo mueven el foco.
 */
export function TabsTrigger({
  value,
  className,
  children,
  disabled,
  "aria-disabled": ariaDisabled,
  onKeyDown,
  ref,
  ...rest
}: TabsTriggerProps) {
  const {
    selected,
    setSelected,
    baseId,
    orientation,
    register,
    unregister,
    selectedExists,
    fallback,
  } = useTabs();
  const isActive = selected === value;
  const isDisabled = disabled || ariaDisabled === true || ariaDisabled === "true";
  const tabId = `${baseId}-tab-${value}`;
  const panelId = `${baseId}-panel-${value}`;
  // H-26: si el `selected` del Tabs no matchea ningún TabsTrigger montado
  // (controlled con value inválido), el primero que no esté deshabilitado entra
  // en modo fallback con tabIndex=0 para mantener el tablist accesible
  // por teclado. Sin esto, todos los Tabs tendrían tabIndex=-1 y el
  // tablist quedaría sin tab stop. NO afecta a aria-selected (sigue
  // false en todos), solo al tab stop.
  const isFallback = !selectedExists && value === fallback;

  // Registra este TabsTrigger al montar: de ahí sale la selección inicial
  // cuando el consumer omite `value` y `defaultValue`. Usamos
  // useLayoutEffect (en cliente) para que el register corra ANTES del
  // primer paint y se evite el flicker "ningún tab activo" en el primer
  // frame visible. En SSR cae a noop (no hay paint que proteger).
  // Son dos efectos para que no pierda su puesto al cambiar `isDisabled`.
  useIsoLayoutEffect(() => {
    register(value, isDisabled);
  }, [register, value, isDisabled]);
  useIsoLayoutEffect(() => () => {
    unregister(value);
  }, [unregister, value]);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || isShortcut(e)) return;

    const next = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
    const prev = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";

    // Buscamos el tablist por role en lugar de parentElement para que
    // el componente sobreviva a wrappers intermedios (ej. un <span>
    // decorativo entre TabsList y TabsTrigger que un consumer pueda introducir).
    const tablist = e.currentTarget.closest('[role="tablist"]');
    if (!tablist) return;
    // La lista es una sola parada: desde una deshabilitada, Tab sigue como si
    // el foco estuviera en la seleccionada.
    if (e.key === "Tab") {
      tablist.querySelector<HTMLButtonElement>('[role="tab"][tabindex="0"]')?.focus();
      return;
    }
    const tabs = Array.from(
      tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    );
    const idx = tabs.indexOf(e.currentTarget);
    if (idx === -1) return;

    const key = arrowKey(e);
    let target: HTMLButtonElement | undefined;
    if (key === next) target = tabs[(idx + 1) % tabs.length];
    else if (key === prev)
      target = tabs[(idx - 1 + tabs.length) % tabs.length];
    else if (key === "Home") target = tabs[0];
    else if (key === "End") target = tabs[tabs.length - 1];
    else return;

    e.preventDefault();
    target?.focus();
    // También si ya es la seleccionada: con un padre que tarda en cambiar
    // `value`, es la forma de volver a ella.
    if (target?.matches(':not([aria-disabled="true"])')) target.click();
  };

  return (
    <button
      {...rest}
      ref={ref}
      role="tab"
      type="button"
      id={tabId}
      aria-selected={isActive}
      aria-controls={isActive ? panelId : undefined}
      aria-disabled={isDisabled || ariaDisabled}
      tabIndex={isActive || isFallback ? 0 : -1}
      className={cn("ig-tabs-trigger", isActive && "ig-tabs-trigger-active", className)}
      onClick={(e) => {
        if (isDisabled) return;
        rest.onClick?.(e);
        if (!e.defaultPrevented) setSelected(value);
      }}
      onKeyDown={handleKeyDown}
    >
      {children}
    </button>
  );
}
