import type { ButtonHTMLAttributes, Ref } from "react";
import { CAN_PASS_FUNCTIONS } from "@/utils/canPassFunctions";
import { cn } from "@/utils/cn";
import { wrapText } from "@/utils/wrapText";
import { Slot, swallow } from "@/components/Slot";

/** Color del botón. `"neutral"` va sin color, para lo que no tiene que destacar. */
export type ButtonVariant =
  | "neutral"
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

/** Talla del botón. */
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

/**
 * Aspecto del botón, en el color de `variant`:
 *
 * - `"solid"`: relleno.
 * - `"outline"`: el borde y el texto.
 * - `"ghost"`: el texto, con un fondo suave al pasar por encima.
 * - `"link"`: como un enlace de texto, sin relleno.
 */
export type ButtonAppearance = "solid" | "outline" | "ghost" | "link";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * El aspecto del botón se lo lleva el elemento que pongas dentro, y no se
   * pinta ningún `<button>`. Es la forma de que un enlace parezca un botón.
   * Con `disabled`, un enlace sale sin destino, también el `Link` de un router.
   *
   * @example
   * <Button asChild><a href="/alta">Crear cuenta</a></Button>
   */
  asChild?: boolean | undefined;
  /** Color. Por defecto `"brand"`; con `appearance="link"`, `"secondary"`, el de los enlaces. */
  variant?: ButtonVariant | undefined;
  /** Aspecto. Por defecto `"solid"`. */
  appearance?: ButtonAppearance | undefined;
  /** Talla. Por defecto `"md"`. */
  size?: ButtonSize | undefined;
  /** Cambia el contenido por un indicador de carga y no deja pulsarlo. Conserva el foco. */
  loading?: boolean | undefined;
  /** Ocupa todo el ancho. En una fila, los que lo lleven se lo reparten. */
  block?: boolean | undefined;
  /**
   * Por defecto `"button"`, que no envía el formulario: el que lo envía lleva
   * `type="submit"`.
   */
  type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
  /** Ref al `<button>`. */
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * Un botón. `variant` le da el color y `appearance`, el aspecto.
 *
 * Su texto va en un `<span>`, y así solo se parte si no cabe. El que pinte un componente
 * (`<FormattedMessage />`) mételo tú en uno.
 *
 * @example
 * <Button onClick={guardar}>Guardar</Button>
 * <Button variant="neutral" onClick={cerrar}>Cancelar</Button>
 * <Button type="submit" loading={enviando}>Enviar</Button>
 * <Button variant="danger" appearance="outline">Borrar</Button>
 *
 * @example // Un enlace con aspecto de botón
 * <Button asChild>
 *   <a href="/alta">Crear cuenta</a>
 * </Button>
 *
 * @server-safe
 */
export function Button({
  asChild = false,
  appearance = "solid",
  variant = appearance === "link" ? "secondary" : "brand",
  size = "md",
  loading = false,
  block = false,
  disabled,
  className,
  children,
  ref,
  ...rest
}: ButtonProps) {
  const classes = cn(
    "ig-btn",
    appearance !== "solid" && `ig-btn-${appearance}`,
    variant !== "neutral" && `ig-tone-${variant}`,
    size !== "md" && `ig-btn-${size}`,
    loading && "ig-btn-loading",
    block && "ig-btn-block",
    className,
  );

  const blocked = disabled === true || loading;
  // Un enlace no se puede deshabilitar, y un botón que se deshabilita al
  // pulsarlo pierde el foco: se anuncia así, y el clic se para.
  const announced = blocked && (asChild || (disabled !== true && CAN_PASS_FUNCTIONS));
  const props = {
    ...rest,
    ref,
    className: classes,
    "aria-busy": loading || rest["aria-busy"],
    ...(announced && { "aria-disabled": true }),
    ...(announced && CAN_PASS_FUNCTIONS && { onClickCapture: swallow }),
  };

  return asChild ? (
    <Slot
      {...props}
      {...(disabled === true && { tabIndex: -1 })}
      // Mientras carga conserva el destino, y con él el foco: basta con parar el clic, donde se puede.
      blocked={disabled === true || (loading && !CAN_PASS_FUNCTIONS)}
      wrapChildren={wrapText}
    >
      {children}
    </Slot>
  ) : (
    <button {...props} type={rest.type ?? "button"} disabled={blocked && !announced}>
      {wrapText(children)}
    </button>
  );
}
