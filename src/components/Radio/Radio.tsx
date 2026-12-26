import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";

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
 * El grupo se titula con un `<legend>` en un `<fieldset>`. El error va en el grupo,
 * no en cada radio: `role="radiogroup"` y `aria-invalid` en el `<fieldset>`, con el
 * `id` del mensaje en `aria-describedby`.
 *
 * `className`, `style` y `hidden` van al `<label>`; lo demás, al `<input>`.
 *
 * @example
 * <fieldset className="ig-m-0 ig-p-0 ig-border-0">
 *   <legend className="ig-label">Plan</legend>
 *   <Radio name="plan" checked={plan === "gratis"} onChange={() => setPlan("gratis")}>
 *     Gratis
 *   </Radio>
 *   <Radio name="plan" checked={plan === "pro"} onChange={() => setPlan("pro")}>
 *     Pro
 *   </Radio>
 * </fieldset>
 *
 * @server-safe
 */
export function Radio({
  variant = "brand",
  className,
  style,
  hidden,
  children,
  ref,
  ...rest
}: RadioProps) {
  return (
    <label className={cn("ig-radio", `ig-tone-${variant}`, className)} style={style} hidden={hidden}>
      <input {...rest} ref={ref} type="radio" />
      <span className="ig-radio-mark" aria-hidden="true" />
      {hasContent(children) && <span>{children}</span>}
    </label>
  );
}
