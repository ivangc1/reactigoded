import type { LabelHTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** Pinta un asterisco. Es solo la marca: pon también `required` en el campo. */
  required?: boolean | undefined;
  ref?: Ref<HTMLLabelElement> | undefined;
}

/**
 * Label — la etiqueta de un campo. En `htmlFor` va el `id` del campo.
 *
 * Un grupo de radios o de casillas se titula con un `<legend>` de la misma clase, en
 * un `<fieldset>`.
 *
 * @example
 * <Label htmlFor="email" required>Email</Label>
 * <Input id="email" type="email" required />
 *
 * @example
 * <fieldset className="ig-m-0 ig-p-0 ig-border-0">
 *   <legend className="ig-label">Avisos</legend>
 *   <Checkbox name="avisos" value="email">Por email</Checkbox>
 *   <Checkbox name="avisos" value="sms">Por SMS</Checkbox>
 * </fieldset>
 *
 * @server-safe
 */
export function Label({
  required = false,
  className,
  children,
  ref,
  ...rest
}: LabelProps) {
  return (
    <label
      ref={ref}
      className={cn("ig-label", required && "ig-label-required", className)}
      {...rest}
    >
      {children}
      {required && (
        <span aria-hidden="true" className="ig-label-required-mark">
          *
        </span>
      )}
    </label>
  );
}
