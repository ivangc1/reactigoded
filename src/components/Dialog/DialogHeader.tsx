"use client";

import {
  cloneElement,
  isValidElement,
  useId,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { openFragments } from "@/utils/flattenChildren";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { useDialogContextOptional } from "./DialogContext";

export interface DialogHeaderProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement> | undefined;
}

const ENCABEZADOS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);
// Elementos HTML que son (o contienen) controles: nunca son parte del título.
const INTRINSECOS_INTERACTIVOS = new Set([
  "a",
  "audio",
  "button",
  "details",
  "embed",
  "iframe",
  "input",
  "label",
  "object",
  "select",
  "summary",
  "textarea",
  "video",
]);

type Intrinseco = ReactElement<{ id?: string | undefined }, string>;

function esIntrinseco(nodo: ReactNode): nodo is Intrinseco {
  return isValidElement(nodo) && typeof nodo.type === "string";
}

/**
 * Hijo directo que NO forma parte del título: un componente (`DialogClose`,
 * `Tooltip`, `Button`, uno tuyo…) o un elemento HTML interactivo.
 */
function esControl(nodo: ReactNode): boolean {
  if (!isValidElement(nodo)) return false;
  return typeof nodo.type !== "string" || INTRINSECOS_INTERACTIVOS.has(nodo.type);
}

interface Titulo {
  /** Children a renderizar: los originales, o con ids/`<span>` añadidos. */
  contenido: ReactNode;
  /** Los ids del título: los suyos, o el de la cabecera entera. */
  ids: string;
}

/**
 * Separa el título de los controles entre los hijos DIRECTOS de la cabecera, también
 * los que vienen en un Fragment.
 *
 * - Sin controles, o si no se encuentra el título: la cabecera entera es el
 *   título y nada cambia.
 * - Con un `h1`–`h6`: el título son los encabezados (con el `id` que traigan
 *   o uno generado).
 * - Si no: el texto suelto (cada tramo seguido, dentro de un `<span>` con id,
 *   que en el flex de la cabecera ocupa el mismo hueco que el texto) y los
 *   elementos HTML no interactivos.
 */
function separarTitulo(children: ReactNode, baseId: string): Titulo {
  const hijos = openFragments(children);
  if (!hijos.some(esControl)) return { contenido: children, ids: baseId };

  const hayEncabezado = hijos.some((h) => esIntrinseco(h) && ENCABEZADOS.has(h.type));
  const ids: string[] = [];
  const contenido: ReactNode[] = [];
  let tramo: (string | number)[] = [];
  const nuevoId = () => `${baseId}-titulo-${String(ids.length)}`;

  const cerrarTramo = () => {
    if (tramo.length === 0) return;
    if (tramo.join("").trim() === "") {
      contenido.push(...tramo);
    } else {
      const id = nuevoId();
      ids.push(id);
      contenido.push(
        <span key={id} id={id}>
          {tramo}
        </span>,
      );
    }
    tramo = [];
  };

  for (const hijo of hijos) {
    if (typeof hijo === "string" || typeof hijo === "number") {
      if (hayEncabezado) contenido.push(hijo);
      else tramo.push(hijo);
      continue;
    }
    cerrarTramo();
    const esTitulo =
      esIntrinseco(hijo) &&
      !INTRINSECOS_INTERACTIVOS.has(hijo.type) &&
      (!hayEncabezado || ENCABEZADOS.has(hijo.type));
    if (esTitulo) {
      const propio = hijo.props.id;
      const id = propio ?? nuevoId();
      ids.push(id);
      contenido.push(propio === undefined ? cloneElement(hijo, { id }) : hijo);
    } else {
      contenido.push(hijo);
    }
  }
  cerrarTramo();

  if (ids.length === 0) return { contenido: children, ids: baseId };
  return { contenido, ids: ids.join(" ") };
}

/**
 * DialogHeader — la cabecera: el título y, si quieres, un `<DialogClose />`. El diálogo
 * se llama como el título, sin lo que digan los botones.
 *
 * El título es el `<h2>` (o cualquier `h1`–`h6`) que pongas directamente dentro. Si no
 * hay, el texto suelto y los elementos que no se pulsan.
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
  const ctx = useDialogContextOptional();
  const setTitleIds = ctx?.setTitleIds;
  const { contenido, ids: titleIds } = separarTitulo(children, id);

  // De layout, para que el diálogo ya tenga nombre cuando se abre.
  useIsoLayoutEffect(() => {
    setTitleIds?.(titleIds);
    return () => {
      setTitleIds?.(null);
    };
  }, [titleIds, setTitleIds]);

  return (
    <div
      ref={ref}
      id={id}
      className={cn("ig-dialog-header", className)}
      {...rest}
    >
      {contenido}
    </div>
  );
}
