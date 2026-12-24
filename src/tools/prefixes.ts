/**
 * Los prefijos (`hover:`, `md:`, `dark:`, `group-hover:`…): cuándo hace efecto la clase que los lleva, y en qué elementos.
 *
 * QUIÉN GANA, si dos se contradicen. Un estado pesa como una clase más, así que `hover:ig-p-2` le gana a `ig-p-4` y a
 * `md:ig-p-4`. Una condición (la pantalla, el tema, el papel) no pesa. Entre dos que pesan lo mismo decide el estado de
 * más abajo en estas listas y, con los mismos estados, la condición de más abajo. Lo que un elemento dice de sus hijos
 * pesa como una clase, tenga los estados que tenga, y va delante de todo: pierde con lo que dicen ellos.
 */
import { LETTER } from "./letter.ts";
import { splitOutside } from "./splitOutside.ts";

/** Lo que un prefijo le hace a la regla de la clase. */
export interface Variant {
  /** Reglas `@` que la envuelven, de fuera adentro. */
  within?: string[];
  /** Un selector que cumple el elemento. Como es largo, envuelve a todas las reglas que lo piden: `… { &.dark\:ig-flex {} }`. */
  among?: string;
  /** Una condición sobre el elemento: `:hover`. */
  when?: string;
  /** A qué otros elementos pasa; `&` es el que lleva la clase: `& > *`. */
  move?: string;
  /** El pseudoelemento al que pasa: `::before`. */
  part?: string;
  /** Declaraciones que van delante de las de la clase. */
  also?: string;
}

export interface Prefix {
  kind: "children" | "state" | "condition";
  order: number;
  /** Casi siempre una. Si hay varias, se hace la regla con cada una. */
  variants: Variant[];
}

export interface Scales {
  screens: Record<string, string>;
  containers: Record<string, string>;
}

/** Prefijos parecidos. */
interface Family {
  /** Los que tienen un nombre fijo, del más débil al más fuerte. */
  names: string[];
  /** Su sitio en la familia y lo que hace, o `null` si no es de esta. */
  find: (name: string) => [place: number, ...variants: Variant[]] | null;
}

function list(entries: Record<string, Variant | Variant[]>): Family {
  const all = new Map(Object.entries(entries));
  const names = [...all.keys()];
  return {
    names,
    find(name) {
      const variants = all.get(name);
      return variants ? [names.indexOf(name), ...[variants].flat()] : null;
    },
  };
}

const QUOTED = /"[^"\\]*"|'[^'\\]*'/g;

/**
 * Lo que en CSS va entre comillas, con `&` y `:` por su código. Ahí son letras como las demás, y así nada de lo que viene
 * detrás las toma por parte del selector.
 */
