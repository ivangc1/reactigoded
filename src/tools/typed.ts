/**
 * Lo que se escribe entre corchetes en un prefijo: `[&>svg]:`, `not-[.activo]:`, `data-[lado=derecha]:`,
 * `[@media(width>=900px)]:`.
 *
 * Un selector mal escrito no se nota: va dentro de un `:is()`, y el navegador se salta lo que no entiende sin decir nada.
 * Una condición mal escrita, tampoco: no se cumple nunca. Por eso se miran aquí enteros, y el que no vale da un aviso. Lo
 * único que se les pasa es un nombre que no existe, `:hovr` o `(min-anchura:900px)`: cada año hay nuevos.
 */
const QUOTED = /"[^"]*"|'[^']*'/g;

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
function readTyped(text: string): string | null {
  const css = text.replace(/\\?_/g, (mark) => (mark === "_" ? " " : "_"));
  const rest = css.replace(QUOTED, "");
  return css.includes("\\") || /[{};"']|\/\*/.test(rest) || !isBalanced(rest) ? null : css.replace(QUOTED, asLetters);
}

// ─── Los selectores ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Una letra de un nombre. En CSS vale cualquiera que no sea de ASCII. */
const LETTER = String.raw`[\w\P{ASCII}-]`;
const NAME = String.raw`(?:--|-?[a-zA-Z_\P{ASCII}])${LETTER}*`;
/** `*|a`: de cualquier espacio de nombres. De uno solo, `svg|a`, haría falta un `@namespace`. */
const SPACE = String.raw`(?:\*?\|)?`;
const ATTRIBUTE = new RegExp(String.raw`\[\s*${SPACE}${NAME}\s*(?:[~|^$*]?=\s*(?:"[^"]*"|'[^']*')\s*[iI]?\s*)?\]`, "gu");
/** Un valor sin comillas: `[data-n=3]`, `[type=button i]`. */
const UNQUOTED = /(\[[^"'=[\]]*=\s*)([^\s"'=[\]][^"'[\]]*?)((?:\s+[iI])?\s*\])/g;
/** `:not(.activo)`, `::part(caja)`: algo que no lleva dentro otro igual. */
const CALL = new RegExp(String.raw`(::?)(${NAME})\(([^()]*)\)(?!${LETTER})`, "gu");
/** Lo que ya se ha mirado y está bien, y si es un `:has()`. */
const DONE = "\0";
const HAS = "\u0001";
const WRONG = "\u0002";
/** Detrás del nombre de un pseudoelemento, que llevaba paréntesis. */
const CALLED = "\u0003";

/** Los de las barras de desplazamiento, que en un elemento no dicen nada. */
const OF_BAR = "corner-present|decrement|double-button|end|horizontal|increment|no-button|single-button|start|vertical|window-inactive";
const SIMPLE = String.raw`(?:(?:[.#]|:(?!(?:${OF_BAR})(?!${LETTER})))${NAME}|[${DONE}${HAS}]|&(?!${LETTER}))`;
const COMPOUND = String.raw`(?:${SPACE}(?:${NAME}|\*)${SIMPLE}*|${SIMPLE}+)`;
const COMPLEX = String.raw`${COMPOUND}(?:(?:\s*[>+~]\s*|\s+)${COMPOUND})*`;
const only = (one: string, flags = "u"): RegExp => new RegExp(String.raw`^\s*${one}\s*$`, flags);
const listOf = (one: string): RegExp => only(String.raw`${one}(?:\s*,\s*${one})*`);
const SELECTORS = listOf(COMPLEX);
/** Los de dentro de `:has()`, que pueden empezar por `>`. */
const RELATIVE = listOf(String.raw`(?:[>+~]\s*)?${COMPLEX}`);
/** Las cajas de una transición: `*`, `portada`, `*.ficha`. */
const TRANSITION = only(String.raw`(?:(?:\*|${NAME})(?:\.${NAME})*|(?:\.${NAME})+)`);
/** Uno de cada tantos hermanos: `2n+1`, `odd`, `3`. */
const STEP = only(String.raw`(?:odd|even|[+-]?(?:\d+|\d*n(?:\s*[+-]\s*\d+)?))`, "iu");
/** `2n of .activo`: cuentan solo los que lo cumplen. */
const OF = new RegExp(String.raw`^(.*\s)of(?!${LETTER})(.*)$`, "u");

/** Lo que va entre los paréntesis de cada uno. Del que no esté aquí no se sabe nada, y le vale todo menos nada. */
const INSIDES: Record<string, RegExp> = {
  ":active-view-transition-type": listOf(NAME),
  ":dir": only("(?:ltr|rtl)", "iu"),
  ":has": RELATIVE,
  ":heading": listOf(String.raw`[+-]?\d+`),
  ":host": only(COMPOUND),
  ":host-context": only(COMPOUND),
  ":is": SELECTORS,
  ":lang": only(String.raw`(?:${NAME}|\\\*(?:-${LETTER}+)?)`),
  ":not": SELECTORS,
  ":nth-child": STEP,
  ":nth-last-child": STEP,
  ":nth-last-of-type": STEP,
  ":nth-of-type": STEP,
  ":state": only(NAME),
  // `url(…)` no es una función: es una dirección.
  ":url": /(?!)/,
  ":where": SELECTORS,
  "::cue": only(COMPOUND),
  "::cue-region": only(COMPOUND),
  "::highlight": only(NAME),
  "::part": only(String.raw`${NAME}(?:\s+${NAME})*`),
  "::picker": only(NAME),
  "::scroll-button": only(String.raw`(?:\*|${NAME})`),
  "::slotted": only(COMPOUND),
  "::view-transition-group": TRANSITION,
  "::view-transition-group-children": TRANSITION,
  "::view-transition-image-pair": TRANSITION,
  "::view-transition-new": TRANSITION,
  "::view-transition-old": TRANSITION,
};
/** De esos, los que también valen sin nada. */
const ALONE = [":heading", ":host", "::cue", "::cue-region"];
/** Uno sin paréntesis. */
const BARE = new RegExp(String.raw`::?${NAME}(?!\(|${LETTER})`, "gu");
/** `:not(:hover, :focus)`: solo estados. */
const ONLY_STATES = listOf(`(?::${NAME})+`);

/** Lo que hace quien mira: es lo que va detrás de un pseudoelemento, y de casi ninguno va nada más. */
const ACTIONS = "active|focus(?:-visible|-within)?|hover";
const states = (names = ACTIONS): string => `(?::(?:${names})(?!${LETTER}))*`;
/** Los que son de otra manera, y lo que va detrás de cada uno. */
const BEHIND: Record<string, string> = {
  // Nada: `::before:hover` no lo entiende ningún navegador.
  "after|backdrop|before|checkmark|first-letter|first-line|grammar-error|marker|picker-icon|placeholder": "",
  [`search-text|selection|spelling-error|target-text|view-transition|(?:cue|cue-region|highlight)${CALLED}`]: "",
  "-webkit-scrollbar(?:-[a-z-]+)?": states(`active|disabled|enabled|hover|${OF_BAR}`),
  "column": `(?:::scroll-marker${states(`${ACTIONS}|target-current`)})?`,
  "scroll-marker": states(`${ACTIONS}|target-current`),
  [`scroll-button${CALLED}`]: states(`${ACTIONS}|disabled|enabled`),
  [`view-transition-[a-z-]+${CALLED}`]: states("only-child"),
};
const OTHERWISE = Object.entries(BEHIND).map(([names, what]) => `(?:${names})(?!${LETTER}|${CALLED})${what}`);
const ANY_OTHER = `(?!(?:${Object.keys(BEHIND).join("|")}|part|slotted)(?!${LETTER}))${NAME}${CALLED}?${states()}`;
const ONE = `::(?:${[...OTHERWISE, ANY_OTHER].join("|")})`;
/** `::part(caja)` es un elemento entero: vale cualquier estado, menos los que dicen cuál es entre sus hermanos, y otro detrás. */
const PART = `::part${CALLED}(?::(?!(?:empty|root|(?:first|last|only)-(?:child|of-type)|${OF_BAR})(?!${LETTER}))${NAME})*(?:${ONE})?`;
const SLOTTED = `::slotted${CALLED}(?:(?=::(?:after|before|file-selector-button|marker|placeholder)(?!${LETTER}))${ONE})?`;
const PSEUDO_ELEMENT = new RegExp(`^(?:${PART}|${SLOTTED}|${ONE})$`, "u");

/** Si vale lo que lleva dentro `:name()`. */
function takes(name: string, inside: string): boolean {
  const allowed = INSIDES[name];
  // `:part(caja)` lleva dos `:`, y `::not(.a)`, uno.
  if (!allowed) return inside.trim() !== "" && !((name.startsWith("::") ? name.slice(1) : `:${name}`) in INSIDES);
  // CSS no admite un `:has()` dentro de otro.
  if (name === ":has" && inside.includes(HAS)) return false;
  const [, step = inside, of] = (name.endsWith("-child") && OF.exec(inside)) || [];
  return allowed.test(step) && (of === undefined || SELECTORS.test(of));
}

/** Quita, de dentro afuera, lo que va entre corchetes o paréntesis y está bien. Lo que está mal se queda, y así no vale. */
function reduce(css: string): string {
  let rest = css.replace(ATTRIBUTE, DONE).replace(BARE, (name) => (name in INSIDES && !ALONE.includes(name) ? WRONG : name));
  for (let before = ""; before !== rest; ) {
    before = rest;
    rest = rest.replace(CALL, (call: string, colons: string, name: string, inside: string) => {
      if (!takes(colons + name, inside)) return call;
      if (colons === "::") return `::${name}${CALLED}`;
      // Detrás de un pseudoelemento importa cuáles son.
      if (/^(?:is|not|where)$/.test(name) && ONLY_STATES.test(inside)) return inside.replace(/[\s,]/g, "");
      return name === "has" || inside.includes(HAS) ? HAS : DONE;
    });
  }
  return rest;
}

const LANGUAGE = String.raw`(?:${NAME}|"[\w*-]+"|'[\w*-]+')`;
const LANGUAGES = new RegExp(String.raw`:lang\(\s*(${LANGUAGE}(?:\s*,\s*${LANGUAGE})*)\s*\)`, "gu");

/** Lo escrito, como lo entiende un navegador. */
const inCss = (text: string): string =>
  (readTyped(text) ?? "")
    // `[data-n=3]` no vale en CSS, y `[data-n="3"]`, sí.
    .replace(UNQUOTED, (_, start: string, value: string, end: string) => `${start}"${asLetters(value)}"${end}`)
    // `:NOT(.a)` es `:not(.a)`. Uno que empieza por `--` es de quien lo inventa.
    .replace(/:(?!--)[a-z-]+/gi, (name) => name.toLowerCase())
    // Hay cuatro pseudoelementos que también se escriben con un solo `:`.
    .replace(/(?<!:):(?=(?:before|after|first-line|first-letter)(?![\w-]))/g, "::")
    // `:lang(es, "en")`: Chrome solo admite un idioma, y sin comillas. Lightning CSS hace lo mismo.
    .replace(LANGUAGES, (_, all: string) => {
      const each = all.split(",").map((one) => `:lang(${one.trim().replace(/["']/g, "").replace("*", String.raw`\*`)})`);
      return each.length > 1 ? `:is(${each.join(", ")})` : each.join("");
    });

/** El de `[&>svg]:`, con `&` donde va la clase, y el pseudoelemento aparte: va el último. */
export function readOwnSelector(text: string): { selector: string; part: string } | null {
  const css = inCss(text);
  const [, before = css, part = ""] = /^(.*?)(::.*)$/.exec(css) ?? [];
  // `& ::before` es el de cualquiera de dentro: `& *::before`.
  const selector = part ? before.replace(/(?<=[\s>+~])$/, "*") : before;
  return SELECTORS.test(reduce(selector)) && (!part || PSEUDO_ELEMENT.test(reduce(part))) ? { selector, part } : null;
}

/** El de `not-[.activo]:` o `group-[.activo]:`, que no habla de la clase. Ahí no vale un pseudoelemento. */
export function readSelector(text: string, { isRelative = false } = {}): string | null {
  const css = inCss(text);
  return !css.includes("&") && (isRelative ? RELATIVE : SELECTORS).test(reduce(css)) ? css : null;
}

/** El de `data-[lado=derecha]:`: `[data-lado="derecha"]`. */
export function readAttribute(text: string): string | null {
  const css = inCss(`[${text}]`);
  return reduce(css) === DONE ? css : null;
}

/** El de `nth-[2n+1]:`. */
export function readWhich(text: string, isOfType: boolean): string | null {
  const css = inCss(text);
  return !css.includes("&") && takes(isOfType ? ":nth-of-type" : ":nth-child", reduce(css)) ? css : null;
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
