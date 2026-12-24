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

function esEncabezado(nodo: ReactNode): nodo is Intrinseco {
  return esIntrinseco(nodo) && ENCABEZADOS.has(nodo.type);
}

/** Texto que se ve: el espacio suelto entre dos elementos de un flex, no. */
function esTexto(nodo: ReactNode): boolean {
  return typeof nodo !== "object" && String(nodo).trim() !== "";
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
 * - Con un `h1`–`h6`: el título son los encabezados (con el `id` que traigan
 *   o uno generado).
 * - Si no: los elementos HTML no interactivos y el texto suelto. Cada tramo con
 *   texto va en un `<span>` con id: en el flex de la cabecera, los trozos de
 *   `Editar a <b>Ana</b>` irían cada uno por su lado.
 * - Sin controles ni trozos que juntar, o si no se encuentra el título: la
 *   cabecera entera es el título y nada cambia.
 */
function separarTitulo(children: ReactNode, baseId: string): Titulo {
  const hijos = openFragments(children);
  const hayEncabezado = hijos.some(esEncabezado);
  const hayTrozos = !hayEncabezado && hijos.some(esTexto) && hijos.some(esIntrinseco);
  if (!hayTrozos && !hijos.some(esControl)) return { contenido: children, ids: baseId };

  const ids: string[] = [];
  const contenido: ReactNode[] = [];
  const nuevoId = () => `${baseId}-titulo-${String(ids.length)}`;
  const conId = (hijo: ReactNode) => {
    if (!esIntrinseco(hijo)) return hijo;
    const id = hijo.props.id ?? nuevoId();
    ids.push(id);
    return cloneElement(hijo, { id });
  };

  let tramo: typeof hijos = [];
  const cerrarTramo = () => {
    if (tramo.some(esTexto)) {
      const id = nuevoId();
      ids.push(id);
      contenido.push(
        <span key={id} id={id}>
          {tramo}
        </span>,
      );
    } else {
      contenido.push(...tramo.map(conId));
    }
    tramo = [];
  };

  for (const hijo of hijos) {
    if (hayEncabezado) {
      contenido.push(esEncabezado(hijo) ? conId(hijo) : hijo);
    } else if (esControl(hijo)) {
      cerrarTramo();
      contenido.push(hijo);
    } else {
      tramo.push(hijo);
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
