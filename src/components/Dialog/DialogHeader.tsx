"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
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
 * `Tooltip`, `Button`, uno del consumer…) o un elemento HTML interactivo.
 */
function esControl(nodo: ReactNode): boolean {
  if (!isValidElement(nodo)) return false;
  return typeof nodo.type !== "string" || INTRINSECOS_INTERACTIVOS.has(nodo.type);
}

interface Titulo {
  /** Children a renderizar: los originales, o con ids/`<span>` añadidos. */
  contenido: ReactNode;
  /** IDREF(s) del título; `null` si la cabecera entera sirve de nombre. */
  ids: string | null;
  /** Hay controles pero ningún título reconocible: se usa la cabecera entera. */
  sinTitulo: boolean;
}

/**
 * Separa el título de los controles entre los hijos DIRECTOS de la cabecera.
 *
 * - Sin controles: la cabecera entera es el título y nada cambia.
 * - Con un `h1`–`h6`: el título son los encabezados (con el `id` que traigan
 *   o uno generado).
 * - Si no: el texto suelto (cada tramo seguido, dentro de un `<span>` con id,
 *   que en el flex de la cabecera ocupa el mismo hueco que el texto) y los
 *   elementos HTML no interactivos.
 */
function separarTitulo(children: ReactNode, baseId: string): Titulo {
  const hijos = Children.toArray(children);
  if (!hijos.some(esControl)) return { contenido: children, ids: null, sinTitulo: false };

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

  if (ids.length === 0) return { contenido: children, ids: null, sinTitulo: true };
  return { contenido, ids: ids.join(" "), sinTitulo: false };
}

/**
 * DialogHeader — cabecera del modal. Suele contener título + `DialogClose`.
 *
 * Registra en el `Dialog` padre el **título** como `aria-labelledby`, de modo
 * que el nombre accesible del diálogo es el título y no la cabecera entera
 * (con `<DialogClose />` dentro, el nombre era «Título Cerrar»):
 *
 * - si la cabecera solo tiene título (texto, `<h2>`…), es la cabecera;
 * - si tiene controles (`DialogClose`, un botón, un `Tooltip`…), son sus
 *   hijos directos `h1`–`h6`, o, si no hay, su texto suelto (envuelto en un
 *   `<span>` con id) y sus elementos HTML no interactivos.
 *
 * Si con controles no encuentra título (p. ej. solo componentes), usa la
 * cabecera entera y avisa en desarrollo: pon el título como texto o en un
 * `<h2>`. Si el consumer pasa `id` propio, ese tiene prioridad. Si pasa
 * `aria-labelledby` directamente a `DialogContent`, ese gana sobre todo lo
 * anterior.
 *
 * @example
 * <DialogHeader>Confirmar acción <DialogClose /></DialogHeader>
 * // → dialog "Confirmar acción"
 *
 * @example
 * <DialogHeader>
 *   <h2>Confirmar acción</h2>
 *   <DialogClose />
 * </DialogHeader>
 * // → dialog "Confirmar acción" (aria-labelledby apunta al h2)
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
  const setHeaderId = ctx?.setHeaderId;
  const currentHeaderId = ctx?.headerId;
  const setTitleIds = ctx?.setTitleIds;
  const { contenido, ids: titleIds, sinTitulo } = separarTitulo(children, id);

  // De layout, para que el diálogo ya tenga nombre cuando se abre.
  useIsoLayoutEffect(() => {
    if (!setHeaderId) return;
    if (
      import.meta.env.DEV &&
      currentHeaderId &&
      currentHeaderId !== id
    ) {
      console.warn(
        "[reactigoded] <Dialog> tiene más de un <DialogHeader>. Solo uno puede registrar aria-labelledby a la vez; el último monta gana y los anteriores quedan huérfanos. Asegúrate de tener un único header por Dialog.",
      );
    }
    setHeaderId(id);
    return () => {
      setHeaderId(null);
    };
    // currentHeaderId se lee solo en mount para detectar duplicados;
    // re-correr el effect en cada cambio de headerId provocaría
    // bucles cuando hay un único header (el setHeaderId de este
    // mismo header lo cambia).
  }, [id, setHeaderId]);

  // El título separado de los controles (ver `separarTitulo`). `null` deja
  // que el dialog use la cabecera entera (`headerId`).
  useIsoLayoutEffect(() => {
    if (!setTitleIds) return;
    setTitleIds(titleIds);
    return () => {
      setTitleIds(null);
    };
  }, [titleIds, setTitleIds]);

  const warnedRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (warnedRef.current) return;
    if (sinTitulo) {
      warnedRef.current = true;
      console.warn(
        "[reactigoded] <DialogHeader> tiene controles pero ningún título reconocible entre sus hijos directos (texto, h1–h6 u otro elemento HTML no interactivo): el diálogo toma como nombre accesible la cabecera entera, controles incluidos. Pon el título como texto o en un <h2>, o pasa aria-labelledby a <DialogContent>.",
      );
    }
  }, [sinTitulo]);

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
