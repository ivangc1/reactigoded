"use client";

import { useId, type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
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
  const addBody = useDialogContextOptional()?.addBody;
  const id = idProp ?? (addBody ? fallbackId : undefined);
  // De layout, para que el diálogo ya tenga descripción cuando se abre.
  useIsoLayoutEffect(() => {
    if (addBody && id !== undefined) return addBody(id);
  }, [addBody, id]);

  return (
    <div
      ref={ref}
      id={id}
      className={cn("ig-dialog-body", className)}
      {...rest}
    >
      {children}
    </div>
  );
}
