/**
 * Un `value` para escribirlo dentro de un `id`: sin espacios, que en
 * `aria-labelledby` y `aria-controls` separan un id de otro. Cambia también el
 * `%`, y siempre por cuatro cifras: dos `value` distintos nunca dan lo mismo.
 *
 * @server-safe
 */
export function idPart(value: string): string {
  return value.replace(/[\s%]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
