"use client";

import { useState, type HTMLAttributes, type Ref } from "react";
import { MenuGroupContext } from "./MenuContext";

export interface MenuGroupProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * MenuGroup — items que van juntos, `role="group"`. Se llama como la
 * `MenuLabel` que lleve dentro, sin escribir ids; si le pasas `aria-label` o
 * `aria-labelledby`, vale lo tuyo.
 *
 * Mete en uno cada conjunto de opciones excluyentes (`MenuItem` con
 * `active`): es lo que dice al lector de pantalla cuáles van juntas.
 *
 * @example
 * <MenuGroup>
 *   <MenuLabel>Ordenar por</MenuLabel>
 *   <MenuItem active>Fecha</MenuItem>
 *   <MenuItem active={false}>Nombre</MenuItem>
 * </MenuGroup>
 */
export function MenuGroup({ ref, ...rest }: MenuGroupProps) {
  const [labelIds, setLabelIds] = useState<string[]>([]);
  // `aria-labelledby` le ganaría al `aria-label` del consumer.
  const labelId = rest["aria-label"] ? undefined : labelIds[0];

  return (
    <MenuGroupContext.Provider value={setLabelIds}>
      <div
        {...rest}
        ref={ref}
        role="group"
        aria-labelledby={rest["aria-labelledby"] ?? labelId}
      />
    </MenuGroupContext.Provider>
  );
}
