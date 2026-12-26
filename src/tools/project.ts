/**
 * El proyecto de quien usa la librería: las clases que nombran sus ficheros y el CSS que sale de ellas. Lo comparten los
 * plugins de Vite y de PostCSS y la orden `reactigoded`.
 */
import { type Dirent, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import process from "node:process";
import { findClasses } from "./findClasses.ts";
import { createGenerator } from "./generator.ts";
import { isIgnored, rulesAbove, rulesIn } from "./gitignore.ts";
import type { Options } from "./options.ts";
import { isWidth } from "./prefixes.ts";

/** `prefixes`: las clases con prefijo, para ir con `design.css`. `utilities`: todas, en lugar de `utilities.css`. */
export type Kind = "prefixes" | "utilities";
export const isKind = (name: string): name is Kind => name === "prefixes" || name === "utilities";

export interface Built {
  css: string;
  /** Los ficheros mirados. */
  files: string[];
  /** Las carpetas en las que puede aparecer otro, y en las que no hay nada que saltarse. */
  folders: string[];
  warnings: string[];
}

const NOT_SOURCE =
  /\.(?:css|less|pcss|sass|scss|styl|7z|avif|bmp|br|db|dll|dylib|eot|exe|gif|gz|ico|jpe?g|lockb?|log|map|mov|mp[34]|node|og[gv]|otf|pdf|png|rar|so|sqlite|tar|tgz|tiff?|ttf|wasm|wav|web[mp]|woff2?|zip)$/i;

/** Si en un fichero así se buscan clases. */
export const isSource = (file: string): boolean => !NOT_SOURCE.test(file);

export const MISPLACED = "`@reactigoded` va detrás de los `@import`. El navegador no hace caso de uno que tenga una regla delante.";

/** El `package.json` de esta librería. */
export const MANIFEST = join(import.meta.dirname, "../../package.json");
const sheet = (name: string): string => readFileSync(join(import.meta.dirname, `../styles/igoded-${name}.css`), "utf8");

const cache = new Map<string, { stamp: string; classes: Set<string> }>();
/**
 * Hay discos que guardan la hora de dos en dos segundos, y con un reloj que va algo por detrás: hasta entonces, un fichero
 * puede cambiar sin que se le note.
 */
const JUST_SAVED = 3000;

/** Las clases de un fichero. Solo se vuelve a leer si ha cambiado. `null` si no puede: lo tiene cogido otro programa, o es enorme. */
function classesOf(file: string): Set<string> | null {
  const stats = statSync(file, { throwIfNoEntry: false });
  if (!stats) return new Set();
  const { mtimeMs, ctimeMs, size } = stats;
  // `mtime` la puede poner cualquiera, y hay programas que dejan la que estaba. `ctime`, solo el sistema.
  const stamp = [mtimeMs, ctimeMs, size].join(" ");
  const last = cache.get(file);
  if (last?.stamp === stamp) return last.classes;
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return null;
  }
  const classes = findClasses(text);
  if (Date.now() - Math.max(mtimeMs, ctimeMs) > JUST_SAVED) cache.set(file, { stamp, classes });
  return classes;
}

/** Lo que hay en una carpeta. Si la acaban de borrar o no deja leerla, nada. */
function entriesOf(folder: string): Dirent[] {
  try {
    return readdirSync(folder, { withFileTypes: true });
  } catch {
    return [];
  }
}

