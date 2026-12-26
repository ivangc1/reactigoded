import { Children, Fragment, isValidElement, type ReactNode } from "react";

/**
 * Si React pinta algo con esto: `0` sí; `false`, `null` y `""`, no. De una lista o de un
 * Fragment, si pinta algo de lo que lleva: con `{a && …}{b && …}`, los `children` pueden
 * ser `[false, false]`.
 *
 * @server-safe
 */
export function hasContent(node: ReactNode): boolean {
  return Children.toArray(node).some((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? hasContent(child.props.children)
      : child !== "",
  );
}
