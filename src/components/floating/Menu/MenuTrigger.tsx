"use client";

import { useMergeRefs } from "@floating-ui/react";
import { useId, type ButtonHTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { Slot } from "@/components/Slot";
import { useMenu } from "./MenuContext";

export interface MenuTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * El botón es el elemento que pongas dentro, con su aspecto:
   * `<MenuTrigger asChild><Button>Acciones</Button></MenuTrigger>`. Sin `asChild`
   * es un botón neutro.
   */
  asChild?: boolean | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * MenuTrigger — el botón que abre y cierra el menú, y que le da nombre: el menú se
 * llama como él. También lo abren ↓, por la primera opción, y ↑, por la última.
 *
 * Lleva `aria-haspopup="menu"`, `aria-expanded` y, mientras está abierto,
 * `aria-controls`.
 */
export function MenuTrigger({
  asChild = false,
  type = "button",
  id,
  className,
  children,
  ref,
  ...rest
}: MenuTriggerProps) {
  const { setReference, getReferenceProps } = useMenu();
  const fallbackId = useId();
  const props = {
    ...getReferenceProps(rest),
    // El menú lo usa para llamarse como el botón.
    id: id ?? fallbackId,
    ref: useMergeRefs([setReference, ref ?? null]),
  };

  if (asChild) {
    return (
      <Slot {...props} type={type} className={className}>
        {children}
      </Slot>
    );
  }
  return (
    <button {...props} type={type} className={cn("ig-menu-trigger", className)}>
      {children}
    </button>
  );
}
