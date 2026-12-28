import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * Los hijos uno a uno, también los que vienen dentro de un Fragment, cada elemento con
 * una `key` que no se repite. Lo que no pinta nada (`false`, `null`…) se descarta.
 *
 * @server-safe
 */
export function openFragments(children: ReactNode): ReturnType<typeof Children.toArray> {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? openFragments(child.props.children).map((inner) =>
          isValidElement(inner)
            ? // React cambia los `:` de las `key` ajenas: con uno en medio no se repite ninguna.
              cloneElement(inner, { key: `${String(child.key)}:${String(inner.key)}` })
            : inner,
        )
      : [child],
  );
}

/**
 * Como `openFragments`, solo con los elementos: el texto también se descarta.
 *
 * @server-safe
 */
export function flattenChildren(children: ReactNode): ReactElement[] {
  return openFragments(children).filter((child) => isValidElement(child));
}
