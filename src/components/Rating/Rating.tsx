"use client";

import type { HTMLAttributes, KeyboardEvent, Ref } from "react";
import { useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { arrowKey } from "@/utils/arrowKey";
import { isShortcut } from "@/utils/isShortcut";
import { mergeDescribedBy } from "@/utils/mergeDescribedBy";
import { useFormReset } from "@/utils/useFormReset";
import { useControllableState } from "@/hooks/useControllableState";

export type RatingSize = "sm" | "md" | "lg" | "xl";

export interface RatingProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> {
  /** Nota, si la llevas tú: guárdala en `onValueChange`. */
  value?: number | undefined;
  /** Nota inicial, si la lleva el componente. Por defecto, 0: sin nota. */
  defaultValue?: number | undefined;
  /** Cuántas estrellas hay. Por defecto, 5. */
  max?: number | undefined;
  /** Solo enseña la nota. Se envía con el formulario. */
  readOnly?: boolean | undefined;
  /** No se puede usar, ni recibe el foco, ni se envía con el formulario. */
  disabled?: boolean | undefined;
  /**
   * El nombre con el que se envía en un formulario. Sin nota no se envía nada,
   * como en un grupo de radios sin marcar.
   *
   * @example
   * <form action={guarda}>
   *   <Rating name="nota" />
   *   <Button type="submit">Enviar</Button>
   * </form>
   */
  name?: string | undefined;
  /** El `id` de su formulario, si no está dentro de él. */
  form?: string | undefined;
  /** Por defecto, `"md"`. */
  size?: RatingSize | undefined;
  /** Se llama con la nota nueva. */
  onValueChange?: ((value: number) => void) | undefined;
  /** No está: el aviso es `onValueChange`, que da la nota y no el evento. */
  onChange?: never;
  /**
   * Ids extra para `aria-describedby`: uno, o una lista. Se suman a los de
   * `aria-describedby`.
   */
  describedBy?: string | string[] | undefined;
  /**
   * El nombre de cada estrella para un lector de pantalla. Por defecto,
   * «1 estrella», «2 estrellas»…
   *
   * @example
   * <Rating aria-label="Rating" getStarLabel={(n) => `${n} of 5 stars`} />
   */
  getStarLabel?: ((value: number) => string) | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/** Una nota entre 0 y `max`. Lo que no es un número cuenta como 0. */
const clamp = (value: number, max: number) =>
  Math.min(Math.max(value || 0, 0), max);

/**
 * Rating — una nota con estrellas.
 *
 * Es un grupo de opciones, como el de unos radios: Tab entra en la estrella
 * elegida, las flechas cambian de una a otra dando la vuelta, e Inicio y Fin van
 * a la primera y a la última. Se llama «Puntuación»; dale otro nombre con
 * `aria-label` o `aria-labelledby`. En un formulario se porta como un campo: con
 * `name` se envía, y al restablecerlo vuelve a `defaultValue`. Con `aria-invalid`,
 * las estrellas vacías se pintan como un error.
 *
 * Una nota fuera de 0 a `max` se queda en el límite. Con decimales, como una
 * media de 3,5, llena las estrellas enteras y se envía sin redondear.
 *
 * @example
 * <Rating defaultValue={3} />
 * <Rating value={nota} onValueChange={setNota} aria-label="Tu nota" />
 * <Rating value={4} readOnly />
 */
export function Rating({
  value: valueProp,
  defaultValue = 0,
  max: maxProp = 5,
  readOnly = false,
  disabled = false,
  name,
  form,
  size = "md",
  onValueChange,
  describedBy,
  getStarLabel,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  className,
  onMouseLeave,
  ref,
  ...rest
}: RatingProps) {
  const max = Number.isFinite(maxProp) ? Math.max(1, Math.floor(maxProp)) : 5;
  const initial = clamp(defaultValue, max);
  const { value: current, setValue } = useControllableState<number>({
    component: "Rating",
    prop: "value",
    value: valueProp,
    defaultValue: initial,
    onChange: onValueChange,
  });
  const value = clamp(current, max);
  // La marcada es la última estrella llena.
  const checked = Math.floor(value);

  // Con el puntero encima se ven las que se elegirían.
  const [hover, setHover] = useState<number | null>(null);
  const shown = readOnly || disabled ? value : (hover ?? value);

  const firstStarRef = useRef<HTMLButtonElement>(null);
  useFormReset(firstStarRef, () => {
    setHover(null);
    setValue(initial, { silent: true });
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, star: number) => {
    if (readOnly || isShortcut(event)) return;
    let next: number;
    switch (arrowKey(event)) {
      case "ArrowRight":
      case "ArrowDown":
        next = star < max ? star + 1 : 1;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = star > 1 ? star - 1 : max;
        break;
      case "Home":
        next = 1;
        break;
      case "End":
        next = max;
        break;
      case " ":
      case "Enter":
        next = star;
        break;
      default:
        return;
    }
    event.preventDefault();
    // El puntero puede seguir encima: ahora manda el teclado.
    setHover(null);
    setValue(next);
    // El foco se mueve con la tecla aunque el padre no acepte el valor, como en
    // los radios del navegador.
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLElement>('button[role="radio"]')
      [next - 1]?.focus();
  };

  return (
    // El foco lo reciben las estrellas, no el grupo.
    // eslint-disable-next-line jsx-a11y/interactive-supports-focus
    <div
      aria-readonly={readOnly || undefined}
      {...rest}
      ref={ref}
      role="radiogroup"
      aria-label={ariaLabel ?? "Puntuación"}
      aria-describedby={mergeDescribedBy(ariaDescribedBy, describedBy)}
      className={cn(
        "ig-rating",
        readOnly && "ig-rating-readonly",
        size !== "md" && `ig-rating-${size}`,
        className,
      )}
      onMouseLeave={(event) => {
        setHover(null);
        onMouseLeave?.(event);
      }}
    >
      {Array.from({ length: max }, (_, i) => {
        const star = i + 1;
        return (
          // Sin texto dentro: el dibujo lo pone el CSS, ★ si está llena y ☆ si no.
          <button
            key={star}
            ref={star === 1 ? firstStarRef : undefined}
            type="button"
            role="radio"
            aria-checked={star === checked}
            aria-label={
              getStarLabel?.(star) ??
              (star === 1 ? "1 estrella" : `${String(star)} estrellas`)
            }
            // De solo lectura no se deshabilitan: con Tab se llega a la nota y un
            // lector de pantalla la dice.
            disabled={disabled}
            form={form}
            // Con Tab se entra en la marcada o, si no hay, en la primera.
            tabIndex={star === Math.max(checked, 1) ? 0 : -1}
            className={cn("ig-rating-star", star <= shown && "ig-rating-star-filled")}
            onClick={() => {
              if (!readOnly) setValue(star);
            }}
            onKeyDown={(event) => {
              handleKeyDown(event, star);
            }}
            onMouseEnter={() => {
              if (!readOnly) setHover(star);
            }}
          />
        );
      })}
      {name !== undefined && value > 0 && (
        <input type="hidden" name={name} form={form} disabled={disabled} value={value} />
      )}
    </div>
  );
}
