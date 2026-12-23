import type { CSSProperties, HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export type ProgressVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type ProgressSize = "sm" | "md" | "lg";

export interface ProgressProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    // Lo que hay dentro es la barra, y su papel y sus números salen de `value` y `max`.
    "children" | "role" | "aria-valuenow" | "aria-valuemin" | "aria-valuemax"
  > {
  /** Cuánto se lleva, de 0 a `max`. No cuenta si es `indeterminate`. */
  value?: number | undefined;
  /** Cuánto es el total. Por defecto, 100. */
  max?: number | undefined;
  /** El color de la barra. Sin él, el de `secondary`. */
  variant?: ProgressVariant | undefined;
  /** El alto. Por defecto, `"md"`. */
  size?: ProgressSize | undefined;
  /** No se sabe cuánto falta: la barra no da ningún valor. */
  indeterminate?: boolean | undefined;
  /**
   * El valor, dicho como lo diría una persona, si no es un porcentaje. Es lo que
   * lee un lector de pantalla (`aria-valuetext`); no se ve.
   *
   * @example
   * <Progress value={7} max={12} formatValue={(value, max) => `${value} de ${max}`} />
   */
  formatValue?: ((value: number, max: number) => string) | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Progress — una barra que enseña cuánto se lleva de algo o, si no se sabe
 * cuánto falta, que está en marcha (`indeterminate`).
 *
 * Di qué mide en `aria-label`, o apunta con `aria-labelledby` a un texto que ya
 * esté en la página: por defecto se llama «Progreso», o «Cargando» si es
 * `indeterminate`. El porcentaje lo dice ya el lector de pantalla.
 *
 * @example
 * <Progress value={70} aria-label="Subiendo las fotos" />
 * <Progress indeterminate aria-label="Conectando" />
 * <Progress
 *   value={7}
 *   max={12}
 *   aria-label="Correos enviados"
 *   formatValue={(value, max) => `${value} de ${max}`}
 * />
 *
 * @server-safe
 */
export function Progress({
  value = 0,
  max = 100,
  variant,
  size = "md",
  indeterminate = false,
  formatValue,
  "aria-label": ariaLabel = indeterminate ? "Cargando" : "Progreso",
  className,
  ref,
  ...rest
}: ProgressProps) {
  // Un máximo o un valor que no lo son no llegan a la barra ni a ARIA.
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeValue = Number.isNaN(value) ? 0 : value;
  const clamped = Math.min(Math.max(safeValue, 0), safeMax);
  // El 100 % es solo para el final: un 99,6 % no sale como terminado.
  const percent = Math.min(
    Math.round((clamped / safeMax) * 100),
    clamped < safeMax ? 99 : 100,
  );

  return (
    <div
      aria-valuetext={indeterminate ? undefined : formatValue?.(clamped, safeMax)}
      {...rest}
      ref={ref}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={indeterminate ? undefined : clamped}
      className={cn(
        "ig-progress",
        variant && `ig-progress-${variant}`,
        size !== "md" && `ig-progress-${size}`,
        indeterminate && "ig-progress-indeterminate",
        className,
      )}
    >
      <div
        className="ig-progress-bar"
        // Un solo dato, y entero: una CSP con `'unsafe-hashes'` puede llevar los 101.
        style={
          indeterminate
            ? undefined
            : ({ "--ig-progress-percent": `${String(percent)}%` } as CSSProperties)
        }
      />
    </div>
  );
}
