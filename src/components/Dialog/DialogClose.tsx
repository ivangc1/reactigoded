"use client";

import {
  Children,
  isValidElement,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { Slot } from "@/components/Slot";
import { useDialogContextOptional } from "./DialogContext";

export interface DialogCloseProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement> | undefined;
  /** Usa el botón que lleva dentro en vez de poner el suyo. Por defecto `false`. */
  asChild?: boolean | undefined;
}

/** Si lleva algo escrito: dos letras seguidas. Una sola, «X», hace de icono. */
function hasText(node: ReactNode): boolean {
  if (Array.isArray(node)) return node.some((child: ReactNode) => hasText(child));
  if (isValidElement<{ children?: ReactNode }>(node)) return hasText(node.props.children);
  return typeof node === "string" && /\p{L}{2}/u.test(node);
}

/**
 * DialogClose — el botón que cierra el diálogo: la × de la cabecera, que se llama
 * «Cerrar». Otro nombre, con `aria-label`; y si le pones texto, se llama como el
 * texto y se ve como un botón sencillo. Para los botones del pie, `asChild` con los
 * tuyos.
 *
 * Tu `onClick` corre antes, y su `preventDefault()` evita el cierre. Fuera de un
 * `<Dialog>`, el botón solo hace eso.
 *
 * @example
 * <DialogHeader>
 *   <h2>Editar el perfil</h2>
 *   <DialogClose />
 * </DialogHeader>
 *
 * @example
 * <DialogFooter>
 *   <DialogClose asChild>
 *     <Button variant="secondary">Cancelar</Button>
 *   </DialogClose>
 *   <DialogClose asChild>
 *     <Button onClick={guardar}>Guardar</Button>
 *   </DialogClose>
 * </DialogFooter>
 */
export function DialogClose({
  asChild = false,
  className,
  children,
  type = "button",
  "aria-label": ariaLabel,
  onClick: consumerOnClick,
  ref,
  ...rest
}: DialogCloseProps) {
  const ctx = useDialogContextOptional();

  const handleClose = (e: MouseEvent<HTMLElement>) => {
    consumerOnClick?.(e as MouseEvent<HTMLButtonElement>);
    if (e.defaultPrevented) return;
    ctx?.setOpen(false);
  };

  if (asChild) {
    // `type` también: un `<button>` sin él enviaría el formulario. El que traiga gana.
    return (
      <Slot
        {...rest}
        ref={ref}
        type={type}
        aria-label={ariaLabel}
        className={className}
        onClick={handleClose}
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
      // i18n: ES default deliberado (D12). Override: aria-label (HTML std).
      aria-label={ariaLabel ?? (hasText(Children.toArray(children)) ? undefined : "Cerrar")}
      className={cn("ig-dialog-close", className)}
      onClick={handleClose}
    >
      {children ?? "×"}
    </button>
  );
}
