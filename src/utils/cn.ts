import clsx, { type ClassValue } from "clsx";

/**
 * Junta clases: textos, listas y `{ clase: condición }`. Lo que valga `false`, `null` o
 * `undefined` no cuenta.
 *
 * @example
 * cn("ig-btn", size !== "md" && `ig-btn-${size}`, { "ig-btn-block": block }, className)
 *
 * @server-safe
 */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
