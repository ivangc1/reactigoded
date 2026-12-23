"use client";

import { DialogContent, type DialogContentProps } from "@/components/Dialog";
// Directo al fichero: el contexto no se exporta en `index.ts`.
import { useDialogContextRequired } from "@/components/Dialog/DialogContext";

export type AlertDialogContentProps = DialogContentProps;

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
 *   …
 * </AlertDialogContent>
 */
export function AlertDialogContent({
  closeOnBackdrop = false,
  role = "alertdialog",
  "aria-describedby": describedBy,
  ...rest
}: AlertDialogContentProps) {
  const { bodyIds } = useDialogContextRequired();
  return (
    <DialogContent
      {...rest}
      closeOnBackdrop={closeOnBackdrop}
      role={role}
      aria-describedby={describedBy ?? (bodyIds.join(" ") || undefined)}
    />
  );
}
