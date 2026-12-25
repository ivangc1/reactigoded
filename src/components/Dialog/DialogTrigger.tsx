"use client";

import type { ButtonHTMLAttributes, MouseEvent, Ref } from "react";
import { cn } from "@/utils/cn";
import { wrapText } from "@/utils/wrapText";
import { Slot } from "@/components/Slot";
import { useDialogContextRequired } from "./DialogContext";

export interface DialogTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * El botón es el elemento que pongas dentro, con su aspecto:
   * `<DialogTrigger asChild><Button>Editar</Button></DialogTrigger>`. Sin `asChild`
   * es un botón neutro, y en `className` admite las clases de uno:
   * `<DialogTrigger className="ig-btn-outline">Editar</DialogTrigger>`.
   */
  asChild?: boolean | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * DialogTrigger — el botón que abre el diálogo. Tu `onClick` corre antes, y su
 * `preventDefault()` evita que se abra.
 *
 * Lleva `aria-haspopup="dialog"`, `aria-expanded` y `aria-controls`.
 */
export function DialogTrigger({
  asChild = false,
  type = "button",
  onClick: consumerOnClick,
  className,
  children,
  ref,
  ...rest
}: DialogTriggerProps) {
  const { open, setOpen, contentId } = useDialogContextRequired();

  const handleOpen = (e: MouseEvent<HTMLElement>) => {
    consumerOnClick?.(e as MouseEvent<HTMLButtonElement>);
    if (e.defaultPrevented) return;
    setOpen(true);
  };

  if (asChild) {
    // `type` también: un `<button>` sin él enviaría el formulario. El que traiga gana.
    return (
      <Slot
        {...rest}
        ref={ref}
        type={type}
        className={className}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={handleOpen}
      >
        {children}
      </Slot>
    );
  }

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={cn("ig-btn", className)}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={contentId}
      onClick={handleOpen}
    >
      {wrapText(children)}
    </button>
  );
}
