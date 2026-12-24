"use client";

import {
  useContext,
  useEffect,
  useId,
  type HTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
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
  const id = idProp ?? fallbackId;
  const setLabelIds = useContext(MenuGroupContext)?.setLabelIds;

  useEffect(() => {
    if (!setLabelIds) return;
    setLabelIds((ids) => [...ids, id]);
    return () => {
      setLabelIds((ids) => ids.filter((otro) => otro !== id));
    };
  }, [id, setLabelIds]);

  return (
    <div
      ref={ref}
      id={setLabelIds ? id : idProp}
      className={cn("ig-menu-label", className)}
      {...rest}
    >
      {children}
    </div>
  );
}
