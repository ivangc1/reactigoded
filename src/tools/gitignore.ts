import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

/** Una línea de un `.gitignore`. */
interface Rule {
  /** La carpeta en la que está. */
  folder: string;
  /** `false` si empieza por `!`: vuelve a contar lo que quitó otra. */
  ignores: boolean;
  onlyFolders: boolean;
  matches: RegExp;
}

/** Lo que no se escribe igual en una expresión. Entre corchetes, un `]` que va el primero no los cierra. */
const SPECIAL = /\\(.)|\[([!^]|(?![!^]))((?:\]|\\.|\[(?!:)|[^\]\\[])(?:\\.|\[(?!:)|[^\]\\[])*)\]|\*\*\/|\/\*\*$|\*+|[?.+^${}()|[\]\\]/g;
const NEVER = "(?!)";
/** Un corchete sin cerrar, o una barra al final, y el patrón no casa con nada: así lo hace git. */
const WILDCARDS: Record<string, string> = { "**/": "(?:.*/)?", "/**": "/.*", "?": "[^/]", "[": NEVER, "\\": NEVER };

const literal = (char: string): string => char.replace(/\W/, String.raw`\$&`);

function readRule(line: string, folder: string): Rule {
  const [, not, glob = "", slash] = /^(!?)(.*?)(\/?)$/.exec(line.replace(/(?<!\\)\s+$/, "")) ?? [];
  const pattern = glob.replace(/^\//, "").replace(SPECIAL, (piece, escaped?: string, inverts?: string, among?: string) => {
    if (escaped) return literal(escaped);
    if (among) {
      const chars = among.replace(/\\(.)|[[\]^]/g, (char, own?: string) => literal(own ?? char));
      return `(?!/)[${inverts ? "^" : ""}${chars}]`;
    }
    return WILDCARDS[piece] ?? (piece.startsWith("*") ? "[^/]*" : literal(piece));
  });
  // Con una barra en medio, desde su carpeta; sin ella, a cualquier profundidad.
  return { folder, ignores: !not, onlyFolders: slash === "/", matches: toRegExp(`^${glob.includes("/") ? "" : "(?:.*/)?"}${pattern}$`) };
}

/** Una línea mal escrita, como `[z-a]`, no puede parar un build. */
function toRegExp(source: string): RegExp {
  try {
    return new RegExp(source);
  } catch {
    return new RegExp(NEVER);
  }
}

/** Las reglas que añade una carpeta. */
export function rulesIn(folder: string): Rule[] {
  const file = join(folder, ".gitignore");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.startsWith("#"))
    .map((line) => readRule(line, folder));
}

/** Las que le llegan de las carpetas de encima, hasta la del repositorio. Si no hay repositorio, ninguna. */
export function rulesAbove(folder: string): Rule[] {
  const above: string[] = [];
  for (let here = folder; !existsSync(join(here, ".git")); here = dirname(here)) {
    if (dirname(here) === here) return [];
    above.unshift(dirname(here));
  }
  return above.flatMap(rulesIn);
}

/** Como en git, decide la última que case. */
export function isIgnored(rules: Rule[], path: string, isFolder: boolean): boolean {
  const last = rules.findLast(
    ({ folder, onlyFolders, matches }) => (isFolder || !onlyFolders) && matches.test(relative(folder, path).replaceAll(sep, "/")),
  );
  return last?.ignores ?? false;
}
