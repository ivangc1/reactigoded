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

const WILDCARDS: Record<string, string> = { "**/": "(?:.*/)?", "/**": "/.*", "?": "[^/]", "[": "[", "[!": "[^" };

function readRule(line: string, folder: string): Rule {
  const [, not, glob = "", slash] = /^(!?)(.*?)(\/?)$/.exec(line.replace(/(?<!\\)\s+$/, "")) ?? [];
  const pattern = glob
    .replace(/^\//, "")
    .replace(/\\(.)|\*\*\/|\/\*\*$|\*+|\?|\[!?|[.+^${}()|]/g, (piece, escaped?: string) => {
      if (escaped) return escaped.replace(/\W/, String.raw`\$&`);
      return WILDCARDS[piece] ?? (piece.startsWith("*") ? "[^/]*" : `\\${piece}`);
    });
  // Con una barra en medio, desde su carpeta; sin ella, a cualquier profundidad.
  const matches = new RegExp(`^${glob.includes("/") ? "" : "(?:.*/)?"}${pattern}$`);
  return { folder, ignores: !not, onlyFolders: slash === "/", matches };
}

/** Las reglas que añade una carpeta. */
export function rulesIn(folder: string): Rule[] {
  const file = join(folder, ".gitignore");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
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
