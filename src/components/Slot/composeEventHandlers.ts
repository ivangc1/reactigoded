import type { SyntheticEvent } from "react";

/**
 * Junta dos handlers del mismo evento. Primero corre el del elemento y después el del
 * componente, si el primero no ha llamado a `preventDefault()`: así se puede impedir, por
 * ejemplo, que un botón cierre el diálogo cuando el formulario no vale.
 *
 * @internal
 * @server-safe
 */
export function composeEventHandlers<E extends SyntheticEvent>(
  theirs: ((event: E) => void) | undefined,
  ours: ((event: E) => void) | undefined,
): ((event: E) => void) | undefined {
  if (!theirs && !ours) return undefined;
  return (event) => {
    theirs?.(event);
    if (!event.defaultPrevented) ours?.(event);
  };
}

/**
 * Para lo que no se puede usar, en la fase de captura: el clic no llega a nadie. Ni sigue el
 * enlace, ni envía el formulario, ni lo oye quien lo escucha.
 *
 * @internal
 */
export function swallow(event: SyntheticEvent) {
  event.preventDefault();
  event.stopPropagation();
}
