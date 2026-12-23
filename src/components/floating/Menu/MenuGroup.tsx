"use client";

import { useMemo, useState, type HTMLAttributes, type Ref } from "react";
import { MenuGroupContext } from "./MenuContext";

export interface MenuGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  /**
   * Si pueden estar marcadas varias de sus opciones (los `MenuItem` con `checked`),
   * como las columnas que se ven en una tabla. Por defecto `false`: se elige una.
   *
   * Para marcarlas sin que el menú se cierre cada vez, `closeOnSelect={false}` en
   * `Menu`.
   */
  multiple?: boolean | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * MenuGroup — items que van juntos, `role="group"`. Se llama como la
 * `MenuLabel` que lleve dentro, sin escribir ids; si le pasas `aria-label` o
 * `aria-labelledby`, vale lo tuyo.
 *
 * Mete en uno cada conjunto de opciones (`MenuItem` con `checked`): es lo que dice
 * al lector de pantalla cuáles van juntas.
 *
 * @example
 * <MenuGroup>
 *   <MenuLabel>Ordenar por</MenuLabel>
 *   <MenuItem checked>Fecha</MenuItem>
 *   <MenuItem checked={false}>Nombre</MenuItem>
 * </MenuGroup>
 */
export function MenuGroup({ multiple = false, ref, ...rest }: MenuGroupProps) {
  const [labelIds, setLabelIds] = useState<string[]>([]);
  // `aria-labelledby` le ganaría al `aria-label` del consumer.
  const labelId = rest["aria-label"] ? undefined : labelIds[0];
  const group = useMemo(() => ({ multiple, setLabelIds }), [multiple]);

  return (
    <MenuGroupContext.Provider value={group}>
      <div
        {...rest}
        ref={ref}
        role="group"
        aria-labelledby={rest["aria-labelledby"] ?? labelId}
      />
    </MenuGroupContext.Provider>
  );
}
