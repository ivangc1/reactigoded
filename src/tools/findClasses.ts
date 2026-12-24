import { LETTER } from "./letter.ts";

const TYPED = String.raw`[^\s"'\x60[\]]|"[^\s"]*"|'[^\s']*'`;
const BRACKETS = String.raw`\[(?:${TYPED}|\[(?:${TYPED})*\])*\]`;
/** El prefijo que acaba en `lastIndex`. Se lee hacia atrás, y así cuesta lo que mide, esté donde esté en el texto. */
const PREFIX = new RegExp(String.raw`(?<=((?:${LETTER}|[@*/]|${BRACKETS})+:))`, "uy");
const ALL_BRACKETS = new RegExp(BRACKETS, "gu");
/**
 * Detrás de una letra no empieza una clase (`fig-1`), salvo que sea la de un `\n` escrito. El punto, solo entre cifras
 * (`ig-p-0.5`); la barra, nunca delante de otra clase (`ig-flex/ig-grid`).
 */
const CLASS = new RegExp(String.raw`(?:(?<!${LETTER})|(?<=\\[nrt]))ig-(?:${LETTER}|@|\.(?=\d)|\/(?!ig-))*[\p{L}\p{N}_]`, "gu");

/** En HTML ya construido, `[&>svg]:` viene escrito `[&amp;&gt;svg]:`. */
const ENTITIES: Record<string, string> = { "&amp;": "&", "&gt;": ">", "&lt;": "<", "&quot;": '"', "&#39;": "'", "&#x27;": "'" };

function prefixesBefore(text: string, index: number): string {
  let start = index;
  let prefix: string;
  do {
    PREFIX.lastIndex = start;
    prefix = PREFIX.exec(text)?.[1] ?? "";
    start -= prefix.length;
    // Detrás de otra clase, se acaba: en `ig-a:ig-b:ig-c…` se volvería al principio con cada una.
  } while (prefix && !/(?:^|[@*/\]])ig-/.test(prefix.replace(ALL_BRACKETS, "]")));
  const prefixes = text.slice(start, index);
  return (
    (text[start - 1] === "\\" ? prefixes.replace(/^[nrt]/, "") : prefixes)
      // En Svelte, `class:ig-flex={activo}` pone `ig-flex`.
      .replace(/^class:/, "")
      .replace(/&[a-z\d#]+;/g, (entity) => ENTITIES[entity] ?? entity)
  );
}

/**
 * Las clases que nombra un texto, con sus prefijos: `md:hover:ig-shadow-lg`. Vale para cualquier lenguaje, porque no lo
 * entiende: busca lo que tiene pinta de clase, también en un comentario. Por eso el nombre tiene que estar entero:
 * `ig-p-${n}` no se ve.
 */
export function findClasses(text: string): Set<string> {
  const found = new Set<string>();
  for (const { 0: name, index } of text.matchAll(CLASS)) found.add(prefixesBefore(text, index) + name);
  return found;
}
