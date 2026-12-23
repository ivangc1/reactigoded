"use client";

import { useCallback, useRef, useState } from "react";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";

interface BaseOptions<T> {
  /**
   * El componente y la prop, para el aviso de desarrollo: `"Tabs"` y
   * `"value"`. Los demás nombres salen de ahí: `onValueChange` y
   * `defaultValue`.
   */
  component: string;
  prop: string;
  /** Valor que manda el padre. Con `undefined`, el valor es del componente. */
  value?: T | undefined;
  /** Se llama al cambiar el valor, lo mande quien lo mande. */
  onChange?: ((value: T) => void) | undefined;
}

interface InternalOptions<T> extends BaseOptions<T> {
  /** Valor inicial cuando el padre no manda. */
  defaultValue?: T | undefined;
  derive?: never;
  setDerivedValue?: never;
}

interface DerivedOptions<T> extends BaseOptions<T> {
  /**
   * El valor cuando el padre no manda, leído en cada pintado de donde viva (un
   * store, por ejemplo). No escribe nada.
   */
  derive: () => T;
  /** Lo guarda donde `derive` lo lee, y hace que React vuelva a pintar. */
  setDerivedValue: (next: T) => void;
  defaultValue?: never;
}

export type UseControllableStateOptions<T> =
  | InternalOptions<T>
  | DerivedOptions<T>;

export interface UseControllableStateReturn<T> {
  value: T;
  /**
   * Cambia el valor o, si manda el padre, solo se lo pide. Acepta una función,
   * como `useState`. Con `silent` no llama a `onChange`: para lo que no ha
   * hecho nadie, como elegir la primera pestaña al montar.
   */
  setValue: (
    action: T | ((prev: T) => T),
    options?: { silent?: boolean | undefined },
  ) => void;
  isControlled: boolean;
}

/**
 * Estado que puede llevar el componente (`defaultValue`) o su padre (`value`).
 *
 * `setValue` no cambia de identidad: se puede meter en un contexto.
 *
 * @example
 * const { value, setValue } = useControllableState({
 *   component: "Tabs",
 *   prop: "value",
 *   value: valueProp,
 *   defaultValue,
 *   onChange: onValueChange,
 * });
 *
 * @internal
 */
export function useControllableState<T>(
  options: UseControllableStateOptions<T>,
): UseControllableStateReturn<T> {
  const { component, prop, value: controlledValue, onChange } = options;
  const { derive, setDerivedValue } = options;
  const isControlled = controlledValue !== undefined;

  const [internalValue, setInternalValue] = useState<T>(() =>
    derive ? derive() : (options.defaultValue as T),
  );
  const value = isControlled
    ? controlledValue
    : derive
      ? derive()
      : internalValue;

  // Lo último pintado, para que `setValue` no cambie de identidad. `value` se
  // adelanta en cada cambio propio: dos `setValue((n) => n + 1)` seguidos suman
  // dos. Si manda el padre no se adelanta, porque puede decir que no.
  const latest = useRef({ value, isControlled, onChange, setDerivedValue });
  useIsoLayoutEffect(() => {
    latest.current = { value, isControlled, onChange, setDerivedValue };
  });

  const warnedRef = useRef(false);
  const setValue = useCallback<UseControllableStateReturn<T>["setValue"]>(
    (action, setOptions) => {
      const now = latest.current;
      const next =
        typeof action === "function"
          ? (action as (prev: T) => T)(now.value)
          : action;
      if (!now.isControlled) {
        now.value = next;
        if (now.setDerivedValue) now.setDerivedValue(next);
        else setInternalValue(next);
      }
      if (setOptions?.silent) return;
      now.onChange?.(next);

      // Se avisa cuando alguien intenta cambiarlo y no antes: un `value` sin
      // aviso de cambio es normal en lo que solo se mira, o en lo que se maneja
      // desde fuera.
      if (!import.meta.env.DEV || warnedRef.current) return;
      if (!now.isControlled || now.onChange) return;
      warnedRef.current = true;
      const name = prop.charAt(0).toUpperCase() + prop.slice(1);
      console.warn(
        `[reactigoded] <${component} ${prop}> no ha cambiado: falta \`on${name}Change\` ` +
          `para guardar el valor nuevo. Si no necesitas llevarlo tú, usa \`default${name}\`.`,
      );
    },
    [component, prop],
  );

  return { value, setValue, isControlled };
}
