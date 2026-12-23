/**
 * De un nombre de clase, su CSS. `md:hover:ig-shadow-lg` es `ig-shadow-lg`, la de `igoded-utilities.css`, con dos
 * prefijos: desde 768 px de ancho y con el puntero encima.
 *
 * No hay una lista de todas las posibles, que con dos prefijos ya serían millones: cada una se hace cuando se pide. Lo
 * usan el plugin de PostCSS y la orden `reactigoded`, con las clases que encuentran en un proyecto, y la construcción
 * de la librería, para las hojas de un solo prefijo de `styles/prefixes/`.
 *
 * Aquí no se lee ningún fichero: funciona igual en Node y en el navegador.
 */
import { LETTER } from "./letter.ts";
import { createPrefixes, type Prefix, type Variant } from "./prefixes.ts";
import { splitOutside } from "./splitOutside.ts";

export interface Sheets {
  /** `igoded-utilities.css`: de ahí sale lo que hace cada clase. */
  utilities: string;
  /** `igoded-tokens.css`: de ahí salen los anchos de `md:` y de `@md:`. */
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

/** Una regla de la hoja que habla de una clase. */
interface Rule {
  /** El sitio que ocupa en la hoja. */
  order: number;
  /** Lo que la envuelve, de fuera adentro. */
  within: string[];
  /** El selector, con `&` donde va la clase. */
  template: string;
  body: string;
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

interface Block {
  head: string;
  blocks: Block[];
  body: string;
}

const STRING = String.raw`"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'`;
const COMMENT = new RegExp(String.raw`(${STRING})|/\*[^]*?\*/`, "g");
const BRACE = new RegExp(`${STRING}|[{}]`, "g");

/** Una hoja en árbol: lo que va delante de cada llave y, dentro, más bloques o las declaraciones. */
function parse(sheet: string): Block[] {
  const css = sheet.replace(COMMENT, (_, string: string | undefined) => string ?? "");
  const root: Block = { head: "", blocks: [], body: "" };
  const open = [root];
  let from = 0;
  for (const { 0: mark, index } of css.matchAll(BRACE)) {
    if (mark !== "{" && mark !== "}") continue;
    const text = css.slice(from, index).trim().replace(/\s*\n\s*/g, " ");
    from = index + 1;
    if (mark === "{") {
      const block: Block = { head: text, blocks: [], body: "" };
      open.at(-1)?.blocks.push(block);
      open.push(block);
    } else {
      const block = open.pop();
      if (block) block.body = text;
    }
  }
  return root.blocks;
}

const print = ({ head, blocks, body }: Block): string => `${head} { ${blocks.map(print).join(" ")}${body} }`;

/** Las que solo señalan un elemento, para `group-hover:` y `peer-checked:`. No tienen estilo. */
const MARK = new RegExp(`^ig-(?:group|peer)(?:/${LETTER}+)?$`, "u");

/** Un contenedor con tu nombre: `ig-@container/ficha`, para `@md/ficha:`. */
const CONTAINER = new RegExp(String.raw`^ig-@container/(\p{L}${LETTER}*)$`, "u");

/** El nombre de una clase, como se escribe en un selector. */
export const escapeClass = (name: string): string =>
  name.replace(/[^\p{L}\p{N}_-]/gu, String.raw`\$&`).replace(/^\d/, String.raw`\3$& `);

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

/** Las reglas de cada clase, y las `@property` y las animaciones que usan. */
function read(sheet: string) {
  const classes = new Map<string, Rule[]>();
  const properties = new Map<string, string>();
  const keyframes = new Map<string, string>();
  let order = 0;
  const visit = (blocks: Block[], within: string[]): void => {
    for (const block of blocks) {
      const [, at, name = ""] = /^@([\w-]+)\s*(\S*)/.exec(block.head) ?? [];
      if (at === "property") properties.set(name, print(block));
      else if (at === "keyframes") keyframes.set(name, print(block));
      else if (at) visit(block.blocks, [...within, block.head]);
      else {
        order++;
        for (const selector of splitOutside(block.head, ",")) {
          const [escaped = ""] = /\.(?:[\w-]|\\.)+/.exec(selector) ?? [];
          const rule = { order, within, template: selector.trim().replaceAll(escaped, "&"), body: block.body };
          const own = escaped.slice(1).replaceAll("\\", "");
          classes.set(own, [...(classes.get(own) ?? []), rule]);
        }
      }
    }
  };
  visit(parse(sheet), []);
  return { classes, properties, keyframes };
}

/** Los pasos de una escala de los tokens: `{ sm: "640px", … }`. */
function scale(tokens: string, family: string): Record<string, string> {
  const steps = tokens.matchAll(new RegExp(String.raw`--ig-${family}-([\w-]+):\s*([\d.]+(?:px|rem))\s*[;}]`, "g"));
  return Object.fromEntries([...steps].map(([, step = "", value = ""]) => [step, value]));
}

/** Cada combinación de una forma de cada prefijo: casi todos tienen una sola. */
const combine = (prefixes: Prefix[]): Variant[][] =>
  prefixes.reduce<Variant[][]>((all, { variants }) => all.flatMap((chosen) => variants.map((v) => [...chosen, v])), [[]]);

/** El selector de una clase con sus prefijos puestos, y el pseudoelemento, que va siempre al final. */
function select(name: string, template: string, chosen: Variant[]): string | null {
  let selector = `.${escapeClass(name)}`;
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

/** @param screens  Los anchos de pantalla que se añaden a los de los tokens, o que los cambian: `{ tablet: "56rem" }`. */
export function createGenerator({ utilities, tokens }: Sheets, screens: Record<string, string> = {}) {
  const { classes, properties, keyframes } = read(utilities);
  const prefixes = createPrefixes({
    screens: { ...scale(tokens, "screen"), ...screens },
    containers: scale(tokens, "container"),
  });

  /** Las reglas de una clase con sus prefijos. Si no puede ser, la parte del nombre que falla. */
  function make(name: string): Made[] | string {
    const parts = splitOutside(name, ":");
    const own = parts.pop() ?? "";
    if (parts.length === 0 && MARK.test(own)) return [];
    const [, label] = CONTAINER.exec(own) ?? [];
    const named: Rule[] | undefined = label ? [{ order: 0, within: [], template: "&", body: `container: ${label} / inline-size;` }] : undefined;
    const rules = classes.get(own) ?? named;
    if (!rules) return own;
    const found: Prefix[] = [];
    for (const part of parts) {
      const prefix = prefixes.find(part);
      if (!prefix) return `${part}:`;
      found.push(prefix);
    }
    const strongestFirst = found.toSorted((a, b) => b.order - a.order);
    const orders = (kind: Prefix["kind"]) => strongestFirst.filter((prefix) => prefix.kind === kind).map(({ order }) => order);
    const rank = [orders("children").length > 0 ? 0 : 1, ...orders("state"), -1, ...orders("condition")];
    const key = parts.toSorted(compareText).join(":");
    const made = rules.flatMap(({ order, within, template, body }) =>
      combine(found).flatMap((chosen, form): Made[] => {
        const selector = select(name, template, chosen);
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

  /** @param standalone  Con `false`, sin las `@property` ni las animaciones: ya están en `utilities.css`. */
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
    const css = write(made);
    if (!standalone) return { css, unknown };
    const words = new Set(css.match(/[\w-]+/g));
    const used = (rules: Map<string, string>) => [...rules].filter(([name]) => words.has(name)).map(([, rule]) => `${rule}\n`).join("");
    return { css: used(properties) + css + used(keyframes), unknown };
  }

  return { generate, classes: [...classes.keys()], prefixes: prefixes.names };
}
