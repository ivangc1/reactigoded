import { LETTER } from "./letter.ts";

const TYPED = String.raw`[^\s"'\x60[\]]|"[^\s"]*"|'[^\s']*'`;
const BRACKETS = String.raw`\[(?:${TYPED}|\[(?:${TYPED})*\])*\]`;
/** El prefijo que acaba en `lastIndex`. Se lee hacia atrás, y así cuesta lo que mide, esté donde esté en el texto. */
const PREFIX = new RegExp(String.raw`(?<=((?:${LETTER}|[@*/]|${BRACKETS})+:))`, "uy");
const ALL_BRACKETS = new RegExp(BRACKETS, "gu");
/**
 * Detrás de una letra no empieza una clase (`fig-1`). El punto, solo entre cifras (`ig-p-0.5`); la barra, nunca delante de
 * otra clase (`ig-flex/ig-grid`).
 */
const CLASS = new RegExp(String.raw`(?<!${LETTER})ig-(?:${LETTER}|@|\.(?=\d)|\/(?!ig-))*[\p{L}\p{M}\p{N}\p{Join_Control}_]`, "gu");

/** En una cadena de JavaScript, de JSON o de otro lenguaje: `\"`, `\/`, `\n`, `\u0026`. Si va dentro de otra, con más barras. */
const ESCAPE = /(?<!\\)\\+(["'`/nrt_]|u[\da-fA-F]{4}|u\{[\da-fA-F]+\}|x[\da-fA-F]{2})/g;
/** En HTML ya construido, según quién lo haga: unas comillas son `&quot;`, `&#34;` o `&#x22;`. */
const ENTITY = /&(?:amp;)*(amp|apos|gt|lt|quot|#\d+|#x[\da-f]+);/gi;
const NAMED = new Map([
  ["n", "\n"],
  ["r", "\n"],
  ["t", "\n"],
  // En un prefijo, `\_` es un guion bajo, y `_`, un espacio.
  ["_", String.raw`\_`],
  ["amp", "&"],
  ["apos", "'"],
  ["gt", ">"],
  ["lt", "<"],
  ["quot", '"'],
]);

/** La letra que está escrita con su nombre o con su número. */
function decode(written: string, name: string): string {
  const code = Number(name.replace(/^(?:#?x|u\{?)/i, "0x").replace(/[#}]/, ""));
  if (code > 0x10ffff) return written;
  return NAMED.get(name.toLowerCase()) ?? (Number.isNaN(code) ? name : String.fromCodePoint(code));
}

function prefixesBefore(text: string, index: number): string {
  let start = index;
  let prefix: string;
  do {
    PREFIX.lastIndex = start;
    prefix = PREFIX.exec(text)?.[1] ?? "";
    start -= prefix.length;
    // Detrás de otra clase, se acaba: en `ig-a:ig-b:ig-c…` se volvería al principio con cada una.
  } while (prefix && !/(?:^|[@*/\]])ig-/.test(prefix.replace(ALL_BRACKETS, "]")));
  // En Svelte, `class:ig-flex={activo}` pone `ig-flex`.
  return text.slice(start, index).replace(/^class:/, "");
}

/**
 * Las clases que nombra un texto, con sus prefijos: `md:hover:ig-shadow-lg`. Vale para cualquier lenguaje, porque no lo
 * entiende: busca lo que tiene pinta de clase, también en un comentario. Por eso el nombre tiene que estar entero:
 * `ig-p-${n}` no se ve.
 */
export function findClasses(written: string): Set<string> {
  const text = written.replace(ESCAPE, decode).replace(ENTITY, decode);
  const found = new Set<string>();
  for (const { 0: name, index } of text.matchAll(CLASS)) found.add(prefixesBefore(text, index) + name);
  return found;
}
