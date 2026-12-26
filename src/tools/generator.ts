/**
 * De un nombre de clase, su CSS. `md:hover:ig-shadow-lg` es `ig-shadow-lg`, la de `igoded-utilities.css`, con dos
 * prefijos: desde 48rem de ancho y con el puntero encima.
 *
 * No hay una lista de todas las posibles, que con dos prefijos ya serían millones: cada una se hace cuando se pide. Lo
 * usan los plugins y la orden `reactigoded`, con las clases que encuentran en un proyecto, y la construcción
 * de la librería, para las hojas de un solo prefijo de `styles/prefixes/`.
 *
 * Aquí no se lee ningún fichero: funciona igual en Node y en el navegador.
 */
import { createDeduction } from "./deduce.ts";
import { LETTER, RESERVED } from "./letter.ts";
import type { Options } from "./options.ts";
import { createPrefixes, isWidth, type Prefix, type Variant } from "./prefixes.ts";
import { readClasses, readTokens, type Rule } from "./sheet.ts";
import { splitOutside } from "./splitOutside.ts";

export interface Sheets {
  /** `igoded-utilities.css`: de ahí sale lo que hace cada clase. */
  utilities: string;
  /** `igoded-tokens.css`: de ahí salen los anchos de `md:` y de `@md:`, los pasos, los colores e `ig-tone-*`. */
  tokens: string;
}

export interface Generated {
  css: string;
  /**
   * Las que no se han podido hacer, con lo que falla: la clase (`ig-flexx`), el prefijo (`hovr:`) o, si es que no van
   * juntos (`before:*:ig-flex`), el nombre entero.
   */
  unknown: Map<string, string>;
}

/** Una regla ya hecha, con lo que hace falta para ordenarla. */
interface Made extends Rule {
  name: string;
  /** Lo que decide quién gana, por orden de importancia. */
  rank: number[];
  /** Sus prefijos, siempre igual: `md:hover:` y `hover:md:` son lo mismo. */
  key: string;
  /** Cuál de las formas de sus prefijos es: `dark:` tiene una por el atributo y otra por el sistema. */
  form: number;
}

/** Las que solo señalan un elemento, para `group-hover:` y `peer-checked:`. No tienen estilo. */
const MARK = new RegExp(`^ig-(?:group|peer)(?:/${LETTER}+)?$`, "u");

/** Un contenedor con tu nombre: `ig-@container/ficha`, para `@md/ficha:`. */
const CONTAINER = new RegExp(String.raw`^ig-@container/(?!${RESERVED})(\p{L}${LETTER}*)$`, "u");

const NOT_LETTER = new RegExp(`(?!${LETTER})[^]`, "gu");
/** El nombre de una clase, como se escribe en un selector. */
export const escapeClass = (name: string): string => name.replace(NOT_LETTER, String.raw`\$&`).replace(/^\d/, String.raw`\3$& `);

/** Compara dos listas de números: decide el primero que cambia. */
function compareRanks(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? -1) - (b[i] ?? -1);
    if (difference !== 0) return difference;
  }
  return 0;
}

/** Con los números por su valor: `[@media(width>=900px)]` va antes que `[@media(width>=1100px)]`. */
const { compare: compareText } = new Intl.Collator("en", { numeric: true });

/** Los anchos de una escala de los tokens: `{ sm: "40rem", … }`. */
function widths(tokens: Map<string, string>, family: string): Record<string, string> {
  const start = `--ig-${family}-`;
  const own = [...tokens].filter(([name, value]) => name.startsWith(start) && isWidth(value));
  return Object.fromEntries(own.map(([name, value]) => [name.slice(start.length), value]));
}

/** Cada combinación de una forma de cada prefijo: casi todos tienen una sola. */
const combine = (prefixes: Prefix[]): Variant[][] =>
  prefixes.reduce<Variant[][]>((all, { variants }) => all.flatMap((chosen) => variants.map((v) => [...chosen, v])), [[]]);

/**
 * El selector de una clase con sus prefijos puestos, y el pseudoelemento, que va siempre al final.
 *
 * @param weighsOne  Pesa lo que una clase, tenga los estados que tenga.
 */
function select(name: string, template: string, chosen: Variant[], weighsOne: boolean): string | null {
  const own = `.${escapeClass(name)}`;
  let selector = own;
  let part = "";
  for (const variant of chosen) {
    // Un pseudoelemento no tiene hijos ni otro pseudoelemento.
    if (part && (variant.move ?? variant.part)) return null;
    if (variant.move) selector = `:is(${variant.move.replaceAll("&", () => selector)})`;
    if (variant.among) selector = `&${selector}`;
    selector += variant.when ?? "";
    part ||= variant.part ?? "";
  }
  if (part && /::|[\s>+~]/.test(template)) return null;
  // Cualquiera cumple lo segundo, que es de donde sale el peso.
  if (weighsOne) selector = `:where(${selector}):is(*, ${own})`;
  return template.replaceAll("&", () => selector) + part;
}

