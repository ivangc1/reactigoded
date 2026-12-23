/** Leer una hoja de estilos de la librería: qué reglas hablan de cada clase y qué vale cada token. */
import { splitOutside } from "./splitOutside.ts";

/** Una regla de la hoja que habla de una clase. */
export interface Rule {
  /** El sitio que ocupa en la hoja. */
  order: number;
  /** Lo que la envuelve, de fuera adentro. */
  within: string[];
  /** El selector, con `&` donde va la clase. */
  template: string;
  body: string;
}

interface Block {
  head: string;
  blocks: Block[];
  body: string;
}

const STRING = String.raw`"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'`;
const COMMENT = new RegExp(String.raw`(${STRING})|/\*[^]*?\*/`, "g");
const BRACE = new RegExp(`${STRING}|[{}]`, "g");

const withoutComments = (sheet: string): string => sheet.replace(COMMENT, (_, string: string | undefined) => string ?? "");
const inOneLine = (text: string): string => text.trim().replace(/\s*\n\s*/g, " ");

/** Una hoja en árbol: lo que va delante de cada llave y, dentro, más bloques o las declaraciones. */
function parse(sheet: string): Block[] {
  const css = withoutComments(sheet);
  const root: Block = { head: "", blocks: [], body: "" };
  const open = [root];
  let from = 0;
  for (const { 0: mark, index } of css.matchAll(BRACE)) {
    if (mark !== "{" && mark !== "}") continue;
    const text = inOneLine(css.slice(from, index));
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

/**
 * Las reglas de cada clase, y las `@property` y las animaciones que usan.
 *
 * @param after  Si va detrás de otra hoja, el sitio de la última regla de esa.
 */
export function readClasses(sheet: string, after = 0) {
  const classes = new Map<string, Rule[]>();
  const properties = new Map<string, string>();
  const keyframes = new Map<string, string>();
  let order = after;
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
  return { classes, properties, keyframes, last: order };
}

/** Lo que vale cada token (`--ig-space-4`) en `:root`, que es lo primero que se escribe. */
export function readTokens(sheet: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const [, name = "", value = ""] of withoutComments(sheet).matchAll(/(--ig-[\w-]+):\s*([^;}]+)/g)) {
    if (!tokens.has(name)) tokens.set(name, inOneLine(value));
  }
  return tokens;
}
