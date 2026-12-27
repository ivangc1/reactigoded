import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { textOf } from "@/utils/hasText";

export type ChipVariant =
  | "neutral"
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type ChipSize = "sm" | "md" | "lg";

interface ChipBase {
  /** Color. `neutral`, por defecto, ninguno. */
  variant?: ChipVariant | undefined;
  /** Talla. `md` por defecto. */
  size?: ChipSize | undefined;
  /**
   * Pinta una × y avisa cuando se pulsa. Quita tú el chip de tu lista y, si tenía
   * el foco, llévalo a otro sitio: al chip de al lado, por ejemplo.
   */
  onRemove?: (() => void) | undefined;
  /**
   * El nombre de la ×, que se oye y no se ve. Por defecto, «Eliminar» y el texto del
   * chip: `"Eliminar Novela"`. Si ese texto lo pinta un componente (`<FormattedMessage />`),
   * desde aquí no se sabe y se queda en `"Eliminar"`: dilo tú.
   */
  removeLabel?: string | undefined;
  children?: ReactNode | undefined;
}

export type ChipProps =
  | (ChipBase & {
      /** Se elige: lleva dentro un botón que se queda pulsado. */
      selectable: true;
      /** Si está elegido. */
      selected?: boolean | undefined;
      /** Se ha pulsado: recibe `true` si hay que elegirlo y `false` si hay que dejarlo. */
      onSelectedChange?: ((selected: boolean) => void) | undefined;
      ref?: Ref<HTMLButtonElement> | undefined;
    } & Omit<
        ButtonHTMLAttributes<HTMLButtonElement>,
        keyof ChipBase | "type" | "aria-pressed" | "onChange"
      >)
  | (ChipBase & {
      selectable?: false | undefined;
      disabled?: undefined;
      selected?: undefined;
      onSelectedChange?: undefined;
      ref?: Ref<HTMLSpanElement> | undefined;
    } & Omit<HTMLAttributes<HTMLSpanElement>, keyof ChipBase>);

/**
 * Chip — etiqueta compacta. Es un `<span>`; con `selectable` lleva dentro un botón, el
 * que se elige.
 *
 * `className`, `style` y `hidden` van siempre al `<span>`; con `selectable`, la `ref`, el
 * `id`, los `aria-*` y los eventos van al botón. La × de `onRemove` es otro botón, a su
 * lado: puede ir y venir, y `disabled` apaga los dos.
 *
 * @example
 * <Chip variant="info">Novela</Chip>
 * <Chip onRemove={() => quitar(id)}>Novela</Chip>
 * <Chip selectable selected={elegido} onSelectedChange={setElegido}>
 *   Novela
 * </Chip>
 *
 * @server-safe
 */
export function Chip(props: ChipProps) {
  const {
    variant = "neutral",
    size = "md",
    selectable,
    selected = false,
    onSelectedChange,
    onRemove,
    removeLabel,
    children,
    className,
    style,
    hidden,
    ref,
    ...rest
  } = props;

  const aspecto = {
    style,
    hidden,
    className: cn(
      "ig-chip",
      variant !== "neutral" && `ig-tone-${variant}`,
      size !== "md" && `ig-chip-${size}`,
      selectable && "ig-chip-selectable",
      selectable && selected && "ig-chip-selected",
      className,
    ),
  };

  const aspa = onRemove && (
    <button
      type="button"
      className="ig-close ig-close-sm"
      disabled={props.selectable && props.disabled}
      aria-label={removeLabel ?? `Eliminar ${textOf(children)}`.trim()}
      onClick={(e) => {
        e.stopPropagation();
        onRemove();
      }}
    >
      ×
    </button>
  );

  if (!props.selectable) {
    return (
      <span {...rest} {...aspecto} ref={ref}>
        {children}
        {aspa}
      </span>
    );
  }

  const { onClick } = props;
  // También sin ×: si al ponerla cambiara la forma, React pondría otro botón y el foco se perdería.
  return (
    <span {...aspecto}>
      <button
        {...rest}
        ref={props.ref}
        type="button"
        className="ig-chip-action"
        aria-pressed={selected}
        // Sin nadie a quien avisar, ninguna: un Server Component no puede poner funciones.
        onClick={
          onSelectedChange
            ? (e) => {
                onClick?.(e);
                if (!e.defaultPrevented) onSelectedChange(!selected);
              }
            : onClick
        }
      >
        {children}
      </button>
      {aspa}
    </span>
  );
}
