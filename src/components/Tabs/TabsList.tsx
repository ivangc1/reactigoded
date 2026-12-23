"use client";

import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";
import { useTabs } from "./TabsContext";

export interface TabsListProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "role" | "aria-orientation"> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * TabsList — la lista de las pestañas (`role="tablist"`). Ponle un `aria-label`
 * que diga de qué son.
 */
export function TabsList({
  className,
  children,
  ref,
  ...rest
}: TabsListProps) {
  const { orientation } = useTabs();
  return (
    <div
      {...rest}
      ref={ref}
      role="tablist"
      aria-orientation={orientation}
      className={cn("ig-tabs-list", className)}
    >
      {children}
    </div>
  );
}
