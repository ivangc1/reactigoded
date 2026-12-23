import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { flattenChildren } from "@/utils/flattenChildren";

export interface BreadcrumbProps extends HTMLAttributes<HTMLElement> {
  /** Lo que va entre un nivel y otro: un texto o un icono. Por defecto, `"/"`. */
  separator?: ReactNode | undefined;
  ref?: Ref<HTMLElement> | undefined;
}

/**
 * Breadcrumb — la ruta hasta la página en la que estás: un `<nav>` con la lista de
 * los `BreadcrumbItem` que recibe. El `separator` lo pone él entre uno y otro.
 *
 * @server-safe
 */
export function Breadcrumb({
  separator = "/",
  className,
  children,
  "aria-label": ariaLabel = "Migas de pan",
  ...rest
}: BreadcrumbProps) {
  const items = flattenChildren(children);
  return (
    <nav
      {...rest}
      aria-label={ariaLabel}
      className={cn("ig-breadcrumb", className)}
    >
      <ol>
        {items.map((item, i) => (
          <li key={item.key}>
            {item}
            {i < items.length - 1 && (
              <span className="ig-breadcrumb-separator" aria-hidden="true">
                {separator}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
