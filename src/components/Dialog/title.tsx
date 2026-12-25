"use client";

import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { openFragments } from "@/utils/flattenChildren";

type HtmlElement = ReactElement<
  { id?: string | undefined; role?: string | undefined; children?: ReactNode },
  string
>;

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"];

/** Lo que se pulsa o se escribe. Los enlaces, aparte: van también en mitad de un texto. */
const CONTROL_TAGS = "button details input select summary textarea".split(" ");
const CONTROL_ROLES =
  "button checkbox combobox grid listbox menu menubar menuitem menuitemcheckbox menuitemradio option radio radiogroup scrollbar searchbox slider spinbutton switch tab tablist textbox toolbar tree treegrid treeitem".split(" ");
/** Lo que no se lee como parte de un texto: eso, los enlaces, lo que se reproduce y lo que avisa o mide. */
const ASIDE_TAGS = [
  ...CONTROL_TAGS,
  ..."a audio embed iframe label meter object output progress video".split(" "),
];
const ASIDE_ROLES = [...CONTROL_ROLES, ..."alert link log meter progressbar status timer".split(" ")];

const CONTROLS = toSelector(CONTROL_TAGS, CONTROL_ROLES);
const LINKS = toSelector(["a"], ["link"]);
const ASIDE = toSelector(ASIDE_TAGS, ASIDE_ROLES);
const HIDDEN = '[aria-hidden="true"], [hidden]';

function toSelector(tags: string[], roles: string[]): string {
  return [...tags, ...roles.map((role) => `[role="${role}"]`)].join();
}

/** Dentro de un `<span>` no serían HTML válido. */
const BLOCKS =
  "address article aside blockquote div dl fieldset figure footer form header hr main menu nav ol p pre search section table ul".split(" ");

function isHtml(node: ReactNode): node is HtmlElement {
  return isValidElement(node) && typeof node.type === "string";
}

function isHeading(node: HtmlElement): boolean {
  return HEADINGS.includes(node.type) || node.props.role === "heading";
}

/** Texto que se ve: el espacio suelto entre dos elementos de un flex, no. */
function isText(node: ReactNode): boolean {
  return typeof node !== "object" && String(node).trim() !== "";
}

/** Lo que no es texto: lo que se lee aparte y los componentes (`DialogClose`, uno tuyo…). */
function isAside(node: ReactNode): boolean {
  if (!isHtml(node)) return isValidElement(node);
  return ASIDE_TAGS.includes(node.type) || ASIDE_ROLES.includes(node.props.role ?? "");
}

/** Lo que no se junta con el texto de al lado: un bloque, o un `<span>` que solo agrupa botones. */
function standsAlone(node: ReactNode): node is HtmlElement {
  if (!isHtml(node)) return false;
  if (node.type !== "span") return BLOCKS.includes(node.type);
  const inside = openFragments(node.props.children);
  return inside.some((child) => isAside(child) || standsAlone(child)) && !inside.some(isText);
}

interface MarkedTitle {
  /** Lo que se pinta: los hijos, con los ids que faltaban. */
  content: ReactNode;
  /** Los ids de lo que puede ser el título. */
  ids: string[];
  /** Si son de encabezados: entonces lo son seguro. */
  headings: boolean;
}

/**
 * Pone un id a lo que puede ser el título entre los hijos de la cabecera: los encabezados,
 * también los que van dentro de otro elemento. Si no hay, el texto y los elementos que no se
 * leen aparte. Cada tramo con texto va en un `<span>`: en el flex de la cabecera, los trozos
 * de `Editar a <b>Ana</b>` irían cada uno por su lado.
 *
 * Lo que devuelve tiene la misma forma haya título o no. Si llega después, los botones siguen
 * siendo los mismos para React, y el que tenga el foco no lo pierde.
 */
