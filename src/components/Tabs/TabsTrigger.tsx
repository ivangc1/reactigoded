"use client";

import { useCallback, useRef, type ButtonHTMLAttributes, type KeyboardEvent, type Ref } from "react";
import { cn } from "@/utils/cn";
import { arrowKey } from "@/utils/arrowKey";
import { idPart } from "@/utils/idPart";
import { isHidden } from "@/utils/isHidden";
import { isShortcut } from "@/utils/isShortcut";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { composeRefs, swallow } from "@/components/Slot";
import { useTabs } from "./TabsContext";

export interface TabsTriggerProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "id" | "role" | "type" | "tabIndex" | "aria-selected" | "aria-controls"
  > {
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
 * roving tabindex (con Tab se llega sólo al activo o, si no se ve, al primero que
 * se ve).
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
  const { selected, setSelected, baseId, orientation, register, tabStop } = useTabs();
  const isActive = selected === value;
  const isDisabled = disabled || ariaDisabled === true || ariaDisabled === "true";
  const tabId = `${baseId}-tab-${idPart(value)}`;
  const panelId = `${baseId}-panel-${idPart(value)}`;
  const nodeRef = useRef<HTMLButtonElement>(null);
  const setRefs = useCallback(
    (node: HTMLButtonElement | null) => composeRefs(nodeRef, ref)?.(node),
    [ref],
  );

  // Son dos efectos para que solo se borre al desmontarse.
  useIsoLayoutEffect(() => {
    const node = nodeRef.current;
    if (node) register(node, { node, value, disabled: isDisabled });
  }, [register, value, isDisabled]);
  useIsoLayoutEffect(() => {
    const node = nodeRef.current;
    return () => {
      if (node) register(node, null);
    };
  }, [register]);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || isShortcut(e)) return;

    const next = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
    const prev = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";

    // Puede haber algo entre medias: un `<span>` del usuario.
    const tablist = e.currentTarget.closest('[role="tablist"]');
    if (!tablist) return;
    // La lista es una sola parada: desde una deshabilitada, Tab sigue como si
    // el foco estuviera en la seleccionada.
    if (e.key === "Tab") {
      tablist.querySelector<HTMLButtonElement>('[role="tab"][tabindex="0"]')?.focus();
      return;
    }
    // A las que no se ven no puede ir el foco: las flechas no pasarían de ahí, y las elegirían.
    const tabs = Array.from(
      tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ).filter((tab) => !isHidden(tab, tablist));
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
      ref={setRefs}
      role="tab"
      type="button"
      id={tabId}
      aria-selected={isActive}
      aria-controls={isActive ? panelId : undefined}
      aria-disabled={isDisabled || ariaDisabled}
      tabIndex={value === tabStop ? 0 : -1}
      className={cn("ig-tabs-trigger", isActive && "ig-tabs-trigger-active", className)}
      onClickCapture={isDisabled ? swallow : rest.onClickCapture}
      onClick={(e) => {
        rest.onClick?.(e);
        if (!e.defaultPrevented) setSelected(value);
      }}
      onKeyDown={handleKeyDown}
    >
      {children}
    </button>
  );
}
