import type { AnchorHTMLAttributes, HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

interface CommonProps {
  /** Marca la página en la que estás (`aria-current="page"`). */
  active?: boolean | undefined;
}

type AsAnchor = CommonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    ref?: Ref<HTMLAnchorElement> | undefined;
  };

type AsSpan = CommonProps &
  HTMLAttributes<HTMLSpanElement> & {
    href?: undefined;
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
 */
export function BreadcrumbItem(props: BreadcrumbItemProps) {
  const { active, className, children, ...rest } = props;
  const shared = {
    "aria-current": rest["aria-current"] ?? (active ? "page" : undefined),
    className: cn(
      "ig-breadcrumb-item",
      active && "ig-breadcrumb-item-active",
      className,
    ),
  };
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
