import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";

export type SwitchVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  /** Color cuando está encendido. Por defecto, `"brand"`. */
  variant?: SwitchVariant | undefined;
  /** El texto de al lado, que es también su nombre. */
  children?: ReactNode | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * Switch — un interruptor que se nota al momento. Por dentro es un
 * `<input type="checkbox" role="switch">` dentro de su `<label>`, así que va con
 * los formularios como cualquier casilla: `name`, `checked` o `defaultChecked`,
 * `onChange` y `ref` son los del `<input>`. `className`, `style` y `hidden` van al
 * `<label>`.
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
  style,
  hidden,
  children,
  ref,
  ...rest
}: SwitchProps) {
  return (
    <label className={cn("ig-switch", `ig-tone-${variant}`, className)} style={style} hidden={hidden}>
      <input
        {...rest}
        ref={ref}
        type="checkbox"
        // «ARIA in HTML» no deja poner `aria-checked` aquí: el estado lo da el `<input>`.
        // eslint-disable-next-line jsx-a11y/role-has-required-aria-props
        role="switch"
      />
      <span className="ig-switch-track" aria-hidden="true" />
      {hasContent(children) && <span>{children}</span>}
    </label>
  );
}
