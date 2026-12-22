"use client";

import {
  useRef,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { isShortcut } from "@/utils/isShortcut";
import { useAccordion, useAccordionItem } from "./AccordionContext";

export interface AccordionHeaderProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  /** Texto/contenido del header. */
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
 * AccordionHeader — botón clicable que abre/cierra el item.
 *
 * Acepta keyboard navigation entre headers del mismo Accordion: ↑/↓ ciclan,
 * Home/End van a extremos. Los items con `disabled` se saltan.
 *
 * Renderiza un `<button>` con `aria-expanded` y `aria-controls` apuntando al
 * panel asociado, dentro de un encabezado (`headingLevel` de `Accordion`); el
 * `ref` y las props van al botón. La cabecera abierta que no se puede cerrar
 * (`single` sin `collapsible`) lleva `aria-disabled="true"` y sigue recibiendo
 * el foco.
 */
export function AccordionHeader({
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
}: AccordionHeaderProps) {
  const { collapsible, headingLevel } = useAccordion();
  const { open, toggle, headerId, contentId } = useAccordionItem();
  const locked = open && !collapsible;
  const internalRef = useRef<HTMLButtonElement | null>(null);

  const setRef = (node: HTMLButtonElement | null) => {
    internalRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) (ref as { current: HTMLButtonElement | null }).current = node;
  };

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

    // Un panel puede llevar otro acordeón: sus cabeceras no son de este.
    const headers = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ig-accordion-header"),
    ).filter((el) => !el.disabled && el.closest(".ig-accordion") === root);

    const currentIndex = headers.indexOf(node);
    if (currentIndex === -1) return;

    let nextIndex = -1;
    switch (event.key) {
      case "ArrowDown":
        nextIndex = (currentIndex + 1) % headers.length;
        break;
      case "ArrowUp":
        nextIndex = (currentIndex - 1 + headers.length) % headers.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = headers.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    headers[nextIndex]?.focus();
  };

  const button = (
    <button
      {...rest}
      ref={setRef}
      id={headerId}
      type="button"
      className={cn("ig-accordion-header", className)}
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
