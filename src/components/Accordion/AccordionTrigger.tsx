"use client";

import {
  useCallback,
  useRef,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { isShortcut } from "@/utils/isShortcut";
import { composeRefs } from "@/components/Slot";
import { useAccordion, useAccordionItem } from "./AccordionContext";

export interface AccordionTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  /** El texto del botón. */
  children: ReactNode;
  /** Si `true`, oculta el icono indicador. */
  hideIcon?: boolean | undefined;
  /** Reemplaza el icono por defecto (▼). */
  icon?: ReactNode | undefined;
  /**
   * Callback al abrir o cerrar el item desde esta cabecera (además del toggle
   * interno). Si el item no se puede cerrar, pulsarla no lo llama.
   */
  onOpenChange?: ((open: boolean) => void) | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * AccordionTrigger — el botón que abre y cierra su item.
 *
 * ↑ y ↓ pasan a los demás del mismo acordeón, e Inicio y Fin, a los extremos.
 * Los que tienen `disabled` se saltan.
 *
 * Es un `<button>` dentro de un encabezado (`headingLevel` de `Accordion`); el
 * `ref` y las props van al botón. El abierto que no se puede cerrar (`single`
 * sin `collapsible`) lleva `aria-disabled="true"` y sigue recibiendo el foco.
 */
export function AccordionTrigger({
  className,
  children,
  hideIcon = false,
  icon,
  disabled,
  "aria-disabled": ariaDisabled,
  onOpenChange,
  onKeyDown,
  ref,
  ...rest
}: AccordionTriggerProps) {
  const { collapsible, headingLevel } = useAccordion();
  const { open, toggle, triggerId, contentId } = useAccordionItem();
  const locked = open && !collapsible;
  const internalRef = useRef<HTMLButtonElement | null>(null);

  const setRefs = useCallback(
    (node: HTMLButtonElement | null) => composeRefs(internalRef, ref)?.(node),
    [ref],
  );

  const handleClick = () => {
    if (locked) return;
    toggle();
    onOpenChange?.(!open);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || isShortcut(event)) return;

    const node = internalRef.current;
    const root = node?.closest(".ig-accordion");
    if (!node || !root) return;

    // Un panel puede llevar otro acordeón: sus botones no son de este.
    const triggers = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-accordion-trigger"),
    ).filter((el) => !el.disabled && el.closest(".ig-accordion") === root);

    const currentIndex = triggers.indexOf(node);
    if (currentIndex === -1) return;

    let nextIndex = -1;
    switch (event.key) {
      case "ArrowDown":
        nextIndex = (currentIndex + 1) % triggers.length;
        break;
      case "ArrowUp":
        nextIndex = (currentIndex - 1 + triggers.length) % triggers.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = triggers.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    triggers[nextIndex]?.focus();
  };

  const button = (
    <button
      {...rest}
      ref={setRefs}
      id={triggerId}
      type="button"
      className={cn("ig-accordion-trigger", className)}
      aria-expanded={open}
      aria-controls={contentId}
      aria-disabled={locked || ariaDisabled}
      disabled={disabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <span>{children}</span>
      {!hideIcon && (
        <span className="ig-accordion-icon" aria-hidden="true">
          {icon ?? "▼"}
        </span>
      )}
    </button>
  );
  if (headingLevel === null) return button;
  const Heading = `h${String(headingLevel)}` as `h${typeof headingLevel}`;
  return <Heading className="ig-accordion-heading">{button}</Heading>;
}
