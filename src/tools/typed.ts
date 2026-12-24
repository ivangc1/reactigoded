/**
 * Lo que se escribe entre corchetes en un prefijo: `[&>svg]:`, `not-[.activo]:`, `data-[lado=derecha]:`,
 * `[@media(width>=900px)]:`.
 *
 * Un selector mal escrito no se nota: va dentro de un `:is()`, y el navegador se salta lo que no entiende sin decir nada.
 * Una condición mal escrita, tampoco: no se cumple nunca. Por eso se miran aquí enteros, y el que no vale da un aviso. Lo
 * único que se les pasa es un nombre que no existe, `:hovr` o `(min-anchura:900px)`: cada año hay nuevos.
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

// ─── Las condiciones ────────────────────────────────────────────────────────────────────────────────────────────────

/** Lo que se le puede preguntar a un contenedor de su tamaño. Delante va su nombre; delante de otra cosa, una función. */
const SIZE = String.raw`(?:not )?\(|[^()]*(?:[<>]|\b(?:aspect-ratio|block-size|height|inline-size|orientation|width)\b)`;
const NAMED = new RegExp(String.raw`^(@container (?!(?:anchored|scroll-state|style)\()[^\s()]+)(?=\((?:${SIZE}))`);

/**
 * CSS pide un espacio a cada lado de `and`, y otro detrás del nombre de un contenedor. Entre corchetes es fácil dejárselo:
 * `(width>=600px)and(width<900px)`, `ficha(width>400px)`.
 */
const spaceOut = (condition: string): string =>
  condition
    .replace(/\)(?=and|or)/g, ") ")
    .replace(/(?<![\w:-])(and|or|not)\(/g, "$1 (")
    .replace(NAMED, "$1 ");

/** Un paréntesis que no lleva otro dentro, solo o de una función: `(width>=900px)`, `calc(1px+2px)`. */
const GROUP = new RegExp(String.raw`(${NAME})?\(([^()]*)\)`, "gu");
const CALLED = "\u0002";
const WRONG = "\u0003";

const allOf = (one: string): string => String.raw`(?:(?:not\s+)?${one}|${one}(?:\s+and\s+${one})+|${one}(?:\s+or\s+${one})+)`;
const ANY = allOf(`[${DONE}${CALLED}]`);
const INSIDE = new RegExp(String.raw`^\s*${ANY}\s*$`, "u");
const CONDITIONS: Record<string, RegExp> = {
  container: listOf(String.raw`(?:(?!(?:and|none|not|or)\s)${NAME}(?:\s+${ANY})?|${ANY})`),
  media: listOf(
    String.raw`(?:(?:(?:not|only)\s+)?(?:all|print|screen|speech)(?:\s+and\s+(?:not\s+${DONE}|${DONE}(?:\s+and\s+${DONE})*))?|${allOf(DONE)})`,
  ),
  supports: INSIDE,
};

const FEATURE = new RegExp(String.raw`^${NAME}$`, "u");
const LIMIT = /^m(?:in|ax)-/;
const MEASURED = /^(?:m(?:in|ax)-)?(?:(?:device-)?(?:width|height)|inline-size|block-size|resolution)$/;
/** `900px`, `0`, `calc(1px+2px)`. Ni `900` ni `50%`. */
const MEASURE = new RegExp(String.raw`^(?:[+-]?[\d.]+(?:e\d+)?[a-z]+|0|${CALLED})$`, "i");

/** `hover`, `min-width:900px`, `400px<=width<900px`. En `@supports`, solo `display:grid`. */
function isFeature(css: string, at: string): boolean {
  const parts = css.split(/([:=]|[<>]=?)/).map((part) => part.trim());
  const [one = "", sign = "", two = "", again = ""] = parts;
  if (parts.includes("") || css.includes(WRONG)) return false;
  if (at === "supports") return sign === ":" && FEATURE.test(one);
  // Quitando los signos y las medidas, solo queda el nombre.
  const others = parts.filter((part, i) => i % 2 === 0 && !MEASURE.test(part));
  if (parts.some((part) => MEASURED.test(part)) && others.length > 1) return false;
  if (sign === ":") return FEATURE.test(one) && parts.length === 3;
  const isRange = (name: string): boolean => FEATURE.test(name) && !LIMIT.test(name);
  if (parts.length === 5) return isRange(two) && sign !== "=" && sign[0] === again[0];
  return parts.length < 5 && isRange(one) !== isRange(two);
}

/** La de `[@media(width>=900px)]:`. */
export function readCondition(text: string): string | null {
  const css = spaceOut(readTyped(text) ?? "");
  const [, at = "", rest = ""] = /^@(container|media|supports)(?![\w-])(.*)$/.exec(css) ?? [];
  let left = rest.replace(QUOTED, CALLED);
  for (let before = ""; before !== left; ) {
    before = left;
    left = left.replace(GROUP, (_, name: string | undefined, inside: string) => {
      // Con una variable o un porcentaje no se cumple nunca, salvo en `style()` y en `@supports`.
      if (at !== "supports" && name !== "style" && (name === "var" || inside.includes("%"))) return "%";
      if (name) return CALLED;
      return INSIDE.test(inside) || isFeature(inside, at) ? DONE : WRONG;
    });
  }
  return CONDITIONS[at]?.test(left) ? css : null;
}
