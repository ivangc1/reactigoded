import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";
import { Slot } from "@/components/Slot";

/** Color de la card. */
export type CardVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

/**
 * Aspecto de una card con color:
 *
 * - `"outline"`: una franja del color en el borde.
 * - `"filled"`: un fondo suave del color, con su borde.
 */
export type CardAppearance = "outline" | "filled";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * El aspecto de la card se lo lleva el elemento que pongas dentro, y no se
   * pinta ningún `<div>`: un `<article>`, un enlace o un `<button>`.
   *
   * @example
   * <Card asChild interactive>
   *   <a href="/curso"><CardBody>Curso de React</CardBody></a>
   * </Card>
   */
  asChild?: boolean | undefined;
  /** Color. Sin él, la card es neutra. */
  variant?: CardVariant | undefined;
  /** Aspecto, con un `variant`. Por defecto `"outline"`. */
  appearance?: CardAppearance | undefined;
  /** Borde más marcado. */
  bordered?: boolean | undefined;
  /** Con sombra. */
  elevated?: boolean | undefined;
  /** Translúcida: deja ver, borroso, lo que tiene detrás. */
  glass?: boolean | undefined;
  /**
   * Se levanta al pasar el puntero. Es solo aspecto: para que se pueda pulsar,
   * pon dentro un enlace o un `<button>` con `asChild`.
   */
  interactive?: boolean | undefined;
  /** Ref al `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Una caja para agrupar contenido. Dentro van `CardHeader`, `CardBody`,
 * `CardFooter`, `CardImage` y `CardDivider`, o lo que quieras.
 *
 * @example
 * <Card variant="brand" elevated>
 *   <CardHeader>Tu plan</CardHeader>
 *   <CardBody>Diez proyectos y soporte por correo.</CardBody>
 * </Card>
 *
 * @example // Una card que se pulsa entera
 * <Card asChild interactive>
 *   <button type="button" onClick={abrir}>
 *     <CardBody>Plan básico</CardBody>
 *   </button>
 * </Card>
 *
 * @example // Un enlace en toda la card, y un botón aparte
 * // .curso::after { content: ""; position: absolute; inset: 0; }
 * <Card interactive>
 *   <CardBody>
 *     <h3><a className="curso" href="/curso">Curso de React</a></h3>
 *     <Button className="ig-relative">Guardar</Button>
 *   </CardBody>
 * </Card>
 *
 * @server-safe
 */
export function Card({
  asChild = false,
  variant,
  appearance = "outline",
  bordered = false,
  elevated = false,
  glass = false,
  interactive = false,
  className,
  children,
  ref,
  ...rest
}: CardProps) {
  const classes = cn(
    "ig-card",
    variant && (appearance === "filled" ? `ig-card-filled-${variant}` : `ig-card-${variant}`),
    bordered && "ig-card-bordered",
    elevated && "ig-card-elevated",
    glass && "ig-card-glass",
    interactive && "ig-card-interactive",
    className,
  );
  return asChild ? (
    <Slot {...rest} ref={ref} className={classes}>
      {children}
    </Slot>
  ) : (
    <div {...rest} ref={ref} className={classes}>
      {children}
    </div>
  );
}
