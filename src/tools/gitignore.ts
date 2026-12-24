/** Los `.gitignore`, leídos como los lee git: byte a byte. Para él una `é` son dos, y `[[:alpha:]]`, solo las letras de ASCII. */
import { Buffer } from "node:buffer";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

/** Una línea de un `.gitignore`. */
interface Rule {
  /** `false` si empieza por `!`: vuelve a contar lo que quitó otra. */
  ignores: boolean;
  onlyFolders: boolean;
  matches: RegExp;
}

/** El `.gitignore` de una carpeta. */
interface Ignore {
  folder: string;
  rules: Rule[];
}

/** Las que se escriben entre corchetes, como `[[:digit:]]`. */
const CLASSES = new Map([
  ["alnum", "A-Za-z0-9"],
  ["alpha", "A-Za-z"],
  ["blank", String.raw` \t`],
  ["cntrl", String.raw`\x00-\x1f\x7f`],
  ["digit", "0-9"],
  ["graph", "!-~"],
  ["lower", "a-z"],
  ["print", " -~"],
  ["punct", "!-/:-@[-`{-~"],
  ["space", String.raw` \t\n\r`],
  ["upper", "A-Z"],
  ["xdigit", "0-9A-Fa-f"],
]);

const CLASS = String.raw`\[:[^\]]*:\]`;
const CHAR = String.raw`(?:\\[^]|[^\\\]])`;
/** Un carácter, un tramo (`a-z`) o una clase. */
const MEMBER = `(?:${CLASS}|(?!${CLASS})${CHAR}(?:-${CHAR})?)`;
/** Unos corchetes. Un `]` que va el primero no los cierra. */
const SET = String.raw`\[([!^]|(?![!^]))((?:\](?:-${CHAR})?|${MEMBER})${MEMBER}*)\]`;
/** Un `**` entre barras, o en una punta: cualquier número de carpetas. En otro sitio es como un `*`. */
const FOLDERS = String.raw`(?<=^|/)(\*{2,})(?:/|(?=\\/|$))`;
/** Lo que no se escribe igual en una expresión. */
const SPECIAL = new RegExp(String.raw`\\([^])|${SET}|${FOLDERS}|\*+|[^\w/]`, "g");
const PIECE = new RegExp(String.raw`\[:([^\]]*):\]|\\?([^])(?:-(${CHAR}))?`, "g");
const NEVER = "(?!)";
/** Un corchete sin cerrar, o una barra al final, y el patrón no casa con nada. */
const WILDCARDS: Record<string, string> = { "?": "[^/]", "[": NEVER, "\\": NEVER };

const literal = (char: string): string => char.replace(/\W/, String.raw`\$&`);

/** Lo que va entre corchetes. Con una clase que no existe, el patrón tampoco casa con nada. */
function readSet(members: string, inverts: boolean): string {
  let chars = "";
  for (const [, name, from = "", to = ""] of members.matchAll(PIECE)) {
    const last = to.slice(-1);
    // En `[z-a]` solo vale la `z`.
    const more = name === undefined ? literal(from) + (last > from ? `-${literal(last)}` : "") : CLASSES.get(name);
    if (!more) return NEVER;
    chars += more;
  }
  return `(?!/)[${inverts ? "^" : ""}${chars}]`;
}

/** @param flags  Las de la expresión. */
function readRule(line: string, flags: string): Rule {
  const [, not, glob = "", slash] = /^(!?)([^]*?)(\/?)$/.exec(line) ?? [];
  // Con una barra en medio, desde su carpeta; sin ella, a cualquier profundidad.
  const isPath = glob.includes("/");
  const start = isPath ? "" : "(?:[^]*/)?";
  const pattern = glob.replace(/^\//, "").replace(SPECIAL, (piece, escaped?: string, inverts?: string, members?: string, folders?: string) => {
    if (escaped) return literal(escaped);
    if (members) return readSet(members, Boolean(inverts));
    if (folders && isPath) return piece.endsWith("/") ? "(?:[^]*/)?" : "[^]*";
    return WILDCARDS[piece] ?? (piece.startsWith("*") ? "[^/]*" : literal(piece));
  });
  return { ignores: !not, onlyFolders: slash === "/", matches: new RegExp(`^${start}${pattern}$`, flags) };
}

/** Las reglas que añade una carpeta. */
export function rulesIn(folder: string): Ignore[] {
  const file = join(folder, ".gitignore");
  if (!existsSync(file)) return [];
  // Donde el disco no distingue las mayúsculas, git tampoco.
  const flags = existsSync(join(folder, ".GITIGNORE")) ? "i" : "";
  const rules = readFileSync(file, "latin1")
    .replace(/^\xEF\xBB\xBF/, "")
    .split(/\r?(?:\n|$)/)
    // Los espacios del final no cuentan, salvo el que lleve una barra delante.
    .map((line) => line.replace(/(?<=(?<!\\)(?:\\\\)*) +$/, ""))
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => readRule(line, flags));
  return [{ folder, rules }];
}

/** Las que le llegan de las carpetas de encima, hasta la del repositorio. Si no hay repositorio, ninguna. */
export function rulesAbove(folder: string): Ignore[] {
  const above: string[] = [];
  for (let here = folder; !existsSync(join(here, ".git")); here = dirname(here)) {
    if (dirname(here) === here) return [];
    above.unshift(dirname(here));
  }
  return above.flatMap(rulesIn);
}

/** Como en git, decide la última que case. */
export function isIgnored(ignores: Ignore[], path: string, isFolder: boolean): boolean {
  for (const { folder, rules } of ignores.toReversed()) {
    const name = Buffer.from(relative(folder, path).replaceAll(sep, "/")).toString("latin1");
    const last = rules.findLast(({ onlyFolders, matches }) => (isFolder || !onlyFolders) && matches.test(name));
    if (last) return last.ignores;
  }
  return false;
}
