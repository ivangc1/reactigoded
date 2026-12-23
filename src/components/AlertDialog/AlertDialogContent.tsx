"use client";

import type { Ref } from "react";
import { DialogContent, type DialogContentProps } from "@/components/Dialog";
// Deep import deliberado: ver la nota de AlertDialogClose.tsx.
import { useDialogContextRequired } from "@/components/Dialog/DialogContext";

export interface AlertDialogContentProps extends DialogContentProps {
  ref?: Ref<HTMLDialogElement> | undefined;
}

/**
 * AlertDialogContent — un diálogo que pide una decisión: borrar algo, salir sin
 * guardar. Es un `DialogContent`, con sus mismas props y tres diferencias:
 *
 * - Lleva `role="alertdialog"`: el lector de pantalla avisa de que es importante.
 * - Pulsar fuera no lo cierra, porque hay que elegir. `closeOnBackdrop` lo cambia.
 *   Escape sí lo cierra, como «Cancelar».
 * - Al abrirse se lee también el mensaje: su descripción (`aria-describedby`) es el
 *   `<AlertDialogBody>`, vaya donde vaya dentro del contenido. La tuya gana.
 *
 * El foco va al primer botón: pon «Cancelar» delante, o pásalo en `initialFocus`,
 * para que un Enter de más no borre nada.
 *
 * Al cerrarse, el foco vuelve a lo que lo abrió. Si ya no está, porque era de la fila
 * que se acaba de borrar, se pierde: llévalo a otro sitio en `onClose` (segundo
 * ejemplo).
 *
 * @example
 * <AlertDialog>
 *   <AlertDialogTrigger asChild>
 *     <Button variant="danger">Borrar</Button>
 *   </AlertDialogTrigger>
 *   <AlertDialogContent>
 *     <AlertDialogHeader>
 *       <h2>¿Borrar el informe?</h2>
 *     </AlertDialogHeader>
 *     <AlertDialogBody>No se puede deshacer.</AlertDialogBody>
 *     <AlertDialogFooter>
 *       <AlertDialogClose asChild>
 *         <Button variant="secondary">Cancelar</Button>
 *       </AlertDialogClose>
 *       <AlertDialogClose asChild>
 *         <Button variant="danger" onClick={borrar}>Sí, borrar</Button>
 *       </AlertDialogClose>
 *     </AlertDialogFooter>
 *   </AlertDialogContent>
 * </AlertDialog>
 *
 * @example
 * // `titulo` es el `<h1 ref={titulo} tabIndex={-1}>` de la lista.
 * <AlertDialogContent
 *   onClose={() => {
 *     if (document.activeElement === document.body) titulo.current?.focus();
 *   }}
 * >
 */
export function AlertDialogContent({
  closeOnBackdrop = false,
  role = "alertdialog",
  ref,
  "aria-describedby": describedByProp,
  ...rest
}: AlertDialogContentProps) {
  const { bodyIds } = useDialogContextRequired();
  const describedBy =
    describedByProp ?? (bodyIds.length > 0 ? bodyIds.join(" ") : undefined);

  // `exactOptionalPropertyTypes`: spreadeamos `ref` y `aria-describedby`
  // solo si están definidos para no pasar `undefined` a props que el target
  // tipa sin `| undefined`.
  return (
    <DialogContent
      {...rest}
      closeOnBackdrop={closeOnBackdrop}
      role={role}
      {...(describedBy !== undefined ? { "aria-describedby": describedBy } : {})}
      {...(ref ? { ref } : {})}
    />
  );
}
