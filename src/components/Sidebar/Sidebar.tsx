"use client";

import { useId, useMemo, type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { useControllableState } from "@/hooks/useControllableState";
import { SidebarContext } from "./SidebarContext";

export interface SidebarProps extends HTMLAttributes<HTMLElement> {
  /** Si está plegada. Con esta prop lo decides tú, y lo cambias en `onCollapsedChange`. */
  collapsed?: boolean | undefined;
  /** Si empieza plegada, cuando luego lo decide ella. Por defecto, `false`. */
  defaultCollapsed?: boolean | undefined;
  /** Se llama cuando el usuario la pliega (`true`) o la despliega (`false`). */
  onCollapsedChange?: ((collapsed: boolean) => void) | undefined;
  ref?: Ref<HTMLElement> | undefined;
}

/**
 * Sidebar — barra lateral que, plegada, deja solo los iconos.
 *
 * Llena la ventana de arriba abajo y se queda en ella al bajar por la página. Debajo de
 * una `Navbar` con `position="sticky"`, dile dónde empieza:
 * `--ig-sidebar-top: var(--ig-navbar-h)`. Cómo hacer que en una pantalla pequeña
 * empiece plegada está en igoded.es, en «Cookbook/Página con barra lateral».
 *
 * @example
 * <div style={{ display: "flex" }}>
 *   <Sidebar>
 *     <SidebarHeader icon="◆">Mi App</SidebarHeader>
 *     <SidebarNav>
 *       <SidebarItem href="/" icon="⌂" active>Inicio</SidebarItem>
 *     </SidebarNav>
 *     <SidebarFooter><SidebarToggle /></SidebarFooter>
 *   </Sidebar>
 *   <main>…</main>
 * </div>
 */
export function Sidebar({
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  id,
  className,
  "aria-label": ariaLabel = "Navegación lateral",
  ...rest
}: SidebarProps) {
  const generatedId = useId();
  const asideId = id ?? generatedId;
  const { value: collapsed, setValue: setCollapsed } = useControllableState<boolean>({
    component: "Sidebar",
    prop: "collapsed",
    value: collapsedProp,
    defaultValue: defaultCollapsed,
    onChange: onCollapsedChange,
  });

  const ctxValue = useMemo(
    () => ({ collapsed, setCollapsed, asideId }),
    [collapsed, setCollapsed, asideId],
  );

  return (
    <SidebarContext.Provider value={ctxValue}>
      <aside
        {...rest}
        id={asideId}
        aria-label={ariaLabel}
        className={cn(
          "ig-sidebar",
          collapsed && "ig-sidebar-collapsed",
          className,
        )}
      />
    </SidebarContext.Provider>
  );
}
