/**
 * Lo que se escribe entre corchetes en un prefijo: `[&>svg]:`, `not-[.activo]:`, `data-[lado=derecha]:`,
 * `[@media(width>=900px)]:`.
 *
 * Un selector mal escrito no se nota: va dentro de un `:is()`, y el navegador se salta lo que no entiende sin decir nada.
 * Una condición mal escrita, tampoco: no se cumple nunca. Por eso se miran aquí enteros, y el que no vale da un aviso. Lo
 * único que se les pasa es una palabra que no existe, `:hovr` o `(orientacion:portrait)`: cada año hay nuevas.
 */
import { RESERVED } from "./letter.ts";

const QUOTED = /"[^"]*"|'[^']*'/g;

/**
 * Lo que en CSS va entre comillas, con `&`, `:`, `=` y los paréntesis por su código. Ahí son letras como las demás, y así
 * nada de lo que viene detrás las toma por parte del selector.
 */
const asLetters = (text: string): string => text.replace(/[&:=()]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `);

/** Si cierra todos los paréntesis y corchetes que abre. Con miles, unos dentro de otros, Lightning CSS se cae: aquí caben cien. */
function isBalanced(css: string): boolean {
  let rest = css;
  for (let level = 0; level < 100; level++) rest = rest.replace(/\([^()[\]]*\)|\[[^()[\]]*\]/g, "");
  return !/[()[\]]/.test(rest);
}

/** `_` es un espacio, y `\_`, un guion bajo. `null` si abre o cierra algo de más: rompería la hoja. */
function readTyped(text: string): string | null {
  const css = text.replace(/\\?_/g, (mark) => (mark === "_" ? " " : "_"));
  const rest = css.replace(QUOTED, "");
  // Un carácter de control no se escribe, y más abajo se usan como marcas.
  return /[\\\p{Cc}]/u.test(css) || /[{};"']|\/\*/.test(rest) || !isBalanced(rest) ? null : css.replace(QUOTED, asLetters);
}

// ─── Los selectores ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Una letra de un nombre. En CSS vale cualquiera que no sea de ASCII. */
const LETTER = String.raw`[\w\P{ASCII}-]`;
const NAME = String.raw`(?:--|-?[a-zA-Z_\P{ASCII}])${LETTER}*`;
/** `*|a`: de cualquier espacio de nombres. De uno solo, `svg|a`, haría falta un `@namespace`. */
const SPACE = String.raw`(?:\*?\|)?`;
const ATTRIBUTE = new RegExp(String.raw`\[\s*${SPACE}${NAME}\s*(?:[~|^$*]?=\s*(?:"[^"]*"|'[^']*')\s*[iIsS]?\s*)?\]`, "gu");
/** Un valor sin comillas: `[data-n=3]`, `[type=button i]`. */
const UNQUOTED = /(\[[^"'=[\]]*=\s*)([^\s"'=[\]][^"'[\]]*?)((?:\s+[iIsS])?\s*\])/g;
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

/** Los que no llevan paréntesis: `:first-child(2)` no es nada. */
const NEVER_CALLED = new RegExp(
  `^:(?:${ACTIONS}|(?:first|last|only)-(?:child|of-type)|(?:in|out-of)-range|read-(?:only|write)|(?:user-)?(?:in)?valid|any-link|` +
    "autofill|checked|default|defined|disabled|empty|enabled|fullscreen|indeterminate|link|modal|open|optional|placeholder-shown|" +
    "popover-open|required|root|scope|target|visited)$",
);

/** Si vale lo que lleva dentro `:name()`. */
function takes(name: string, inside: string): boolean {
  if (NEVER_CALLED.test(name)) return false;
  const allowed = INSIDES[name];
  // `:part(caja)` lleva dos `:`, y `::not(.a)`, uno.
  if (!allowed) return inside.trim() !== "" && !((name.startsWith("::") ? name.slice(1) : `:${name}`) in INSIDES);
  // CSS no admite un `:has()` dentro de otro. Y en un pseudoelemento, `&` no sería la clase.
  if (name === ":has" ? inside.includes(HAS) : name.startsWith("::") && inside.includes("&")) return false;
  const [, step = inside, of] = (name.endsWith("-child") && OF.exec(inside)) || [];
  return allowed.test(step) && (of === undefined || SELECTORS.test(of));
}

/** Si en todos hace falta la clase, `&`. En `& > b, p`, no: el segundo es cualquier `<p>` de la página. */
const needClass = (selectors: string): boolean => selectors.split(",").every((one) => one.includes("&"));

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
      // `:is(&, p)` y `:not(&)` los cumple quien no lleva la clase.
      const own = name !== "not" && needClass(inside) ? "&" : "";
      return own + (name === "has" || inside.includes(HAS) ? HAS : DONE);
    });
  }
  return rest;
}

