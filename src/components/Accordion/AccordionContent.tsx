"use client";

import { type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { useAccordionItem } from "./AccordionContext";

export interface AccordionContentProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "id" | "aria-labelledby"> {
  /**
   * Si es `true`, el panel sigue en el DOM cuando está cerrado, oculto con
   * `hidden`: conserva lo que tuviera dentro (un campo a medio escribir).
   */
  keepMounted?: boolean | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * AccordionContent — el panel de un `AccordionItem`: `role="region"`, con el
 * nombre de su `AccordionTrigger`. Cada región es un punto de referencia para
 * quien usa un lector de pantalla: si pueden abrirse más de unas seis a la vez,
 * pasa `role="group"`.
 */
export function AccordionContent({
  className,
  children,
  keepMounted = false,
  hidden,
  role = "region",
  ref,
  ...rest
}: AccordionContentProps) {
  const { open, triggerId, contentId } = useAccordionItem();

  if (!open && !keepMounted) return null;

  return (
    <div
      {...rest}
      ref={ref}
      id={contentId}
      role={role}
      aria-labelledby={triggerId}
      className={cn("ig-accordion-content", className)}
      hidden={hidden ?? !open}
    >
      {children}
    </div>
  );
}
