"use client";

import {
  useCallback,
  useRef,
  type Ref,
  type SelectHTMLAttributes,
} from "react";
import { cn } from "@/utils/cn";
import { mergeDescribedBy } from "@/utils/mergeDescribedBy";
import { useA11yWarnInput } from "@/utils/useA11yWarnInput";
import { composeRefs } from "@/components/Slot";

export type NativeSelectState = "default" | "invalid" | "valid";

export interface NativeSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /**
   * `invalid` pinta el borde de error y pone `aria-invalid`; `valid` solo pinta el
   * suyo. Un `aria-invalid` tuyo pinta también el de error.
   */
  state?: NativeSelectState | undefined;
  /**
   * IDs de elementos descriptivos (`Helper`/`ErrorText`) combinados en
   * `aria-describedby`. Acepta un id o lista de ids. Si pasas también
   * `aria-describedby` directo (vía rest), AMBOS se concatenan.
   */
  describedBy?: string | string[] | undefined;
  ref?: Ref<HTMLSelectElement> | undefined;
}

/**
 * NativeSelect — `<select>` nativo estilizado. Pasa `<option>` como children.
 *
 * **Limitación de plataforma**: la apariencia depende de
 * `appearance: none` + un caret SVG inyectado en CSS. Cubre Chrome,
 * Firefox, Safari y Edge modernos (los del browserslist). En motores
 * antiguos sin soporte de `appearance: none` el `<select>` cae al chrome
 * nativo del navegador (caret nativo, sin el icono igoded). El menú de
 * opciones siempre lo pinta el sistema operativo — la librería no
 * intenta reemplazarlo (un combobox custom requeriría un componente
 * separado, fuera del alcance del DS).
 *
 * En desarrollo avisa por consola si el campo no tiene nombre para un lector de
 * pantalla: ponle un `<Label htmlFor>` o `aria-label`.
 *
 * @example
 * <NativeSelect value={country} onChange={(e) => setCountry(e.target.value)}>
 *   <option value="es">España</option>
 *   <option value="mx">México</option>
 *   <option value="ar">Argentina</option>
 * </NativeSelect>
 * <NativeSelect state="invalid" describedBy={errorId}>
 *   <option value="">Selecciona…</option>
 * </NativeSelect>
 */
export function NativeSelect({
  state = "default",
  describedBy,
  "aria-invalid": ariaInvalid = state === "invalid" ? true : undefined,
  className,
  children,
  ref,
  ...rest
}: NativeSelectProps) {
  const { "aria-describedby": ariaDescribedByNative, ...selectRest } = rest;
  const describedByValue = mergeDescribedBy(ariaDescribedByNative, describedBy);

  const internalRef = useRef<HTMLSelectElement>(null);
  useA11yWarnInput(internalRef, "NativeSelect");
  const setRefs = useCallback(
    (el: HTMLSelectElement | null) => composeRefs(internalRef, ref)?.(el),
    [ref],
  );

  return (
    <select
      {...selectRest}
      ref={setRefs}
      className={cn(
        "ig-native-select",
        state === "invalid" && "ig-native-select-invalid",
        state === "valid" && "ig-native-select-valid",
        className,
      )}
      aria-invalid={ariaInvalid}
      aria-describedby={describedByValue}
    >
      {children}
    </select>
  );
}