/** El de `:nth-child(2n of p)`. */
const OF_WHICH = new RegExp(String.raw`(?<=:nth-(?:last-)?child\([^()"'[]*\s)of(?!${LETTER})`, "giu");
const LANGUAGE = String.raw`(?:${NAME}|"[\w*-]+"|'[\w*-]+')`;
const LANGUAGES = new RegExp(String.raw`:lang\(\s*(${LANGUAGE}(?:\s*,\s*${LANGUAGE})*)\s*\)`, "gu");

/** Lo escrito, como lo entiende un navegador. */
const inCss = (text: string): string =>
  (readTyped(text) ?? "")
    // `[data-n=3]` no vale en CSS, y `[data-n="3"]`, sí.
    .replace(UNQUOTED, (_, start: string, value: string, end: string) => `${start}"${asLetters(value)}"${end}`)
    // `:NOT(.a)` es `:not(.a)`. Uno que empieza por `--` es de quien lo inventa.
    .replace(/:(?!--)[a-z-]+/gi, (name) => name.toLowerCase())
    // En mayúsculas, Chrome no lo entiende.
    .replace(OF_WHICH, "of")
    // Hay cuatro pseudoelementos que también se escriben con un solo `:`.
    .replace(/(?<!:):(?=(?:before|after|first-line|first-letter)(?![\w-]))/g, "::")
    // `:lang(es, "en")`: Chrome solo admite un idioma, y sin comillas. Lightning CSS hace lo mismo.
    .replace(LANGUAGES, (_, all: string) => {
      const each = all.split(",").map((one) => `:lang(${one.trim().replace(/["']/g, "").replace("*", String.raw`\*`)})`);
      return each.length > 1 ? `:is(${each.join(", ")})` : each.join("");
    });

/** El de `[&>svg]:`, con `&` donde va la clase, y el pseudoelemento aparte: va el último, y es de un solo selector. */
export function readOwnSelector(text: string): { selector: string; part: string } | null {
  const css = inCss(text);
  const [, before = css, part = ""] = /^(.*?)(::.*)$/.exec(css) ?? [];
  // `& ::before` es el de cualquiera de dentro: `& *::before`.
  const selector = part ? before.replace(/(?<=[\s>+~])$/, "*") : before;
  const own = reduce(selector);
  if (!SELECTORS.test(own) || !needClass(own)) return null;
  return !part || (!own.includes(",") && PSEUDO_ELEMENT.test(reduce(part))) ? { selector, part } : null;
}

/** El de `not-[.activo]:` o `group-[.activo]:`, que no habla de la clase. Ahí no vale un pseudoelemento. */
export function readSelector(text: string, { isRelative = false } = {}): string | null {
  const css = inCss(text);
  return !css.includes("&") && (isRelative ? RELATIVE : SELECTORS).test(reduce(css)) ? css : null;
}

/** El de `data-[lado=derecha]:`, `[data-lado="derecha"]`, o el de `nth-[2n+1]:`, `:nth-child(2n+1)`: una sola cosa. */
export function readSimple(text: string): string | null {
  const css = inCss(text);
  return [DONE, HAS].includes(reduce(css)) ? css : null;
}

// ─── Las condiciones ────────────────────────────────────────────────────────────────────────────────────────────────

