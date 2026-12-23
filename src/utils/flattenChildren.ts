import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * Los hijos uno a uno, también los que vienen dentro de un Fragment, cada uno con una
 * `key` que no se repite. Lo que no es un elemento (texto, `false`…) se descarta.
 *
 * @server-safe
 */
export function flattenChildren(children: ReactNode): ReactElement[] {
  return Children.toArray(children)
    .filter((child) => isValidElement<{ children?: ReactNode }>(child))
    .flatMap((child) =>
      child.type === Fragment
        ? flattenChildren(child.props.children).map((inner) =>
            // React cambia los `:` de las `key` ajenas: con uno en medio no se repite ninguna.
            cloneElement(inner, { key: `${String(child.key)}:${String(inner.key)}` }),
          )
        : [child],
    );
}
