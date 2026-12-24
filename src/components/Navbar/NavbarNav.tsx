import { type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";

export interface NavbarNavProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement> | undefined;
}

/**
 * NavbarNav — `<nav>` que contiene los `NavbarLink`s del navbar. `aria-label`
 * por defecto "Principal"; sobreescribible vía atributo HTML estándar. Si hay
 * otro `<nav>` en la página, dales nombres distintos.
 *
 * @server-safe
 */
export function NavbarNav({
  className,
  ref,
  ...rest
}: NavbarNavProps) {
  // 1.0.0-beta.4: aria-label del rest (HTML std).
  const { "aria-label": ariaLabelOverride, ...navRest } = rest;
  const resolvedAriaLabel = ariaLabelOverride ?? "Principal";
  return (
    <nav
      {...navRest}
      ref={ref}
      aria-label={resolvedAriaLabel}
      className={cn("ig-navbar-nav", className)}
    />
  );
}