const DIGITS = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`;
const NUMBER = String.raw`${DIGITS}(?:e[+-]?\d+)?`;
/** `900px`, `40rem`. */
const LENGTH = `${NUMBER}(?:r?(?:cap|ch|em|ex|ic|lh)|[dls]?v(?:[bhiw]|max|min)|cq(?:[bhiw]|max|min)|cm|in|mm|p[ctx]|q)`;

/** El nombre de un contenedor, pegado a lo que se le pregunta: `ficha(width>400px)`. Los otros dos son funciones. */
const NAMED = /^(@container (?!(?:scroll-state|style)\()[^\s()]+)(?=\()/i;
/** Unos paréntesis, con otros dentro. */
const NESTED = [1, 2, 3, 4].reduce((inner) => String.raw`\((?:[^()]|${inner})*\)`, String.raw`\([^()]*\)`);
/** El signo de una suma, como el de `40rem+1px`, o el espacio de delante de una coma. En un nombre, `min-width`, o en `style()`, no. */
const PLUS = new RegExp(String.raw`(style${NESTED}|${NAME})|(${LENGTH}|${NUMBER}|\))\s*([+-])\s*|\s+,`, "giu");

/**
 * CSS pide un espacio a cada lado de `and`, de `+` y de `-`, y otro detrás del nombre de un contenedor. Entre corchetes es
 * fácil dejárselo: `(width>=600px)and(width<900px)`, `(width<calc(40rem+1px))`, `ficha(width>400px)`. Y Lightning CSS no
 * entiende el que CSS admite delante de una coma: `mod(9px , 2px)`.
 */
function spaceOut(condition: string): string {
  const css = condition
    .replace(/\)(?=and|or)/gi, ") ")
    .replace(/(?<![\w:-])(and|or|not)\(/gi, "$1 (")
    .replace(NAMED, "$1 ");
  // Ahí puede ir cualquier cosa.
  if (/^@supports/i.test(css)) return css;
  return css.replace(PLUS, (whole, other: string | undefined, before: string, sign: string | undefined) =>
    other ? whole : sign ? `${before} ${sign} ` : ",",
  );
}

/** Un paréntesis que no lleva otro dentro, solo o de una función: `(width>=900px)`, `calc(1px + 2px)`. */
const GROUP = new RegExp(String.raw`(${NAME})?\(([^()]*)\)`, "gu");
const TEXT = "\u0006";
/** Lo que da una función: un número, una medida, o una suma de medidas, como `calc(1px + 2rem)`. */
const A_NUMBER = "\u0004";
const A_LENGTH = "\u0007";
const A_SUM = "\u0008";
/** Delante de lo que da un paréntesis que no pregunta nada, como el de una cuenta. Solo vale dentro de un valor. */
const OPEN = "\u0005";
/** Lo que se le pregunta a un contenedor de algo que no es su tamaño: `style(--tema:claro)`. */
const OTHER_QUERY = new RegExp(`(scroll-state|style)(${NESTED})`, "g");

const allOf = (one: string): string => String.raw`(?:(?:not\s+)?${one}|${one}(?:\s+and\s+${one})+|${one}(?:\s+or\s+${one})+)`;
const QUERY = allOf(DONE);
const QUERIES = only(QUERY);
const SCREEN = String.raw`(?:(?:not|only)\s+)?(?:all|print|screen|speech)(?:\s+and\s+(?:not\s+${DONE}|${DONE}(?:\s+and\s+${DONE})*))?`;
const CONDITIONS: Record<string, RegExp> = {
  container: only(String.raw`(?:(?!${RESERVED})${NAME}(?:\s+${QUERY})?|${QUERY})`),
  media: listOf(`(?:${SCREEN}|${QUERY})`),
};

const WRITTEN = `(?:${NUMBER}|e|pi)`;
const FACTOR = `${OPEN}?(?:${WRITTEN}|${A_NUMBER})`;
/** Solo se divide entre un número escrito: Lightning CSS para si es cero, y el que sale de otra cuenta podría serlo. */
const DIVIDED = String.raw`(?:\s*/\s*(?:(?=[+-]?[\d.]{0,20}[1-9])${DIGITS}(?:e[+-]?\d)?|e|pi))*`;
/** Algo multiplicado o dividido por números: `2/3*60rem`. */
const times = (one: string): string => String.raw`(?:${FACTOR}${DIVIDED}\s*\*\s*)*${one}${DIVIDED}(?:\s*\*\s*${FACTOR}${DIVIDED})*`;
const AND = String.raw`\s+[+-]\s+`;
const ONE_LENGTH = times(`${OPEN}?(?:${LENGTH}|${A_LENGTH})`);
const ONE_SUM = times(`${OPEN}?${A_SUM}`);
const IS_LENGTH = only(ONE_LENGTH);

/** Lo que se le da a una función: números escritos, ángulos, medidas o números que salen de otra cuenta. */
const GIVEN = {
  n: only(WRITTEN),
  a: only(`${NUMBER}(?:deg|grad|rad|turn)`),
  // Una suma puede llevar dentro otra, y no dos: con `(1px + 2rem) + (3vw + 1em)`, Lightning CSS se cae sin decir nada.
  m: only(`(?:${ONE_SUM}|${ONE_LENGTH}(?:${AND}${ONE_SUM})?)(?:${AND}${ONE_LENGTH})*`),
  c: only(`${times(FACTOR)}(?:${AND}${times(FACTOR)})*`),
};
/**
 * Cuáles admite cada función, y cuántos. Hay dos cosas que CSS admite y Lightning CSS no siempre: el signo de una medida, y
 * el mayor o el menor de unos números que salen de otra cuenta.
 */
const MATH = new RegExp(
  "^(?:(?:abs|calc) [cmn]|clamp (?:m{3}|n{3})|(?:cos|sin|tan) [acn]|(?:exp|sign|sqrt) [cn]|hypot (?:m+|[cn]+)|log [cn]{1,2}|" +
    "(?:max|min) (?:m+|n+)|(?:mod|rem|round) (?:m{2}|[cn]{2})|pow [cn]{2})$",
);

/** Lo que da una función. Con una que no esté aquí, como `var()`, la condición no se cumpliría nunca. */
function solve(name: string, inside: string): string {
  // `round(up, 10vw, 1rem)`: antes de los valores dice hacia dónde.
  const values = (name === "round" ? inside.replace(/^\s*(?:down|nearest|to-zero|up)\s*,/, "") : inside).split(",");
  const given = values.map((value) => Object.entries(GIVEN).find(([, kind]) => kind.test(value))?.[0] ?? "?").join("");
  if (!MATH.test(`${name} ${given}`)) return WRONG;
  if (!given.includes("m")) return A_NUMBER;
  // Estas, con un solo valor, dan ese valor.
  return given === "m" && /^(?:calc|hypot|max|min)$/.test(name) && !IS_LENGTH.test(inside) ? A_SUM : A_LENGTH;
}

const SIZE = String.raw`${LENGTH}|[${A_LENGTH}${A_SUM}]|[+-]?(?:0+(?:\.0+)?|\.0+)(?:e[+-]?\d{1,2})?`;
const POSITIVE = `(?!-)${NUMBER}`;
/** Un número escrito, o el que da una función. */
const AMOUNT = `(?:${POSITIVE}|${A_NUMBER})`;
const RATIO = String.raw`${AMOUNT}(?:\s*/\s*${AMOUNT})?`;

/** Lo que va delante del nombre en `min-width:900px`. WebKit, y hoy nadie más, lo pone detrás del suyo: `-webkit-min-device-pixel-ratio:2`. */
const LIMIT = "m(?:in|ax)-";

/** Lo que se mide: `width`, `width>=900px`, `900px<=width`, `400px<=width<900px`, `min-width:900px`. */
function measured(name: string, value: string): string {
  const [one, much] = [String.raw`(?:${name})\s*`, String.raw`\s*(?:${value})\s*`];
  const compared = String.raw`(?:[<>]=?|=)`;
  const between = String.raw`<=?\s*${one}<=?${much}|>=?\s*${one}>=?${much}`;
  const limited = name.startsWith("-webkit-") ? name.replace("-webkit-", `$&${LIMIT}`) : `${LIMIT}(?:${name})`;
  return String.raw`${one}(?:(?:${compared}|:)${much})?|${much}(?:${compared}\s*${one}|${between})|${limited}\s*:${much}`;
}

/** Lo que se pregunta con una palabra: `hover`, `orientation:landscape`. */
const said = (name: string): string => String.raw`${name}(?:\s*:\s*${NAME})?`;

/** @param measures  Lo que se mide, y con qué. @param others  Lo demás. */
function questions(measures: Record<string, string>, others: string): RegExp {
  const names = Object.keys(measures).join("|");
  const each = Object.entries(measures).map(([name, value]) => measured(name, value));
  return only(`(?:${each.join("|")}|(?!(?:-[a-z]+-)?${LIMIT}|(?:${names})(?!${LETTER}))(?:${others}))`);
}

/** `display:grid`, `--color:`. */
const DECLARATION = String.raw`(?:--${LETTER}*\s*:|${NAME}\s*:\s*[^\s!])[^!]*(?:!\s*important\s*)?`;

/** Lo que va entre paréntesis. Las cuentas, solo donde Lightning CSS sabe leerlas: donde no, pararía la compilación. */
const FEATURES: Record<string, RegExp> = {
  container: questions({ "(?:block|inline)-size|height|width": SIZE, "aspect-ratio": RATIO }, said("orientation")),
  media: questions(
    {
      "(?:device-)?(?:height|width)": SIZE,
      "(?:device-)?aspect-ratio": RATIO,
      "-moz-device-pixel-ratio": AMOUNT,
      "-webkit-device-pixel-ratio": AMOUNT,
      "resolution": `${POSITIVE}(?:dpcm|dpi|dppx|x)`,
      "color(?:-index)?|monochrome|(?:horizontal|vertical)-viewport-segments": String.raw`[+-]?\d+`,
    },
    // De las palabras no se mira cuál es, que cada año hay más. Los de un solo navegador también se preguntan con un 1.
    String.raw`(?:grid|-${NAME})(?:\s*:\s*[01])?|(?!(?:(?:block|inline)-size|grid)(?!${LETTER}))${said(NAME)}`,
  ),
  "scroll-state": only(said(NAME)),
  "style": only(`(?:${DECLARATION}|${NAME})`),
  "supports": only(DECLARATION),
};

/** Una dirección bien escrita: `url(a.png)`, `url('a b.png')`. @param start  Por lo que tiene que empezar. */
const urls = (start = ""): RegExp =>
  new RegExp(String.raw`\burl\(\s*(?:${start}[^\s"'()]*|"${start}[^"]*"|'${start}[^']*')\s*\)`, "g");
const URLS = urls();
/** Las que no dependen de dónde esté la hoja: `/img/a.png`, `#a`, `https://…`. */
const ABSOLUTE_URLS = urls(String.raw`(?:[#/]|[a-z][a-z\d+.-]*(?::|\\3a ))`);

/** Lo que da una función donde no se mide nada. `selector(…)` pregunta algo, y las demás solo valen dentro de un valor. */
function called(name: string, at: string): string {
  if (name === "url") return WRONG;
  return at === "supports" ? DONE : OPEN;
}

/** @param at  De qué es: `media`, `style`. */
function isCondition(css: string, at: string): boolean {
  const isMeasured = at === "container" || at === "media";
  let left = at === "container" ? css.replace(OTHER_QUERY, (_, name: string, inside: string) => (isCondition(inside, name) ? DONE : WRONG)) : css;
  for (let before = ""; before !== left; ) {
    before = left;
    left = left.replace(GROUP, (_, name: string | undefined, inside: string) => {
      if (inside.includes(WRONG)) return WRONG;
      if (name) return isMeasured ? solve(name, inside) : called(name, at);
      if (QUERIES.test(inside) || FEATURES[at]?.test(inside)) return DONE;
      return isMeasured ? OPEN + solve("calc", inside) : OPEN;
    });
  }
  return (CONDITIONS[at] ?? QUERIES).test(left);
}

/** La de `[@media(width>=900px)]:`. */
export function readCondition(text: string): string | null {
  const css = spaceOut(readTyped(text) ?? "");
  const [, at = "", rest = ""] = /^@(container|media|supports)(?![\w-])(.*)$/i.exec(css) ?? [];
  // Mayúsculas o minúsculas, aquí da igual: `AND` es `and`.
  const name = at.toLowerCase();
  // En `style()`, con una ruta relativa, Vite 8 para la compilación: no sabe desde dónde buscarla.
  const plain = rest.replace(name === "container" ? ABSOLUTE_URLS : URLS, TEXT).replace(QUOTED, TEXT);
  return isCondition(plain.toLowerCase(), name) ? css : null;
}
