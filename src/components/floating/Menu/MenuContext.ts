"use client";

import { createContext, useContext, type CSSProperties, type RefObject } from "react";
import type { FloatingContext, useInteractions } from "@floating-ui/react";
import type { ShownParts } from "@/utils/useShownParts";

/** Lo que `Menu` reparte a sus partes. No se exporta: su forma puede cambiar. */
export interface MenuContextValue {
  open: boolean;
  /** Cambia `open` y avisa en `onOpenChange`. */
  setOpen: (next: boolean) => void;
  /** Si al elegir un item se cierra el menú. */
  closeOnSelect: boolean;
  /** Las tres juntan lo de Floating UI con las props de quien usa el menú. */
  getReferenceProps: ReturnType<typeof useInteractions>["getReferenceProps"];
  getFloatingProps: ReturnType<typeof useInteractions>["getFloatingProps"];
  getItemProps: ReturnType<typeof useInteractions>["getItemProps"];
  /** Los elementos de los `MenuItem`. `Menu` los ordena antes de leer cada tecla. */
  listRef: RefObject<Array<HTMLElement | null>>;
  /** Si se está escribiendo el nombre de un item para ir a él. */
  typingRef: RefObject<boolean>;
  /** La ref del botón. */
  setReference: (node: HTMLElement | null) => void;
  /** La ref de la lista. */
  setFloating: (node: HTMLElement | null) => void;
  /** Los elementos, y dónde ha quedado la lista. */
  context: FloatingContext<HTMLElement>;
  /** La posición de la lista. */
  floatingStyles: CSSProperties;
  /** De dónde cuelga la lista si no hay `container`: lo que da `portalRoot`. */
  root: HTMLElement | null | undefined;
}

export const MenuContext = createContext<MenuContextValue | null>(null);

/** Lo que un `MenuGroup` dice a lo que lleva dentro. `null` fuera de un grupo. */
export const MenuGroupContext = createContext<{
  /** Si sus opciones son de marcar varias. */
  multiple: boolean;
  /** Donde se apunta cada `MenuLabel`, que le da nombre. */
  labels: ShownParts;
} | null>(null);

/** El `Menu` de alrededor. Lanza un error si no lo hay. */
export function useMenu(): MenuContextValue {
  const ctx = useContext(MenuContext);
  if (!ctx) {
    throw new Error(
      "Componentes MenuTrigger/MenuContent/MenuItem deben usarse dentro de <Menu>",
    );
  }
  return ctx;
}
