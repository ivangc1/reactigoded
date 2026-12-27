"use client";

import { useCallback, useContext, useId, useRef, type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { useShownPart } from "@/utils/useShownParts";
import { composeRefs } from "@/components/Slot";
import { MenuGroupContext } from "./MenuContext";

export interface MenuLabelProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * MenuLabel — etiqueta de un grupo de items. Dentro de un `MenuGroup` le da
 * nombre; suelta en el menú es texto y nada más.
 */
export function MenuLabel({
  className,
  children,
  id: idProp,
  ref,
  ...rest
}: MenuLabelProps) {
  const fallbackId = useId();
  const setLabel = useContext(MenuGroupContext)?.setLabel;
  const id = idProp ?? (setLabel ? fallbackId : undefined);
  const innerRef = useRef<HTMLDivElement>(null);
  useShownPart(setLabel, innerRef, id);

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => composeRefs(innerRef, ref)?.(node),
    [ref],
  );

  return (
    <div
      ref={setRefs}
      id={id}
      className={cn("ig-menu-label", className)}
      {...rest}
    >
      {children}
    </div>
  );
}
