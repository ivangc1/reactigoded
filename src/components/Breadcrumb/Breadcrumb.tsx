import {
  Children,
  Fragment,
  isValidElement,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";

export interface BreadcrumbProps extends HTMLAttributes<HTMLElement> {
  /** Separador entre items. Por defecto `"/"`. Puede ser nodo (icono). */
  separator?: ReactNode | undefined;
  ref?: Ref<HTMLElement> | undefined;
}

/**
 * Breadcrumb — `<nav>` con jerarquía de navegación. Pasa `BreadcrumbItem`s
 * como children; el componente intercala el `separator` automáticamente.
 *
 * El último item debería tener `current=true` (renderiza `<span aria-current="page">`
 * en vez de `<a>`).
 *
 * @server-safe
 */
export function Breadcrumb({
  separator = "/",
  className,
  children,
  ref,
  ...rest
}: BreadcrumbProps) {
  const items = Children.toArray(children).filter(isValidElement);
  // 1.0.0-beta.4: aria-label del rest (HTML std).
  const { "aria-label": ariaLabelOverride, ...navRest } = rest;
  const resolvedAriaLabel = ariaLabelOverride ?? "Migas de pan";

  return (
    <nav
      {...navRest}
      ref={ref}
      aria-label={resolvedAriaLabel}
      className={cn("ig-breadcrumb", className)}
    >
      {items.map((item, idx) => (
        <Fragment key={idx}>
          {item}
          {idx < items.length - 1 && (
            <span className="ig-breadcrumb-separator" aria-hidden="true">
              {separator}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
