"use client";

import { useCallback, useId, useRef, type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { useShownPart } from "@/utils/useShownParts";
import { composeRefs } from "@/components/Slot";
import { useDialogContextOptional } from "./DialogContext";

export interface DialogBodyProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * DialogBody — el contenido. Si no cabe en la ventana, se desplaza él.
 *
 * Dentro de un `AlertDialogContent` es también su descripción: el lector de
 * pantalla lo lee al abrir, detrás del título.
 */
export function DialogBody({
  className,
  children,
  id: idProp,
  ref,
  ...rest
}: DialogBodyProps) {
  const fallbackId = useId();
  const setBody = useDialogContextOptional()?.setBody;
  const id = idProp ?? (setBody ? fallbackId : undefined);
  const innerRef = useRef<HTMLDivElement>(null);
  useShownPart(setBody, innerRef, id);

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => composeRefs(innerRef, ref)?.(node),
    [ref],
  );

  return (
    <div
      ref={setRefs}
      id={id}
      className={cn("ig-dialog-body", className)}
      {...rest}
    >
      {children}
    </div>
  );
}
