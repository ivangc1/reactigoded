"use client";

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";
import { hasText } from "@/utils/hasText";
import { wrapText } from "@/utils/wrapText";
import { useSidebar } from "./SidebarContext";

export interface SidebarToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-expanded" | "aria-controls"> {
  /** Lo que se ve en el botón. Por defecto, `☰`. */
  children?: ReactNode | undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/**
 * SidebarToggle — el botón que pliega y despliega la `Sidebar` en la que está.
 *
 * Se llama «Barra lateral», plegada o no: cómo está lo dice `aria-expanded`. Si
 * cambias el `☰` por un texto, se llama como el texto. Tiene que ser texto
 * (`{t("plegar")}`): el que pinta un componente no lo ve.
 */
export function SidebarToggle({
  className,
  children,
  type = "button",
  "aria-label": ariaLabel = hasText(children) ? undefined : "Barra lateral",
  onClick,
  ...rest
}: SidebarToggleProps) {
  const { collapsed, setCollapsed, asideId } = useSidebar();
  return (
    <button
      {...rest}
      type={type}
      aria-label={ariaLabel}
      aria-expanded={!collapsed}
      aria-controls={asideId}
      className={cn("ig-btn ig-btn-outline ig-btn-block", className)}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) setCollapsed(!collapsed);
      }}
    >
      {hasContent(children) ? wrapText(children) : "☰"}
    </button>
  );
}
