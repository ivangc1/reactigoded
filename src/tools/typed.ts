/**
 * Lo que se escribe entre corchetes en un prefijo: `[&>svg]:`, `not-[.activo]:`, `data-[lado=derecha]:`,
 * `[@media(width>=900px)]:`.
 *
 * Un selector mal escrito no se nota: va dentro de un `:is()`, y el navegador se salta lo que no entiende sin decir nada.
 * Por eso se mira aquí entero, y el que no vale da un aviso. Lo único que se le pasa es un estado que no existe, `:hovr`.
 */
const QUOTED = /"[^"\\]*"|'[^'\\]*'/g;

/**
 * Lo que en CSS va entre comillas, con `&`, `:`, `=` y los paréntesis por su código. Ahí son letras como las demás, y así
 * nada de lo que viene detrás las toma por parte del selector.
 */
const asLetters = (text: string): string => text.replace(/[&:=()]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `);

/** Si cierra todos los paréntesis y corchetes que abre. */
function isBalanced(css: string): boolean {
  let rest = css;
  for (let before = ""; before !== rest; ) {
    before = rest;
    rest = rest.replace(/\([^()[\]]*\)|\[[^()[\]]*\]/g, "");
  }
  return !/[()[\]]/.test(rest);
}

/** `_` es un espacio, y `\_`, un guion bajo. `null` si abre o cierra algo de más: rompería la hoja. */
export function readTyped(text: string): string | null {
  const css = text.replace(/\\?_/g, (mark) => (mark === "_" ? " " : "_"));
  const rest = css.replace(QUOTED, "");
  return /[{};"'\\]|\/\*/.test(rest) || !isBalanced(rest) ? null : css.replace(QUOTED, asLetters);
}

// ─── Los selectores ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Una letra de un nombre. En CSS vale cualquiera que no sea de ASCII. */
const LETTER = String.raw`[\w\P{ASCII}-]`;
const NAME = String.raw`(?:--|-?[a-zA-Z_\P{ASCII}])${LETTER}*`;
const ATTRIBUTE = new RegExp(String.raw`\[\s*${NAME}\s*(?:[~|^$*]?=\s*(?:"[^"]*"|'[^']*')\s*[iI]?\s*)?\]`, "gu");
/** Un valor sin comillas: `[data-n=3]`, `[type=button i]`. */
const UNQUOTED = /(\[[^"'=[\]]*=\s*)([^\s"'=[\]][^"'[\]]*?)((?:\s+[iI])?\s*\])/g;
/** `:not(.activo)`, `::part(caja)`: algo que no lleva dentro otro igual. */
const CALL = new RegExp(String.raw`(::?)(${NAME})\(([^()]*)\)`, "gu");
/** Lo que ya se ha mirado y está bien, y si es un `:has()`. */
const DONE = "\0";
const HAS = "\u0001";

const SIMPLE = String.raw`(?:[.#:]${NAME}|[${DONE}${HAS}]|&(?!${LETTER}))`;
const COMPOUND = String.raw`(?:(?:${NAME}|\*)${SIMPLE}*|${SIMPLE}+)`;
const COMPLEX = String.raw`${COMPOUND}(?:(?:\s*[>+~]\s*|\s+)${COMPOUND})*`;
const listOf = (one: string): RegExp => new RegExp(String.raw`^\s*${one}(?:\s*,\s*${one})*\s*$`, "u");
const SELECTORS = listOf(COMPLEX);
/** Los de dentro de `:has()`, que pueden empezar por `>`. */
const RELATIVE = listOf(String.raw`(?:[>+~]\s*)?${COMPLEX}`);
/** `:lang(es)`, `::part(caja fondo)`, `::scroll-button(*)`. */
const WORDS = new RegExp(String.raw`^\s*(?:\*|${NAME}(?:[\s.]+${NAME})*)\s*$`, "u");
/** Detrás de estos no va nada: `::before:hover` no lo entiende ningún navegador. */
const LAST = String.raw`(?:before|after|marker|placeholder|selection|backdrop|first-line|first-letter)(?!${LETTER})`;
const PSEUDO_ELEMENT = new RegExp(String.raw`^::(?:${LAST}|(?!${LAST})${NAME}(?:::?${NAME}|${DONE})*)$`, "u");

/** Cuáles de los hermanos: `2n+1`, `odd` o, solo entre los que cumplen algo, `2n of .activo`. */
const WHICH = new RegExp(String.raw`^\s*(?:odd|even|[+-]?(?:\d+|\d*n(?:\s*[+-]\s*\d+)?))\s*(?:\sof(?!${LETTER})(.+))?$`, "u");

function isWhich(css: string, isOfType: boolean): boolean {
  const [which, of] = WHICH.exec(css) ?? [];
  return which !== undefined && (of === undefined || (!isOfType && SELECTORS.test(of)));
}

/** Si vale lo que lleva dentro `:name()`. */
function takes(name: string, inside: string): boolean {
  if (name.startsWith("nth-")) return isWhich(inside, name.endsWith("of-type"));
  // CSS no admite un `:has()` dentro de otro.
  if (name === "has") return RELATIVE.test(inside) && !inside.includes(HAS);
  if (/^(?:is|not|where|host|host-context|slotted)$/.test(name)) return SELECTORS.test(inside);
  return WORDS.test(inside);
}

/** Quita, de dentro afuera, lo que va entre corchetes o paréntesis y está bien. Lo que está mal se queda, y así no vale. */
function reduce(css: string): string {
  let rest = css.replace(ATTRIBUTE, DONE);
  for (let before = ""; before !== rest; ) {
    before = rest;
    rest = rest.replace(CALL, (call: string, colons: string, name: string, inside: string) => {
      if (!takes(name, inside)) return call;
      if (colons === "::") return `::${name}${DONE}`;
      return name === "has" || inside.includes(HAS) ? HAS : DONE;
    });
  }
  return rest;
}

/** Pone las comillas que faltan en los atributos: `[data-n=3]` no vale en CSS, y `[data-n="3"]`, sí. */
const quote = (css: string): string =>
  css.replace(UNQUOTED, (_, start: string, value: string, end: string) => `${start}"${asLetters(value)}"${end}`);

/** Hay cuatro pseudoelementos que también se escriben con un solo `:`. */
const withBothColons = (css: string): string => css.replace(/(?<!:):(?=(?:before|after|first-line|first-letter)(?![\w-]))/g, "::");

/** El de `[&>svg]:`, con `&` donde va la clase, y el pseudoelemento aparte: va el último. */
export function readOwnSelector(text: string): { selector: string; part: string } | null {
  const css = withBothColons(quote(readTyped(text) ?? ""));
  const [, before = css, part = ""] = /^(.*?)(::.*)$/.exec(css) ?? [];
  // `& ::before` es el de cualquiera de dentro: `& *::before`.
  const selector = part ? before.replace(/(?<=[\s>+~])$/, "*") : before;
  return SELECTORS.test(reduce(selector)) && (!part || PSEUDO_ELEMENT.test(reduce(part))) ? { selector, part } : null;
}

/** El de `not-[.activo]:` o `group-[.activo]:`, que no habla de la clase. Ahí no vale un pseudoelemento. */
export function readSelector(text: string, { isRelative = false } = {}): string | null {
  const css = withBothColons(quote(readTyped(text) ?? ""));
  return !css.includes("&") && (isRelative ? RELATIVE : SELECTORS).test(reduce(css)) ? css : null;
}

/** El de `data-[lado=derecha]:`: `[data-lado="derecha"]`. */
export function readAttribute(text: string): string | null {
  const css = quote(readTyped(`[${text}]`) ?? "");
  return reduce(css) === DONE ? css : null;
}

/** El de `nth-[2n+1]:`. */
export function readWhich(text: string, isOfType: boolean): string | null {
  const css = quote(readTyped(text) ?? "");
  return !css.includes("&") && isWhich(reduce(css), isOfType) ? css : null;
}
