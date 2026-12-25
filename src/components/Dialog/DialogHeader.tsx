"use client";

import { useCallback, useId, useRef, type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { composeRefs } from "@/components/Slot";
import { useDialogContextOptional } from "./DialogContext";
import { markTitle, readTitle } from "./title";

export interface DialogHeaderProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * DialogHeader — la cabecera: el título y, si quieres, un `<DialogClose />`. El diálogo
 * se llama como el título, sin lo que digan los botones.
 *
 * El título es el `<h2>` (o cualquier `h1`–`h6`) que pongas dentro. Si no hay, el texto y
 * los elementos que no se pulsan ni agrupan botones.
 *
 * @example
 * <DialogHeader>
 *   <h2>Editar el perfil</h2>
 *   <DialogClose />
 * </DialogHeader>
 */
export function DialogHeader({
  className,
  children,
  id: idProp,
  ref,
  ...rest
}: DialogHeaderProps) {
  const fallbackId = useId();
  const id = idProp ?? fallbackId;
  const setTitleIds = useDialogContextOptional()?.setTitleIds;
  const innerRef = useRef<HTMLDivElement>(null);
  const title = markTitle(children, id);

  // De layout, para que el diálogo ya tenga nombre cuando se abre. Y cada vez que se
  // pinta: depende de lo que pinten los componentes de dentro.
  useIsoLayoutEffect(() => {
    if (innerRef.current) setTitleIds?.(readTitle(innerRef.current, title));
  });
  useIsoLayoutEffect(
    () => () => {
      setTitleIds?.(null);
    },
    [setTitleIds],
  );

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => composeRefs(innerRef, ref)?.(node),
    [ref],
  );

  return (
    <div
      ref={setRefs}
      id={id}
      className={cn("ig-dialog-header", className)}
      {...rest}
    >
      {title.content}
    </div>
  );
}
