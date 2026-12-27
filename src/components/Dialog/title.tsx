"use client";

import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { openFragments } from "@/utils/flattenChildren";
import { hidesSubtree, isHidden, isInvisible } from "@/utils/isHidden";
import { isElementNode, isTextNode } from "@/utils/nodes";

type Child = ReturnType<typeof openFragments>[number];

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

function toSelector(tags: string[], roles: string[]): string {
  return [...tags, ...roles.map((role) => `[role="${role}"]`)].join();
}

/** Dentro de un `<span>` no serían HTML válido. */
const BLOCKS =
  "address article aside blockquote div dl fieldset figure footer form header hgroup hr main menu nav ol p pre search section table ul".split(" ");

function isHtml(node: ReactNode): node is HtmlElement {
  return isValidElement(node) && typeof node.type === "string";
}

function isHeading(node: ReactNode): boolean {
  return isHtml(node) && (HEADINGS.includes(node.type) || node.props.role === "heading");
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
function standsAlone(node: ReactNode): boolean {
  if (!isHtml(node)) return false;
  if (node.type !== "span") return BLOCKS.includes(node.type);
  const inside = openFragments(node.props.children);
  return inside.some((child) => isAside(child) || standsAlone(child)) && !inside.some(isText);
}

interface MarkedTitle {
  /** Lo que se pinta: los hijos, con los ids que faltaban. */
  content: ReactNode;
  /** Los ids de los encabezados: el título, si se ve alguno. */
  headings: string[];
  /** Los de lo demás que puede serlo. */
  texts: string[];
}

/**
 * Pone un id a lo que puede ser el título entre los hijos de la cabecera: los encabezados,
 * también los que van dentro de otro elemento, el texto y los elementos que no se leen aparte.
 * Cada tramo con texto va en un `<span>`: en el flex de la cabecera, los trozos de
 * `Editar a <b>Ana</b>` irían cada uno por su lado.
 *
 * Lo que devuelve tiene la misma forma haya título o no. Si llega después, los botones siguen
 * siendo los mismos para React, y el que tenga el foco no lo pierde.
 */
export function markTitle(children: ReactNode, baseId: string): MarkedTitle {
  const headings: string[] = [];
  const texts: string[] = [];
  const addTo = (ids: string[], id: string) => {
    ids.push(id);
    return id;
  };
  const nextTextId = () => `${baseId}-texto-${String(texts.length)}`;
  const markText = (node: HtmlElement) =>
    cloneElement(node, { id: addTo(texts, node.props.id ?? nextTextId()) });

  const markHeadings = (node: Child): Child => {
    if (!isHtml(node) || isAside(node)) return node;
    if (isHeading(node)) {
      const id = node.props.id ?? `${baseId}-titulo-${String(headings.length)}`;
      return cloneElement(node, { id: addTo(headings, id) });
    }
    const inside = openFragments(node.props.children);
    return inside.some((child) => isValidElement(child))
      ? cloneElement(node, undefined, inside.map(markHeadings))
      : node;
  };

  // Solo texto, o una sola cosa: no hay nada que separar.
  const nodes = openFragments(children);
  const elements = nodes.filter((node) => isValidElement(node));
  if (elements.length === 0 || (elements.length === 1 && !nodes.some(isText))) {
    return { content: nodes.map(markHeadings), headings, texts };
  }

  const content: ReactNode[] = [];
  let run: Child[] = [];
  let runs = 0;
  const closeRun = () => {
    if (run.some(isText)) {
      // La `key` cuenta solo los tramos: si delante sale un párrafo, lo de dentro sigue siendo lo mismo.
      content.push(
        <span key={`tramo-${String(runs)}`} id={addTo(texts, nextTextId())}>
          {run}
        </span>,
      );
      runs += 1;
    } else {
      content.push(...run.map((node) => (isHtml(node) ? markText(node) : node)));
    }
    run = [];
  };
  for (const child of nodes) {
    const before = headings.length;
    const node = markHeadings(child);
    if (isAside(node) || isHeading(node)) {
      closeRun();
      content.push(node);
    } else if (isHtml(node) && (standsAlone(node) || headings.length > before)) {
      closeRun();
      content.push(markText(node));
    } else {
      run.push(node);
    }
  }
  closeRun();
  return { content, headings, texts };
}

/** Si de aquí se lee algo más que lo que se lee aparte. */
function saysMore(node: Node, root: Element): boolean {
  if (!isElementNode(node)) {
    if (!isTextNode(node) || node.data.trim() === "") return false;
    return !isInvisible(node.parentElement ?? root, root);
  }
  if (node.matches(ASIDE) || hidesSubtree(node)) return false;
  if ([...node.childNodes].some((child) => saysMore(child, root))) return true;
  // El nombre de una imagen, no el de un grupo de botones.
  return (
    node.matches('[aria-label], [alt]:not([alt=""])') &&
    node.querySelector(ASIDE) === null &&
    !isInvisible(node, root)
  );
}

/** Lo que casa con el selector dentro de `el`, menos lo oculto. */
function shown(el: Element, selector: string, root = el): Element[] {
  return [...el.querySelectorAll(selector)].filter((one) => !isHidden(one, root));
}

/** Si alguno de sus hijos solo lleva cosas de esas. */
function groups(header: Element, selector: string): boolean {
  const found = shown(header, selector);
  return [...header.children].some(
    (el) => !saysMore(el, header) && found.some((one) => el.contains(one)),
  );
}

/**
 * Los ids de lo que da nombre al diálogo, separados por espacios; si no encuentra el título,
 * el de la cabecera entera. La mira ya pintada: hasta entonces no se sabe si un componente es
 * texto o un botón, ni qué esconden los estilos. Lo oculto se leería, si se apunta a ello.
 *
 * @param root - Hasta dónde se mira si algo está oculto.
 */
export function readTitle(
  header: Element,
  { headings, texts }: MarkedTitle,
  root: Element,
): string {
  const says = (node: Node) => saysMore(node, root);
  const titles = shown(header, "[id]", root).filter((el) => headings.includes(el.id));
  if (titles.length > 0) return titles.map((el) => el.id).join(" ");
  const marked = [...header.children].filter((el) => texts.includes(el.id));
  const found = marked.some(says);
  // El texto que pinta un componente no lleva id. Es el título si no hay otro, y parte de él
  // si no hay botones de los que separarlo.
  const loose = [...header.childNodes].some(
    (node) => !(marked as Node[]).includes(node) && says(node),
  );
  if (loose && (!found || !groups(header, ASIDE))) return header.id;
  // No se ve nada que lo sea: el encabezado está solo para que se lea.
  if (!found && headings.length > 0) return headings.join(" ");
  // Lo que aún no dice nada también cuenta, menos los botones: su texto puede llegar después.
  const notTitle = found ? ASIDE : `${CONTROLS}, ${LINKS}`;
  const title = marked.filter(
    (el) => says(el) || !(isHidden(el, root) || el.querySelector(notTitle) !== null),
  );
  return title.map((el) => el.id).join(" ") || header.id;
}

/** Si lo que lea `readTitle` depende de lo que se vea. De un `<h2>` al lado de la ×, no. */
export function titleVaries(header: Element, { headings, texts }: MarkedTitle): boolean {
  const ids = [...headings, ...texts];
  // Lo que pinta un componente. Con `hidden`, como la descripción de un `Tooltip`, no se ve.
  const loose = [...header.children].some(
    (el) => !ids.includes(el.id) && !el.matches(`[hidden], ${ASIDE}`),
  );
  return ids.length > 1 || (ids.length === 1 && loose);
}

/**
 * Si esto da nombre al diálogo y lleva botones dentro, para avisar en desarrollo. En un
 * encabezado se entiende que es aposta, y un enlace en mitad del texto es parte del título.
 */
export function mixesButtons(label: Element | null): boolean {
  const header = label?.closest(".ig-dialog-header");
  if (!label || !header || label.matches(toSelector(HEADINGS, ["heading"]))) return false;
  return shown(label, CONTROLS).length > 0 || (label === header && groups(header, LINKS));
}
