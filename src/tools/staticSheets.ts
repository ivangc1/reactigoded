/**
 * Las hojas de `reactigoded/styles/prefixes/`, para una página sin build: en cada una, todas las clases sueltas con un
 * prefijo.
 *
 * Solo los que más se usan, porque cada hoja pesa como `utilities.css`. Los demás, y dos a la vez, salen con la orden
 * `reactigoded` y con el plugin de PostCSS, que además escriben solo lo que se usa.
 */
import type { createGenerator } from "./generator.ts";

/** En el orden en que se cargan: si dos pesan lo mismo, gana la última. */
export const STATIC_PREFIXES = [
  "group-open",
  "group-hover",
  "peer-checked",
  "peer-user-invalid",
  "focus-within",
  "hover",
  "focus",
  "focus-visible",
  "active",
  "disabled",
  "has-checked",
  "sm",
  "md",
  "lg",
  "xl",
  "dark",
];

export const staticSheet = ({ classes, generate }: ReturnType<typeof createGenerator>, prefix: string): string =>
  generate(
    classes.map((name) => `${prefix}:${name}`),
    { standalone: false },
  ).css;
