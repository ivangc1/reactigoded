import type { ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { Button, type ButtonProps } from "./Button";

export interface IconButtonProps extends Omit<ButtonProps, "block" | "aria-label"> {
  /** Lo que hace el botón, para quien no ve el icono. */
  "aria-label": string;
  /** El icono. */
  children: ReactNode;
  /** Ref al `<button>`. */
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * Un botón con solo un icono: cuadrado, y del alto que tiene un `Button` de su
 * talla. Lleva las mismas props, y `aria-label` es obligatorio.
 *
 * @example
 * <IconButton aria-label="Favorito">★</IconButton>
 * <IconButton aria-label="Más opciones" appearance="ghost" size="sm">⋯</IconButton>
 *
 * @example // Un enlace
 * <IconButton asChild aria-label="Tu perfil">
 *   <a href="/perfil"><IconoPersona /></a>
 * </IconButton>
 *
 * @server-safe
 */
export function IconButton({ className, ...rest }: IconButtonProps) {
  return <Button {...rest} className={cn("ig-btn-icon", className)} />;
}
