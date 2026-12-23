import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";

export type ChipVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export type ChipSize = "sm" | "md" | "lg";

interface ChipBase {
  /** Color. Sin él, neutro. */
  variant?: ChipVariant | undefined;
  /** Talla. `md` por defecto. */
  size?: ChipSize | undefined;
  /**
   * Pinta una × y avisa cuando se pulsa. Quita tú el chip de tu lista y, si tenía
   * el foco, llévalo a otro sitio: al chip de al lado, por ejemplo.
   */
  onRemove?: (() => void) | undefined;
  /** El nombre de la ×, que se oye y no se ve. */
  removeLabel?: string | undefined;
  children?: ReactNode | undefined;
}

export type ChipProps =
  | (ChipBase & {
      /** Se elige: es un botón que se queda pulsado. */
      selectable: true;
      /** Si está elegido. */
      selected?: boolean | undefined;
      ref?: Ref<HTMLButtonElement> | undefined;
    } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ChipBase | "type" | "aria-pressed">)
  | (ChipBase & {
      selectable?: false | undefined;
      disabled?: undefined;
      selected?: undefined;
      ref?: Ref<HTMLSpanElement> | undefined;
    } & Omit<HTMLAttributes<HTMLSpanElement>, keyof ChipBase>);

/**
 * Chip — etiqueta compacta. Es un `<span>`; con `selectable`, un botón que se elige.
 *
 * Con `selectable` y `onRemove` son dos botones en un `<span>`: el que elige y la ×.
 * `className` y `style` van al `<span>`; la `ref`, el `id`, los `aria-*` y los
 * eventos, al que elige. `disabled` apaga los dos.
 *
 * @example
 * <Chip variant="info">Novela</Chip>
 * <Chip onRemove={() => quitar(id)}>Novela</Chip>
 * <Chip selectable selected={elegido} onClick={() => setElegido((v) => !v)}>
 *   Novela
 * </Chip>
 *
 * @server-safe
 */
export function Chip(props: ChipProps) {
  const {
    variant,
    size = "md",
    selectable,
    selected = false,
    onRemove,
    removeLabel = "Eliminar",
    children,
    className,
    style,
    ref,
    ...rest
  } = props;

  const aspecto = {
    style,
    className: cn(
      "ig-chip",
      variant && `ig-chip-${variant}`,
      size !== "md" && `ig-chip-${size}`,
      selectable && "ig-chip-selectable",
      selectable && selected && "ig-chip-selected",
      className,
    ),
  };

  const aspa = onRemove && (
    <button
      type="button"
      className="ig-chip-close"
      disabled={props.selectable && props.disabled}
      aria-label={removeLabel}
      onClick={(e) => {
        e.stopPropagation();
        onRemove();
      }}
    >
      ×
    </button>
  );

  if (!selectable) {
    return (
      <span {...rest} {...aspecto} ref={ref}>
        {children}
        {aspa}
      </span>
    );
  }

  if (!aspa) {
    return (
      <button {...rest} {...aspecto} ref={ref} type="button" aria-pressed={selected}>
        {children}
      </button>
    );
  }

  return (
    <span {...aspecto}>
      <button {...rest} ref={ref} type="button" aria-pressed={selected} className="ig-chip-action">
        {children}
      </button>
      {aspa}
    </span>
  );
}
