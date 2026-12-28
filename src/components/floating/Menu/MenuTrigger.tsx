"use client";

import { useMergeRefs } from "@floating-ui/react";
import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { lacksName } from "@/utils/lacksName";
import { wrapText } from "@/utils/wrapText";
import { Slot } from "@/components/Slot";
import { useMenu } from "./MenuContext";

export interface MenuTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * El botón es el elemento que pongas dentro, con su aspecto:
   * `<MenuTrigger asChild><Button>Acciones</Button></MenuTrigger>`. Sin `asChild`
   * es un botón neutro, y en `className` admite las clases de uno:
   * `<MenuTrigger className="ig-btn-outline">Acciones</MenuTrigger>`.
   */
  asChild?: boolean | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * MenuTrigger — el botón que abre y cierra el menú, y que le da nombre: el menú se
 * llama como él. También lo abren ↓, por la primera opción, y ↑, por la última.
 *
 * Si solo lleva un icono, ponle `aria-label`. Lleva `aria-haspopup="menu"`,
 * `aria-expanded` y, mientras está abierto, `aria-controls`.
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
  const { setReference, getReferenceProps, context } = useMenu();
  const fallbackId = useId();
  const props = {
    ...getReferenceProps(rest),
    // El menú lo usa para llamarse como el botón.
    id: id ?? fallbackId,
    ref: useMergeRefs([setReference, ref ?? null]),
  };

  const warnedRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const boton = context.refs.domReference.current;
    if (warnedRef.current || !boton || !lacksName(boton, [boton])) return;
    warnedRef.current = true;
    console.warn(
      "[reactigoded] <MenuTrigger> no tiene nombre, y el menú se llama como él: ponle texto o `aria-label`.",
    );
  }, [context.refs]);

  if (asChild) {
    return (
      <Slot {...props} type={type} className={className}>
        {children}
      </Slot>
    );
  }
  return (
    <button {...props} type={type} className={cn("ig-btn", className)}>
      {wrapText(children)}
    </button>
  );
}
