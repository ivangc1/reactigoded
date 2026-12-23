"use client";

import { createContext, useContext } from "react";

export interface SidebarContextValue {
  /** Si la barra está plegada. */
  collapsed: boolean;
  /** Cambia el estado y llama a `onCollapsedChange`. */
  setCollapsed: (next: boolean) => void;
  /** Id del `<aside>`, para el `aria-controls` de `SidebarToggle`. */
  asideId: string;
}

export const SidebarContext = createContext<SidebarContextValue | null>(null);

/**
 * El estado de la `Sidebar` que lo envuelve. Es interno: una app que quiera leerlo o
 * guardarlo lo lleva ella, con `collapsed` y `onCollapsedChange`.
 */
export function useSidebar(): SidebarContextValue {
  const ctx = useContext(SidebarContext);
  if (!ctx) {
    throw new Error("SidebarToggle debe usarse dentro de <Sidebar>");
  }
  return ctx;
}
