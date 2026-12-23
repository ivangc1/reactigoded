"use client";

import { useMemo, type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { idPart } from "@/utils/idPart";
import { AccordionItemContext, useAccordion } from "./AccordionContext";

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Identificador único del item dentro del Accordion. */
  value: string;
  /** No se puede abrir ni cerrar: su botón se ve apagado y no recibe el foco. */
  disabled?: boolean | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * AccordionItem — una sección del acordeón, con su `AccordionTrigger` y su
 * `AccordionContent`.
 */
export function AccordionItem({
  value,
  disabled = false,
  className,
  children,
  ref,
  ...rest
}: AccordionItemProps) {
  const { isOpen, toggle, baseId } = useAccordion();
  const open = isOpen(value);

  const ctx = useMemo(
    () => ({
      value,
      open,
      disabled,
      toggle: () => { toggle(value); },
      triggerId: `${baseId}-${idPart(value)}-trigger`,
      contentId: `${baseId}-${idPart(value)}-content`,
    }),
    [value, open, disabled, toggle, baseId],
  );

  return (
    <AccordionItemContext.Provider value={ctx}>
      <div
        ref={ref}
        className={cn(
          "ig-accordion-item",
          open && "ig-accordion-item-open",
          className,
        )}
        {...rest}
      >
        {children}
      </div>
    </AccordionItemContext.Provider>
  );
}