/** @param root  La carpeta del proyecto. De ella salen las rutas de `content`. */
export function createProject({ content = ".", screens = {}, colors = [] }: Options = {}, root = process.cwd()) {
  const base = resolve(root);
  for (const [name, width] of Object.entries(screens)) {
    if (!/^[\w-]+$/.test(name) || !isWidth(width)) throw new Error(`No es un ancho de pantalla: ${name}, ${width}.`);
  }
  for (const color of colors) {
    if (!/^[\w-]+$/.test(color)) throw new Error(`No es el nombre de un color: ${color}. El de \`--ig-acme\` es «acme».`);
  }
  let generator: ReturnType<typeof createGenerator> | undefined;

  /** Los ficheros y las carpetas que hay en esos sitios. */
  function look(places: string[]): { files: string[]; folders: string[] } {
    const files = new Set<string>();
    const folders: string[] = [];

    /** @returns  Si es entera de mirar, con todo lo que tiene dentro. */
    const visit = (folder: string, above: ReturnType<typeof rulesIn>): boolean => {
      const rules = [...above, ...rulesIn(folder)];
      const whole: string[] = [];
      // La raíz, nunca: los bundlers escriben en ella, y si la miraran entera no pararían.
      let isWhole = folder !== base;
      for (const entry of entriesOf(folder)) {
        const path = join(folder, entry.name);
        const isFolder = entry.isDirectory();
        if (entry.name.startsWith(".") || entry.name === "node_modules" || isIgnored(rules, path, isFolder)) {
          if (isFolder) isWhole = false;
        } else if (!isFolder) {
          if (entry.isFile() && isSource(entry.name)) files.add(path);
        } else if (visit(path, rules)) whole.push(path);
        else isWhole = false;
      }
      if (!isWhole) folders.push(...whole);
      return isWhole;
    };

    for (const place of places) {
      const path = resolve(base, place);
      if (!statSync(path, { throwIfNoEntry: false })?.isDirectory()) files.add(path);
      else if (visit(path, rulesAbove(path))) folders.push(path);
    }
    return { files: [...files], folders };
  }

  /** Por qué no se ha podido hacer una clase con prefijo. `wrong` es la parte del nombre que falla. */
  function explain(name: string, wrong: string): string {
    if (wrong === name) return "Esos prefijos no van juntos.";
    if (wrong.startsWith("[")) {
      return `\`${wrong}\` no vale. Va un selector en el que siempre haga falta \`&\`, el elemento, como \`[&>svg]:\`, o una condición, como \`[@media(width>=900px)]:\`.`;
    }
    if (wrong.endsWith("]:")) return `No hay ningún prefijo \`${wrong}\`, o no vale lo que lleva entre corchetes.`;
    if (wrong.endsWith(":")) return `No hay ningún prefijo \`${wrong}\`.`;
    if (new RegExp(String.raw`\.${wrong}(?![\w-])`).test(sheet("components"))) {
      return `\`${wrong}\` es de un componente, y esas no llevan prefijo.`;
    }
    return `No existe \`${wrong}\`. Si el nombre se junta al ejecutar, como en \`ig-p-\${n}\`, escríbelo entero.`;
  }

  /** Los de `content`, que tienen que estar. */
  const ownPlaces = (): string[] =>
    [content].flat().map((place) => {
      const path = resolve(base, place);
      if (!existsSync(path)) throw new Error(`No existe ${path}. Aquí van carpetas o ficheros, no patrones.`);
      return path;
    });

  /** @param places  Dónde buscar esta vez, en lugar de en `content`. */
  function build(kind: string, places = ownPlaces()): Built {
    if (!isKind(kind)) throw new Error("Es `@reactigoded prefixes;` o `@reactigoded utilities;`.");
    generator ??= createGenerator({ utilities: sheet("utilities"), tokens: sheet("tokens") }, { screens, colors });
    const { files, folders } = look(places);
    const where = new Map<string, string>();
    const unread: string[] = [];
    for (const file of files) {
      const names = classesOf(file);
      if (!names) unread.push(`${relative(base, file)}: no se puede leer, así que no se ha buscado en él.`);
      for (const name of names ?? []) {
        if (!where.has(name)) where.set(name, file);
      }
    }
    const { css, unknown } = generator.generate(where.keys(), { standalone: kind === "utilities" });
    // De una sin prefijo no se dice nada: puede ser de un componente o de quien escribe la página.
    const warnings = [...unknown]
      .filter(([name]) => name.includes(":"))
      .map(([name, wrong]) => `${relative(base, where.get(name) ?? "")}: \`${name}\`. ${explain(name, wrong)}`);
    return { css, files, folders, warnings: [...unread, ...warnings] };
  }

  return { build };
}
