import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { mergeDescribedBy } from "@/utils/mergeDescribedBy";

export type SwitchVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  /** Color del switch cuando está activo. */
  variant?: SwitchVariant | undefined;
  /** Etiqueta visible junto al switch. */
  children?: ReactNode | undefined;
  /**
   * Ids extra para `aria-describedby`. Pasar string para un único id o
   * array para varios. Se concatenan con cualquier `aria-describedby`
   * que el consumer pase por rest. Patrón canónico del DS para enlazar
   * `Helper` / `ErrorText` / live-regions con tecnologías asistivas.
   */
  describedBy?: string | string[] | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * Switch — un interruptor que se nota al momento. Por dentro es un
 * `<input type="checkbox" role="switch">` dentro de su `<label>`, así que va con
 * los formularios como cualquier casilla: `name`, `checked` o `defaultChecked`,
 * `onChange` y `ref` son los del `<input>`.
 *
 * Para «algunos sí y otros no» usa `Checkbox` con `indeterminate`: un
 * interruptor solo está encendido o apagado. Con `aria-invalid` se pinta como un
 * error.
 *
 * @example
 * <Switch defaultChecked>Recibir notificaciones</Switch>
 * <Switch checked={on} onChange={(e) => setOn(e.target.checked)}>
 *   Modo experimental
 * </Switch>
 *
 * @server-safe
 */
export function Switch({
  variant = "brand",
  className,
  children,
  ref,
  disabled,
  describedBy,
  ...rest
}: SwitchProps) {
  const { "aria-describedby": ariaDescribedByNative, ...inputRest } = rest;
  const describedByValue = mergeDescribedBy(
    ariaDescribedByNative,
    describedBy,
  );
  return (
    <label
      className={cn("ig-switch", `ig-switch-${variant}`, className)}
      data-disabled={disabled ? "true" : undefined}
    >
      <input
        {...inputRest}
        ref={ref}
        type="checkbox"
        // «ARIA in HTML» no deja poner `aria-checked` aquí: el estado lo da el `<input>`.
        // eslint-disable-next-line jsx-a11y/role-has-required-aria-props
        role="switch"
        disabled={disabled}
        aria-describedby={describedByValue}
      />
      <span className="ig-switch-track" aria-hidden="true" />
      {children !== undefined && <span>{children}</span>}
    </label>
  );
}
