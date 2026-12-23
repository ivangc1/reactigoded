import type { InputHTMLAttributes, ReactNode, Ref } from "react";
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
  /** Color cuando está marcado. Por defecto, `"brand"`. */
  variant?: RadioVariant | undefined;
  /** El texto de al lado, que es también su nombre. */
  children?: ReactNode | undefined;
  ref?: Ref<HTMLInputElement> | undefined;
}

/**
 * Radio — un `<input type="radio">` dentro de su `<label>`. Los del mismo `name`
 * forman un grupo: se elige uno, y las flechas van de uno a otro.
 *
 * `className` y `style` van al `<label>`; lo demás, al `<input>`. El error de un
 * grupo va en el grupo, no en cada radio: `<div role="radiogroup" aria-invalid>`.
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
  style,
  children,
  ref,
  ...rest
}: RadioProps) {
  return (
    <label className={cn("ig-radio", `ig-radio-${variant}`, className)} style={style}>
      <input {...rest} ref={ref} type="radio" />
      <span className="ig-radio-mark" aria-hidden="true" />
      {children !== undefined && <span>{children}</span>}
    </label>
  );
}
