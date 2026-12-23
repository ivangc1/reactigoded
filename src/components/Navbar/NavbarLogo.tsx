import type { AnchorHTMLAttributes, HTMLAttributes, Ref } from "react";
import { Slot } from "@/components/Slot";
import { cn } from "@/utils/cn";

type AsAnchor = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  asChild?: false | undefined;
  ref?: Ref<HTMLAnchorElement> | undefined;
};

type AsDiv = HTMLAttributes<HTMLDivElement> & {
  href?: undefined;
  /**
   * Pasa su aspecto y sus atributos al elemento que lleva dentro, como el enlace
   * de tu router, en vez de pintar uno propio.
   */
  asChild?: boolean | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
};

export type NavbarLogoProps = AsAnchor | AsDiv;

/**
 * NavbarLogo — el logo y el nombre de la app. Con `href` es un enlace; sin él, un
 * `<div>`. Con el enlace de un router, `asChild` y el enlace dentro.
 *
 * @server-safe
 */
export function NavbarLogo({
  asChild,
  className,
  children,
  ...rest
}: NavbarLogoProps) {
  const logoClass = cn("ig-navbar-logo", className);
  if (asChild) {
    return (
      <Slot {...rest} className={logoClass}>
        {children}
      </Slot>
    );
  }
  return rest.href !== undefined ? (
    <a {...rest} className={logoClass}>
      {children}
    </a>
  ) : (
    <div {...rest} className={logoClass}>
      {children}
    </div>
  );
}
