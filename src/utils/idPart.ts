/**
 * Un `value` para escribirlo dentro de un `id`: sin espacios, que en
 * `aria-labelledby` y `aria-controls` separan un id de otro.
 *
 * @server-safe
 */
export function idPart(value: string): string {
  return value.replace(/\s/g, "%20");
}
