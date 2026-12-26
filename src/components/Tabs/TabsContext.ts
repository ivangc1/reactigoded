"use client";

import { createContext, useContext } from "react";
import type { TabsOrientation } from "./Tabs";

/** Una pestaña montada. */
export interface MountedTab {
  node: HTMLButtonElement;
  value: string;
  disabled: boolean;
}

export interface TabsContextValue {
  /** `value` de la elegida. */
  selected: string;
  /** Elige otra. */
  setSelected: (value: string) => void;
  /** Prefijo de los `id` de las pestañas y los paneles. */
  baseId: string;
  /** Con qué flechas se recorre: ← y → o ↑ y ↓. */
  orientation: TabsOrientation;
  /** Un `TabsTrigger` se apunta al montarse y cuando cambia, y se borra con `null`. */
  register: (node: HTMLButtonElement, tab: MountedTab | null) => void;
  /** `value` de la única a la que se llega con Tab: la elegida, si se ve. */
  tabStop: string;
}

export const TabsContext = createContext<TabsContextValue | null>(null);

/**
 * Hook interno que expone el contexto de un `<Tabs>` a sus piezas.
 *
 * @throws Error si se usa fuera de `<Tabs>`.
 */
export function useTabs(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) {
    throw new Error(
      "Componentes TabsTrigger/TabsContent/TabsList deben usarse dentro de <Tabs>",
    );
  }
  return ctx;
}
