import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

export interface NavbarActionsProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * NavbarActions — los botones del final de la barra: entrar, la cuenta, el tema…
 *
 * @server-safe
 */
export function NavbarActions({ className, ...rest }: NavbarActionsProps) {
  return <div {...rest} className={cn("ig-navbar-actions", className)} />;
}
