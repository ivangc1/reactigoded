import type { AnchorHTMLAttributes, HTMLAttributes, Ref } from "react";
import { Slot } from "@/components/Slot";
import { cn } from "@/utils/cn";

interface CommonProps {
  /** Marca la página en la que estás (`aria-current="page"`). */
  active?: boolean | undefined;
}

type AsAnchor = CommonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    asChild?: false | undefined;
    ref?: Ref<HTMLAnchorElement> | undefined;
  };

type AsSpan = CommonProps &
  HTMLAttributes<HTMLSpanElement> & {
    href?: undefined;
    /**
     * Pasa su aspecto y sus atributos al elemento que lleva dentro, como el enlace
     * de tu router, en vez de pintar uno propio.
     */
    asChild?: boolean | undefined;
    ref?: Ref<HTMLSpanElement> | undefined;
  };

export type BreadcrumbItemProps = AsAnchor | AsSpan;

/**
 * BreadcrumbItem — un nivel de un `Breadcrumb`. Con `href` es un enlace; sin él,
 * un texto. El de la página en la que estás lleva `active`, sea lo que sea.
 *
 * @server-safe
 *
 * @example
 * migas.map(({ texto, href }, i) => (
 *   <BreadcrumbItem key={href} href={href} active={i === migas.length - 1}>
 *     {texto}
 *   </BreadcrumbItem>
 * ));
 *
 * // Con el enlace de un router:
 * <BreadcrumbItem asChild>
 *   <Link href="/facturas">Facturas</Link>
 * </BreadcrumbItem>
 */
export function BreadcrumbItem({
  active,
  asChild,
  className,
  children,
  "aria-current": ariaCurrent = active ? "page" : undefined,
  ...rest
}: BreadcrumbItemProps) {
  const shared = {
    "aria-current": ariaCurrent,
    className: cn(
      "ig-breadcrumb-item",
      active && String(ariaCurrent) !== "false" && "ig-breadcrumb-item-active",
      className,
    ),
  };
  if (asChild) {
    return (
      <Slot {...rest} {...shared}>
        {children}
      </Slot>
    );
  }
  return rest.href !== undefined ? (
    <a {...rest} {...shared}>
      {children}
    </a>
  ) : (
    <span {...rest} {...shared}>
      {children}
    </span>
  );
}