const asLetters = (text: string): string => text.replace(/[&:]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `);

/** Lo que queda fuera de paréntesis y de corchetes. */
function outside(css: string): string {
  let rest = css;
  for (let before = ""; before !== rest; ) {
    before = rest;
    rest = rest.replace(/\([^()[\]]*\)|\[[^()[\]]*\]/g, "");
  }
  return rest;
}

/**
 * Lo que va entre corchetes. `_` es un espacio, y `\_`, un guion bajo. `null` si abre o cierra algo de más: rompería la
 * hoja.
 */
function readTyped(text: string): string | null {
  const css = text.replace(/\\?_/g, (mark) => (mark === "_" ? " " : "_"));
  const rest = css.replace(QUOTED, "");
  return /[{};"'\\]|\/\*/.test(rest) || /[()[\]]/.test(outside(rest)) ? null : css.replace(QUOTED, asLetters);
}

/** Hay cuatro pseudoelementos que también se escriben con un solo `:`. */
const withBothColons = (css: string): string => css.replace(/(?<!:):(?=(?:before|after|first-line|first-letter)(?![\w-]))/g, "::");

/** Un selector entre corchetes que no dice nada de la clase: `not-[.activo]:`, `group-[.activo]:`. Ahí no vale un pseudoelemento. */
function readSelector(text: string): string | null {
  const css = withBothColons(readTyped(text) ?? "");
  return css && !/&|::|^@/.test(css) ? css : null;
}

// ─── Los estados ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Valen solos y con `not-`, `has-`, `group-` y `peer-`. Algunos, también con `in-`. */
const STATES = new Map([
  ["first", ":first-child"],
  ["last", ":last-child"],
  ["only", ":only-child"],
  ["odd", ":nth-child(odd)"],
  ["even", ":nth-child(even)"],
  ["first-of-type", ":first-of-type"],
  ["last-of-type", ":last-of-type"],
  ["only-of-type", ":only-of-type"],
  ["empty", ":empty"],
  ["visited", ":visited"],
  ["target", ":target"],
  ["open", ":is([open], :popover-open, :open)"],
  ["enabled", ":enabled"],
  ["default", ":default"],
  ["checked", ":checked"],
  ["indeterminate", ":indeterminate"],
  ["placeholder-shown", ":placeholder-shown"],
  ["autofill", ":autofill"],
  ["optional", ":optional"],
  ["required", ":required"],
  ["valid", ":valid"],
  ["invalid", ":invalid"],
  ["user-valid", ":user-valid"],
  ["user-invalid", ":user-invalid"],
  ["in-range", ":in-range"],
  ["out-of-range", ":out-of-range"],
  ["read-only", ":read-only"],
  ["read-write", ":read-write"],
  ["focus-within", ":focus-within"],
  ["hover", ":hover"],
  ["focus", ":focus"],
  ["focus-visible", ":focus-visible"],
  ["active", ":active"],
  ["disabled", ":disabled"],
  ["inert", ":is([inert], [inert] *)"],
  // Detrás de `hover`: lo que está elegido lo sigue pareciendo con el puntero encima.
  ["aria-hidden", '[aria-hidden="true"]'],
  ["aria-readonly", '[aria-readonly="true"]'],
  ["aria-required", '[aria-required="true"]'],
  ["aria-current", '[aria-current]:where(:not([aria-current="false"]))'],
  ["aria-expanded", '[aria-expanded="true"]'],
  ["aria-checked", '[aria-checked="true"]'],
  ["aria-selected", '[aria-selected="true"]'],
  ["aria-pressed", '[aria-pressed="true"]'],
  ["aria-busy", '[aria-busy="true"]'],
  ["aria-invalid", '[aria-invalid]:where(:not([aria-invalid="false"]))'],
  ["aria-disabled", '[aria-disabled="true"]'],
]);
const STATE_NAMES = [...STATES.keys()];
/** El sitio de `has-*`: delante de los `aria-*`, para que lo apagado siga pareciéndolo. */
const HAS = STATE_NAMES.indexOf("inert") + 0.5;

/** Los que llevan algo detrás: `nth-3:`, `data-activo:`, `aria-[sort=ascending]:`, `has-checked:`, `not-[.activo]:`. */
const WITH_VALUE = new RegExp(String.raw`^(nth(?:-last)?(?:-of-type)?|aria|data|has|not)-(?:\[(.+)\]|(${LETTER}.*))$`, "u");
/** Cuáles de los hermanos: `2n+1`, `odd` o, solo entre los que cumplen algo, `2n of .activo`. */
const WHICH = /^(?:odd|even|[+-]?(?:\d+|\d*n(?:\s*[+-]\s*\d+)?))( of .+)?$/;
/** `state=open`, `sort="ascending"` o solo `activo`. */
const ATTRIBUTE = new RegExp(String.raw`^(${LETTER}+)(?:([~|^$*]?=)(["']?)([^"']+)\3)?$`, "u");

interface State {
  place: number;
  selector: string;
}

function findState(name: string): State | null {
  const own = STATES.get(name);
  if (own) return { place: STATE_NAMES.indexOf(name), selector: own };

  const [, kind = "", typed, rest = ""] = WITH_VALUE.exec(name) ?? [];
  if (kind === "aria" || kind === "data") {
    // `[data-n=3]` no vale en CSS: `[data-n="3"]`, sí.
    const [, attribute, is = "", , text = ""] = ATTRIBUTE.exec((typed ? readTyped(typed) : kind === "data" && rest) || "") ?? [];
    return attribute ? { place: STATE_NAMES.length, selector: `[${kind}-${attribute}${is && `${is}"${asLetters(text)}"`}]` } : null;
  }

  const value = typed && readSelector(typed);
  if (value === null) return null;
  if (kind === "has" || kind === "not") {
    const inner = value ? { place: 0, selector: value } : findState(rest);
    // CSS no admite un `:has()` dentro de otro.
    if (!inner || (kind === "has" && inner.selector.includes(":has("))) return null;
    return { place: kind === "has" ? HAS + inner.place / 1000 : inner.place, selector: `:${kind}(${inner.selector})` };
  }
  const [which, of] = WHICH.exec(value ?? (/^\d+$/.test(rest) ? rest : "")) ?? [];
  const isOfType = kind.endsWith("of-type");
  if (!kind || !which || (isOfType && of)) return null;
  return { place: STATE_NAMES.indexOf("only-of-type") + 0.5, selector: `:${kind}${isOfType ? "" : "-child"}(${which})` };
}

/** Las formas de un estado: una o, si mira el puntero, dos. */
function whileIn(state: State | null): ReturnType<Family["find"]> {
  if (!state) return null;
  const { place, selector } = state;
  if (!selector.includes(":hover")) return [place, { when: selector }];
  // En una pantalla táctil, `:hover` se queda en lo último que se tocó: allí nada tiene el puntero encima.
  const withPointer = { within: ["@media (hover: hover)"], when: selector };
  if (!selector.includes(":not(")) return [place, withPointer];
  const never = selector.replace(":hover", ":hover:not(*)");
  return [place, withPointer, { within: ["@media not (hover: hover)"], when: never }];
}

type FindState = (name: string) => State | null;
const inFamily = (find: FindState, names: string[] = []): Family => ({ names, find: (name) => whileIn(find(name)) });

/** El de otro elemento, con nombre o con un selector entre corchetes. `reach` va de ese elemento al de la clase. */
function stateOfAnother(name: string, reach: (selector: string) => string): State | null {
  const [, typed] = /^\[(.+)\]$/.exec(name) ?? [];
  const css = typed && readSelector(typed);
  const state = typed ? css && { place: STATE_NAMES.length, selector: `:is(${css})` } : findState(name);
  return state ? { ...state, selector: reach(state.selector) } : null;
}

/** Los que no cumple nunca `<html>`. Con uno que sí, como `in-hover:`, valdría en toda la página. */
const INSIDE = ["open", "target", "focus", "focus-visible", "valid", "invalid", "disabled"];

/** `in-disabled:`, dentro de algo que lo está. Como `group-disabled:`, sin tener que marcarlo. */
const inside: FindState = (name) => {
  const [, state = ""] = /^in-(.+)$/.exec(name) ?? [];
  const isNarrow = INSIDE.includes(state) || /^(?:aria-|data-|\[)/.test(state);
  return isNarrow ? stateOfAnother(state, (selector) => `:is(${selector} *)`) : null;
};

/** `group-hover:`, `peer-[.activo]:` y, con nombre, `group-hover/menu:`. */
const marked = (mark: "group" | "peer", reach: string): FindState => {
  const shape = new RegExp(String.raw`^${mark}-(.+?)(?:/(${LETTER}+))?$`, "u");
  return (name) => {
    const [, state = "", label] = shape.exec(name) ?? [];
    const own = `:where(.ig-${mark}${label ? String.raw`\/${label}` : ""})`;
    return stateOfAnother(state, (selector) => `:is(${own}${selector} ${reach})`);
  };
};
const inGroup = marked("group", "*");
const afterPeer = marked("peer", "~ *");

/** `not-checked:`, `not-group-open:`. */
const negated: FindState = (name) => {
  if (!name.startsWith("not-")) return null;
  const inner = name.slice("not-".length);
  const other = inside(inner) ?? inGroup(inner) ?? afterPeer(inner);
  return other ? { ...other, selector: `:not(${other.selector})` } : findState(name);
};

/** El que se escribe entero, con `&` donde va la clase: `[&>svg]:`, `[.barra_&]:`. */
const typedSelector: Family = {
  names: [],
  find(name) {
    const css = withBothColons(readTyped(/^\[([^@].*)\]$/.exec(name)?.[1] ?? "") ?? "");
    const [, before = css, part = ""] = /^(.*?)(::.*)$/.exec(css) ?? [];
    const selectors = splitOutside(before, ",");
    // En `[&>b,p]:`, el segundo sería cualquier `<p>` de la página.
    if (!selectors.every((selector) => selector.includes("&"))) return null;
    if (!part) return [0, { ...(css !== "&" && { move: css }) }];
    // Un pseudoelemento va el último, y es de un solo selector.
    if (selectors.length > 1 || /[^\w:-]/.test(outside(part))) return null;
    // `& ::before` es el de cualquiera de dentro: `& *::before`.
    const move = before.replace(/(?<=[\s>+~])$/, "*");
    return [0, { ...(move !== "&" && { move }), part }];
  },
};

// ─── Las condiciones ────────────────────────────────────────────────────────────────────────────────────────────────

/** Una caja más. Su texto se escribe en el HTML, `data-before="→"`, y un lector de pantalla no lo lee. */
const box = (side: "after" | "before"): Variant => ({ part: `::${side}`, also: `content: attr(data-${side}) / ""; ` });

const parts = list({
  "first-letter": { part: "::first-letter" },
  "first-line": { part: "::first-line" },
  // Safari no pinta la flecha de `<summary>` con `::marker`.
  marker: ["::marker", "::-webkit-details-marker"].flatMap((part) => [{ part }, { move: "& *", part }]),
  // En lo de dentro también: `igoded-base.css` le pone uno a cada elemento.
  selection: [{ part: "::selection" }, { move: "& *", part: "::selection" }],
  file: { part: "::file-selector-button" },
  placeholder: { part: "::placeholder" },
  backdrop: { part: "::backdrop" },
  "details-content": { part: "::details-content" },
  before: box("before"),
  after: box("after"),
});

/** CSS pide un espacio a cada lado de `and`, y entre corchetes es fácil dejárselo: `(width>=600px)and(width<900px)`. */
const spaceOut = (condition: string): string =>
  condition.replace(/\)(?=and|or)/g, ") ").replace(/(?<![\w:-])(and|or|not)\(/g, "$1 (");

/** `supports-backdrop-filter:`, `supports-[display:grid]:`. */
const supports: Family = {
  names: [],
  find(name) {
    const [, typed, property] = /^supports-(?:\[(.+)\]|([a-z-]+))$/.exec(name) ?? [];
    const css = typed ? readTyped(typed) : property;
    return css ? [0, { within: [`@supports (${/[:(]/.test(css) ? spaceOut(css) : `${css}: initial`})`] }] : null;
  },
};

/** De CSS, en píxeles: solo para ordenar. */
const inPixels = (width: string): number => Number.parseFloat(width) * (width.endsWith("em") ? 16 : 1);
export const isWidth = (text: string): boolean => /^(?:\d+|\d*\.\d+)(?:px|r?em)$/.test(text);
const WIDTH_NAME = new RegExp(String.raw`^(max-|min-)?(?:\[(.+)\]|([\w-]+))(?:/(\p{L}${LETTER}*))?$`, "u");

/**
 * `md:`, `max-md:` y, con otra medida, `min-[900px]:`. Con `@` delante, según el ancho del contenedor: `@md:`, `@md/ficha:`.
 * De ancho a estrecho los `max-` y de estrecho a ancho los demás: así gana siempre el más ajustado.
 */
function widths(steps: Record<string, string>, at: "@container" | "@media"): Family {
  const all = new Map(Object.entries(steps).sort(([, a], [, b]) => inPixels(a) - inPixels(b)));
  const own = at === "@media" ? "" : "@";
  const names = [...all.keys()].map((step) => own + step);
  return {
    names: [...names.toReversed().map((name) => `${own}max-${name.slice(own.length)}`), ...names],
    find(name) {
      if (!name.startsWith(own)) return null;
      const [, side, typed = "", step = "", label] = WIDTH_NAME.exec(name.slice(own.length)) ?? [];
      const width = side && isWidth(typed) ? typed : side !== "min-" && all.get(step);
      if (!width || (label && !own)) return null;
      const max = side === "max-";
      return [inPixels(width) * (max ? -1 : 1), { within: [`${at} ${label ? `${label} ` : ""}(width ${max ? "<" : ">="} ${width})`] }];
    },
  };
}

const media = (query: string): Variant => ({ within: [`@media ${query}`] });
const LIGHT = '[data-theme="light"]';
const DARK = '[data-theme="dark"]';
const LTR = '[dir="ltr"]';
const RTL = '[dir="rtl"]';
/** El elemento, o algo que lo contiene, es el último de esa cadena: `under(LIGHT, DARK)`, un oscuro dentro de un claro. */
const under = (...chain: string[]) => `${chain.join(" ")}, ${chain.join(" ")} *`;
/** De los dos, el más cercano es `one`. CSS no sabe cuál es el más cercano; así acierta hasta con seis, uno en otro. */
const nearest = (one: string, other: string): string => {
  const chains = [[one], [one, other, one], [one, other, one, other, one]];
  return `:where(${chains.map((chain) => `:is(${under(...chain)}):not(${under(...chain, other)})`).join(", ")})`;
};
const neither = (one: string, other: string): string => `:where(:not(${under(one)}, ${under(other)}))`;

const motionSafe = list({ "motion-safe": media("(prefers-reduced-motion: no-preference)") });

const surroundings = list({
  portrait: media("(orientation: portrait)"),
  landscape: media("(orientation: landscape)"),
  "any-pointer-fine": media("(any-pointer: fine)"),
  "any-pointer-coarse": media("(any-pointer: coarse)"),
  "pointer-fine": media("(pointer: fine)"),
  "pointer-coarse": media("(pointer: coarse)"),
  // Sin `:dir()`: para los navegadores que Vite supone, lo cambia por una lista de idiomas, y el atributo deja de contar.
  ltr: [{ among: nearest(LTR, RTL) }, { among: neither(LTR, RTL) }],
  rtl: { among: nearest(RTL, LTR) },
  // El mismo que pinta el DS: el del `data-theme` más cercano o, si no hay, el del sistema. En papel, siempre el claro.
  light: [
    { among: nearest(LIGHT, DARK) },
    { ...media("(prefers-color-scheme: light)"), among: neither(LIGHT, DARK) },
    media("print"),
  ],
  dark: [
    { ...media("not print"), among: nearest(DARK, LIGHT) },
    { ...media("screen and (not (prefers-color-scheme: light))"), among: neither(LIGHT, DARK) },
  ],
  starting: { within: ["@starting-style"] },
  // Lo que ha pedido la persona gana al tamaño y al tema.
  "motion-reduce": media("(prefers-reduced-motion: reduce)"),
  "contrast-less": media("(prefers-contrast: less)"),
  "contrast-more": media("(prefers-contrast: more)"),
  "forced-colors": media("(forced-colors: active)"),
  noscript: media("(scripting: none)"),
  print: media("print"),
});

/** La que se escribe entera: `[@media(display-mode:standalone)]:`. */
const typedCondition: Family = {
  names: [],
  find(name) {
    const css = readTyped(/^\[(@.+)\]$/.exec(name)?.[1] ?? "") ?? "";
    return /^@(?:media|supports|container)\b/.test(css) ? [0, { within: [spaceOut(css)] }] : null;
  },
};

/** Las que son justo lo contrario de otra. */
const OPPOSITES: Record<string, string> = {
  dark: "light",
  light: "dark",
  ltr: "rtl",
  rtl: "ltr",
  portrait: "landscape",
  landscape: "portrait",
  "motion-safe": "motion-reduce",
  "motion-reduce": "motion-safe",
};

/** Lo contrario de un ancho: `md` y `max-md`, `@min-[410px]/ficha` y `@max-[410px]/ficha`. */
const otherSide = (width: string): string =>
  width.replace(/^(@?)(max-|min-)?(?=(\[)?)/, (_, at: string, side?: string, typed?: string) => at + (side !== "max-" ? "max-" : typed ? "min-" : ""));

export function createPrefixes({ screens, containers }: Scales) {
  const families: [Prefix["kind"], Family][] = [
    ["children", list({ "**": { move: "& *" }, "*": { move: "& > *" } })],
    ["state", inFamily(negated)],
    [
      "state",
      inFamily(
        inside,
        INSIDE.map((state) => `in-${state}`),
      ),
    ],
    ["state", inFamily(inGroup)],
    ["state", inFamily(afterPeer)],
    ["state", inFamily(findState, STATE_NAMES)],
    ["state", typedSelector],
    ["condition", parts],
    ["condition", supports],
    ["condition", motionSafe],
    ["condition", widths(screens, "@media")],
    ["condition", widths(containers, "@container")],
    ["condition", surroundings],
    ["condition", typedCondition],
  ];
  const startOf = (i: number) => (i + 1) * 1_000_000;

  function find(name: string): Prefix | null {
    for (const [i, [kind, family]] of families.entries()) {
      const [place, ...variants] = family.find(name) ?? [];
      if (place !== undefined) return { kind, order: startOf(i) + place, variants };
    }
    return name.startsWith("not-") ? unless(name.slice("not-".length)) : null;
  }

  /** Lo contrario de una condición: `not-md:` es `max-md:`, y `not-print:`, lo que no es papel. */
  function unless(name: string): Prefix | null {
    if (name.startsWith("not-")) return null;
    const opposite = find(OPPOSITES[name] ?? otherSide(name));
    if (opposite) return opposite;
    const [{ within: [at = ""] = [], ...others } = {}, more] = find(name)?.variants ?? [];
    if (more || Object.keys(others).length > 0 || !/^@(?:media|supports) /.test(at) || name.startsWith("[")) return null;
    // Se cumple casi siempre: pierde con cualquier otra condición.
    const first = families.findIndex(([kind]) => kind === "condition");
    return { kind: "condition", order: startOf(first) - 1, variants: [{ within: [at.replace(" ", " not ")] }] };
  }

  return { names: families.flatMap(([, { names }]) => names), find };
}