/** Escribe las reglas, ya ordenadas: juntas las que van dentro de lo mismo y las que dicen lo mismo. */
function write(rules: Made[]): string {
  const lines: string[] = [];
  let open: string[] = [];
  const line = (text: string, depth: number) => lines.push("  ".repeat(depth) + text);
  const reopen = (within: string[]) => {
    let same = 0;
    while (same < open.length && open[same] === within[same]) same++;
    for (let depth = open.length; depth > same; depth--) line("}", depth - 1);
    for (const [i, at] of within.slice(same).entries()) line(`${at} {`, same + i);
    open = within;
  };
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    if (!rule) break;
    reopen(rule.within);
    const selectors = [rule.template];
    // Si un selector de una lista está mal, el navegador tira la regla entera. Los que se escriben a mano van solos.
    for (let next = rules[i + 1]; next?.body === rule.body && next.key === rule.key && !rule.key.includes("["); next = rules[i + 1]) {
      if (next.within.join() !== rule.within.join()) break;
      selectors.push(next.template);
      i++;
    }
    line(`${selectors.join(", ")} { ${rule.body} }`, open.length);
  }
  reopen([]);
  return lines.map((text) => `${text}\n`).join("");
}

/** @param own  Los anchos de pantalla y los colores de quien usa la librería. */
export function createGenerator(sheets: Sheets, { screens = {}, colors = [] }: Omit<Options, "content"> = {}) {
  const { classes, properties, keyframes, last } = readClasses(sheets.utilities);
  const tokens = readTokens(sheets.tokens);
  // El color de un componente está en la hoja de los tokens, que va siempre: aquí, solo con prefijo o si es uno tuyo.
  const tones = new Map([...readClasses(sheets.tokens, last).classes].filter(([name]) => name.startsWith("ig-tone-")));
  for (const [name, rules] of tones) classes.set(name, rules);
  const deduce = createDeduction(classes, tokens, colors);
  const prefixes = createPrefixes({
    screens: { ...widths(tokens, "screen"), ...screens },
    containers: widths(tokens, "container"),
  });

  /** Las reglas de una clase sin prefijo: las de la hoja o, si no está, las que se saben por sus hermanas. */
  function rulesOf(name: string): Rule[] | undefined {
    const [, label] = CONTAINER.exec(name) ?? [];
    const order = classes.get("ig-@container")?.[0]?.order ?? 0;
    return (
      classes.get(name) ?? (label ? [{ order, within: [], template: "&", body: `container: ${label} / inline-size;` }] : deduce(name))
    );
  }

  /** Las reglas de una clase con sus prefijos. Si no puede ser, la parte del nombre que falla. */
  function make(name: string): Made[] | string {
    const parts = splitOutside(name, ":");
    const own = parts.pop() ?? "";
    if (parts.length === 0 && MARK.test(own)) return [];
    const rules = rulesOf(own);
    if (!rules) return own;
    const found: Prefix[] = [];
    for (const part of parts) {
      const prefix = prefixes.find(part);
      if (!prefix) return `${part}:`;
      found.push(prefix);
    }
    const strongestFirst = found.toSorted((a, b) => b.order - a.order);
    const orders = (kind: Prefix["kind"]) => strongestFirst.filter((prefix) => prefix.kind === kind).map(({ order }) => order);
    const isOfChildren = orders("children").length > 0;
    const rank = [isOfChildren ? 0 : 1, ...orders("state"), -1, ...orders("condition")];
    // Con más peso, lo que un elemento dice de sus hijos le ganaría a lo que dicen ellos, que va detrás.
    const weighsOne = isOfChildren && orders("state").length > 0;
    const key = parts.toSorted(compareText).join(":");
    const made = rules.flatMap(({ order, within, template, body }) =>
      combine(found).flatMap((chosen, form): Made[] => {
        const selector = select(name, template, chosen, weighsOne);
        if (selector === null) return [];
        // Lo que envuelve no depende de cómo se hayan escrito los prefijos.
        const around = strongestFirst.flatMap((prefix) => chosen[found.indexOf(prefix)]?.within ?? []);
        const among = chosen.flatMap((variant) => variant.among ?? []);
        const isInner = (at: string) => at === "@starting-style";
        const outside = [...around.filter((at) => !isInner(at)), ...among, ...around.filter(isInner), ...within];
        const also = chosen.map((variant) => variant.also ?? "").join("");
        return [{ name, rank, key, form, order, within: outside, template: selector, body: also + body }];
      }),
    );
    return made.length > 0 ? made : name;
  }

  /** @param standalone  Con `false`, sin lo que ya está en `utilities.css`: clases, `@property` y animaciones. */
  function generate(names: Iterable<string>, { standalone = true } = {}): Generated {
    const made: Made[] = [];
    const unknown = new Map<string, string>();
    for (const name of new Set(names)) {
      const rules = make(name);
      if (typeof rules === "string") unknown.set(name, rules);
      else made.push(...rules);
    }
    made.sort(
      (a, b) =>
        compareRanks(a.rank, b.rank) ||
        compareText(a.key, b.key) ||
        a.form - b.form ||
        a.order - b.order ||
        compareText(a.name, b.name),
    );
    // Las que ya están en una hoja que va delante solo se repiten para seguir detrás de las que pierden con ellas: si no,
    // `ig-p-13` le ganaría a `ig-px-2`, y el `*:ig-p-4` de un elemento, al `ig-p-0` de su hijo.
    const isThere = ({ key, name }: Made) => key === "" && (standalone ? tones : classes).has(name);
    const first = made.findIndex((rule) => rule.rank[0] === 0 || (!standalone && rule.key === "" && !isThere(rule)));
    const css = write(made.filter((rule, i) => !isThere(rule) || (first !== -1 && i > first)));
    if (!standalone) return { css, unknown };
    const words = new Set(css.match(/[\w-]+/g));
    const used = (rules: Map<string, string>) => [...rules].filter(([name]) => words.has(name)).map(([, rule]) => `${rule}\n`).join("");
    return { css: used(properties) + css + used(keyframes), unknown };
  }

  return { generate, classes: [...classes.keys()], prefixes: prefixes.names };
}
