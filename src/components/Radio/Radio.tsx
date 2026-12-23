import type { InputHTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export type RadioVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface RadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  /** Color del punto cuando está seleccionado. */
  variant?: RadioVariant | undefined;
  /** Etiqueta visible junto al radio. */
  children?: React.ReactNode | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * Radio — `<input type="radio">` con punto visual personalizado.
 * Recuerda agrupar varios con el mismo `name`.
 *
 * El error de un grupo va en el grupo, no en cada radio:
 * `<div role="radiogroup" aria-invalid>`.
 *
 * @example
 * <Radio name="plan" value="free" defaultChecked>Free</Radio>
 * <Radio name="plan" value="pro" variant="success">Pro</Radio>
 * <Radio name="plan" value="enterprise" disabled>Enterprise</Radio>
  *
 * @server-safe
 */
export function Radio({
  variant = "brand",
  className,
  children,
  ref,
  disabled,
  ...rest
}: RadioProps) {
  return (
    <label
      className={cn("ig-radio", `ig-radio-${variant}`, className)}
      data-disabled={disabled ? "true" : undefined}
    >
      <input
        {...rest}
        ref={ref}
        type="radio"
        disabled={disabled}
      />
      <span className="ig-radio-mark" aria-hidden="true" />
      {children !== undefined && <span>{children}</span>}
    </label>
  );
}
