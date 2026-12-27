"use client";

import { useCallback, useId, useRef, type HTMLAttributes, type Ref } from "react";
import { cn } from "@/utils/cn";
import { useShownPart } from "@/utils/useShownParts";
import { composeRefs } from "@/components/Slot";
import { useDialogContextOptional } from "./DialogContext";
import { markTitle, readTitle, titleVaries } from "./title";

export interface DialogHeaderProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * DialogHeader — la cabecera: el título y, si quieres, un `<DialogClose />`. El diálogo
 * se llama como el título, sin lo que digan los botones.
 *
 * El título es el `<h2>` (o cualquier `h1`–`h6`) que pongas dentro. Si no hay, el texto y
 * los elementos que no se pulsan ni agrupan botones. Lo que esté oculto solo cuenta si no se
 * ve nada más.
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
  const innerRef = useRef<HTMLDivElement>(null);
  const title = markTitle(children, id);

  useShownPart(useDialogContextOptional()?.headers, innerRef, id, {
    ids: (header, root) => readTitle(header, title, root),
    varies: (header) => titleVaries(header, title),
  });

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
