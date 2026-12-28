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
import { hasContent } from "@/utils/hasContent";
import { isHidden } from "@/utils/isHidden";
import { isShortcut } from "@/utils/isShortcut";
import { composeRefs, swallow } from "@/components/Slot";
import { useAccordion, useAccordionItem } from "./AccordionContext";

export interface AccordionTriggerProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "id" | "type" | "aria-expanded" | "aria-controls"
  > {
  /** El texto del botón. */
  children: ReactNode;
  /** La flecha del final, que gira al abrir. Otro nodo la cambia; `false` la quita. */
  icon?: ReactNode | false | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * AccordionTrigger — el botón que abre y cierra su item.
 *
 * ↑ y ↓ pasan a los demás del mismo acordeón, e Inicio y Fin, a los extremos.
 * Los que tienen `disabled` se saltan; con `aria-disabled` tampoco se abren,
 * pero reciben el foco.
 *
 * Es un `<button>` dentro de un encabezado (`headingLevel` de `Accordion`); el
 * `ref` y las props van al botón. El abierto que no se puede cerrar
 * (`collapsible={false}`) lleva `aria-disabled="true"` y sigue recibiendo el
 * foco.
 */
export function AccordionTrigger({
  className,
  children,
  icon = "▼",
  disabled: disabledProp,
  "aria-disabled": ariaDisabled,
  onClick,
  onKeyDown,
  ref,
  ...rest
}: AccordionTriggerProps) {
  const { collapsible, headingLevel } = useAccordion();
  const { open, disabled: itemDisabled, toggle, triggerId, contentId } = useAccordionItem();
  const locked = open && !collapsible;
  const disabled = disabledProp || itemDisabled;
  const isDisabled = disabled || ariaDisabled === true || ariaDisabled === "true";
  const internalRef = useRef<HTMLButtonElement | null>(null);

  const setRefs = useCallback(
    (node: HTMLButtonElement | null) => composeRefs(internalRef, ref)?.(node),
    [ref],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || isShortcut(event)) return;

    const node = internalRef.current;
    const root = node?.closest(".ig-accordion");
    if (!node || !root) return;

    // Un panel puede llevar otro acordeón: sus botones no son de este. Y a los que no se ven no
    // puede ir el foco: las flechas no pasarían de ahí.
    const triggers = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-accordion-trigger"),
    ).filter(
      (el) => !el.disabled && el.closest(".ig-accordion") === root && !isHidden(el, root),
    );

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
      aria-controls={open ? contentId : undefined}
      aria-disabled={locked || ariaDisabled}
      disabled={disabled}
      onClickCapture={isDisabled ? swallow : rest.onClickCapture}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && !locked) toggle();
      }}
      onKeyDown={handleKeyDown}
    >
      <span>{children}</span>
      {hasContent(icon) && (
        <span className="ig-accordion-icon" aria-hidden="true">
          {icon}
        </span>
      )}
    </button>
  );
  if (headingLevel === null) return button;
  const Heading = `h${String(headingLevel)}` as `h${typeof headingLevel}`;
  return <Heading className="ig-accordion-heading">{button}</Heading>;
}
