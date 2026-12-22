"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type Ref,
} from "react";
import {
  DialogBody,
  DialogContent,
  type DialogBodyProps,
  type DialogContentProps,
} from "@/components/Dialog";

export interface AlertDialogContentProps extends DialogContentProps {
  ref?: Ref<HTMLDialogElement> | undefined;
}

function esCuerpo(nodo: unknown): nodo is ReactElement<DialogBodyProps> {
  return isValidElement(nodo) && nodo.type === DialogBody;
}

/**
 * AlertDialogContent — el `<dialog>` HTML nativo con `role="alertdialog"`.
 *
 * Diferencias DS-wide respecto a `<DialogContent>`:
 *
 * 1. **`role="alertdialog"`** (vs `role="dialog"` automático del `<dialog>`).
 *    WAI-ARIA APG: `alertdialog` indica que el modal demanda atención
 *    del usuario y NO debe cerrarse sin decisión consciente. Browsers
 *    aplican `role="dialog"` por defecto al `<dialog>`; lo
 *    sobreescribimos explícitamente.
 *
 * 2. **`closeOnBackdrop={false}` por defecto** (vs `true` en
 *    `DialogContent`). Un AlertDialog típico ("¿Borrar permanentemente?")
 *    requiere un click consciente en Cancel/Confirm. Permitir cerrar por
 *    click outside ablanda la intención del role. El consumer puede
 *    sobreescribir pasando `closeOnBackdrop={true}` si su caso es más
 *    suave (ej. notice no destructivo).
 *
 * 3. **`aria-describedby` al mensaje.** El primer `<AlertDialogBody>` hijo
 *    directo es la descripción del alertdialog (recibe un `id` si no trae
 *    uno): el lector anuncia el mensaje junto al título al abrir, como pide
 *    el patrón APG. Un `aria-describedby` propio gana. `DialogContent` no lo
 *    hace: el cuerpo de un diálogo general puede ser un formulario entero.
 *
 * `closeOnEsc` sigue `true` por defecto — ESC es ergonómico universal
 * y los SR lo anuncian como cancel implícito; no contraviene el
 * carácter consciente del role.
 *
 * Composición: igual que DialogContent — `<AlertDialogHeader>`,
 * `<AlertDialogBody>`, `<AlertDialogFooter>` (todos aliases de los
 * componentes equivalentes de Dialog) más `<AlertDialogClose>`.
 *
 * Debe usarse dentro de `<AlertDialog>` (que es alias del Provider
 * `<Dialog>`).
 *
 * @example
 * <AlertDialog defaultOpen={false}>
 *   <AlertDialogTrigger className="ig-btn ig-btn-danger">
 *     Borrar permanentemente
 *   </AlertDialogTrigger>
 *   <AlertDialogContent>
 *     <AlertDialogHeader>
 *       <h2>Confirmar borrado</h2>
 *     </AlertDialogHeader>
 *     <AlertDialogBody>
 *       Esta acción es irreversible. ¿Continuar?
 *     </AlertDialogBody>
 *     <AlertDialogFooter>
 *       <AlertDialogClose asChild>
 *         <Button variant="secondary">Cancelar</Button>
 *       </AlertDialogClose>
 *       <AlertDialogClose asChild>
 *         <Button variant="danger">Sí, borrar</Button>
 *       </AlertDialogClose>
 *     </AlertDialogFooter>
 *   </AlertDialogContent>
 * </AlertDialog>
 */
export function AlertDialogContent({
  closeOnBackdrop = false,
  role = "alertdialog",
  ref,
  children,
  "aria-describedby": describedByProp,
  ...rest
}: AlertDialogContentProps) {
  const cuerpoId = useId();
  const hijos = Children.toArray(children);
  const cuerpo = describedByProp === undefined ? hijos.find(esCuerpo) : undefined;
  const contenido =
    cuerpo && cuerpo.props.id === undefined
      ? hijos.map((h) => (h === cuerpo ? cloneElement(cuerpo, { id: cuerpoId }) : h))
      : hijos;
  const describedBy = describedByProp ?? (cuerpo ? (cuerpo.props.id ?? cuerpoId) : undefined);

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
    >
      {contenido}
    </DialogContent>
  );
}