export function markTitle(children: ReactNode, baseId: string): MarkedTitle {
  const ids: string[] = [];
  const nextId = () => `${baseId}-titulo-${String(ids.length)}`;
  const withId = (node: HtmlElement) => {
    const id = node.props.id ?? nextId();
    ids.push(id);
    return cloneElement(node, { id });
  };

  const markHeadings = (nodes: ReturnType<typeof openFragments>): typeof nodes =>
    nodes.map((node) => {
      if (!isHtml(node) || isAside(node)) return node;
      if (isHeading(node)) return withId(node);
      const inside = openFragments(node.props.children);
      return inside.some((child) => isValidElement(child))
        ? cloneElement(node, undefined, markHeadings(inside))
        : node;
    });
  const nodes = markHeadings(openFragments(children));
  if (ids.length > 0) return { content: nodes, ids, headings: true };

  // Solo texto, o una sola cosa: no hay nada que separar.
  const elements = nodes.filter((node) => isValidElement(node));
  if (elements.length === 0 || (elements.length === 1 && !nodes.some(isText))) {
    return { content: nodes, ids, headings: false };
  }

  const content: ReactNode[] = [];
  let run: typeof nodes = [];
  const closeRun = () => {
    if (run.some(isText)) {
      const id = nextId();
      ids.push(id);
      content.push(
        <span key={id} id={id}>
          {run}
        </span>,
      );
    } else {
      content.push(...run.map((node) => (isHtml(node) ? withId(node) : node)));
    }
    run = [];
  };
  for (const node of nodes) {
    if (isAside(node)) {
      closeRun();
      content.push(node);
    } else if (standsAlone(node)) {
      closeRun();
      content.push(withId(node));
    } else {
      run.push(node);
    }
  }
  closeRun();
  return { content, ids, headings: false };
}

/** Si de aquí se lee algo más que lo que se lee aparte. */
function saysMore(node: Node): boolean {
  if (!(node instanceof Element)) return node instanceof Text && node.data.trim() !== "";
  if (node.matches(`${ASIDE}, ${HIDDEN}`)) return false;
  if ([...node.childNodes].some(saysMore)) return true;
  // El nombre de una imagen, no el de un grupo de botones.
  return node.matches('[aria-label], [alt]:not([alt=""])') && node.querySelector(ASIDE) === null;
}

/** Si alguno de sus hijos solo lleva cosas de esas. */
function groups(header: Element, selector: string): boolean {
  return [...header.children].some(
    (el) => !saysMore(el) && (el.matches(selector) || el.querySelector(selector) !== null),
  );
}

/**
 * Los ids de lo que da nombre al diálogo, separados por espacios; si no encuentra el título,
 * el de la cabecera entera. La mira ya pintada: hasta entonces no se sabe si un componente es
 * texto o un botón.
 */
export function readTitle(header: Element, { ids, headings }: MarkedTitle): string {
  if (headings) return ids.join(" ");
  const marked = [...header.children].filter((el) => ids.includes(el.id));
  const found = marked.some(saysMore);
  // El texto que pinta un componente no lleva id. Es el título si no hay otro, y parte de él
  // si no hay botones de los que separarlo.
  const loose = [...header.childNodes].some(
    (node) => !(marked as Node[]).includes(node) && saysMore(node),
  );
  if (loose && (!found || !groups(header, ASIDE))) return header.id;
  // Lo que aún no dice nada también cuenta, menos los botones: su texto puede llegar después,
  // y entonces la cabecera no se vuelve a pintar.
  const notTitle = found ? ASIDE : `${CONTROLS}, ${LINKS}`;
  const title = marked.filter(
    (el) => saysMore(el) || !(el.matches(HIDDEN) || el.querySelector(notTitle) !== null),
  );
  return title.map((el) => el.id).join(" ") || header.id;
}

/**
 * Si esto da nombre al diálogo y lleva botones dentro, para avisar en desarrollo. En un
 * encabezado se entiende que es aposta, y un enlace en mitad del texto es parte del título.
 */
export function mixesButtons(label: Element | null): boolean {
  const header = label?.closest(".ig-dialog-header");
  if (!label || !header || label.matches(toSelector(HEADINGS, ["heading"]))) return false;
  return (
    label.querySelector(CONTROLS) !== null || (label === header && groups(header, LINKS))
  );
}
