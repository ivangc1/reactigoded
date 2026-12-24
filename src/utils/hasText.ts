import { Children, isValidElement, type ReactNode } from "react";

/**
 * Si lo que hay dentro de un botón le da nombre: algo escrito, de dos letras seguidas o
 * más. Una sola, «X», hace de icono, y lo que lleva `aria-hidden` no se oye.
 *
 * @server-safe
 */
export function hasText(children: ReactNode): boolean {
  return Children.toArray(children).some((child) =>
    isValidElement<{ children?: ReactNode; "aria-hidden"?: boolean | "true" | "false" }>(child)
      ? String(child.props["aria-hidden"]) !== "true" && hasText(child.props.children)
      : typeof child === "string" && /\p{L}{2}/u.test(child),
  );
}
