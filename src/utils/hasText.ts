import { Children, isValidElement, type ReactNode } from "react";

/**
 * Los textos que se oyen de unos hijos, también los de los elementos que llevan dentro. Los que
 * pinta un componente no se saben desde aquí, y lo que lleva `aria-hidden` no se oye.
 */
function textsOf(children: ReactNode): string[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode; "aria-hidden"?: boolean | "true" | "false" }>(child)) {
      return typeof child === "object" ? [] : [String(child)];
    }
    return String(child.props["aria-hidden"]) === "true" ? [] : textsOf(child.props.children);
  });
}

/**
 * Lo que se oye de unos hijos, seguido: «Talla M», de `Talla <b>{talla}</b>`.
 *
 * @server-safe
 */
export function textOf(children: ReactNode): string {
  return textsOf(children).join("").replace(/\s+/g, " ").trim();
}

/**
 * Si lo que hay dentro de un botón le da nombre: algo escrito, de dos letras seguidas o
 * más. Una sola, «X», hace de icono.
 *
 * @server-safe
 */
export function hasText(children: ReactNode): boolean {
  return textsOf(children).some((text) => /\p{L}{2}/u.test(text));
}
