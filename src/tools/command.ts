/**
 * La orden `reactigoded`: escribe en un fichero el CSS de las clases que nombra un proyecto. Para quien no usa PostCSS.
 */
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";
import { createProject, isKind, MANIFEST } from "./project.ts";

const HELP = `Escribe el CSS de las clases de reactigoded que usa un proyecto.

  npx reactigoded prefixes [carpeta o fichero…] -o clases.css

  prefixes        Las clases con prefijo: md:ig-flex, hover:ig-underline… Van detrás de design.css.
  utilities       Todas las clases sueltas, con prefijo y sin él. Van en lugar de utilities.css.

  -o, --output    El fichero que se escribe. Si falta, el CSS sale por la pantalla.
  -w, --watch     Sigue mirando, y lo vuelve a escribir si cambia algo.
      --screen    Otro ancho de pantalla: con --screen tablet=56rem, tablet:ig-flex.
      --color     Otro color: con --color acme, ig-bg-acme usa el --ig-acme de tu CSS.
  -h, --help      Esta ayuda.
  -v, --version   La versión de reactigoded.

Sin carpetas ni ficheros, busca en todo el proyecto.
`;

const OPTIONS = {
  output: { type: "string", short: "o" },
  watch: { type: "boolean", short: "w" },
  screen: { type: "string", multiple: true },
  color: { type: "string", multiple: true },
  help: { type: "boolean", short: "h" },
  version: { type: "boolean", short: "v" },
} as const;

const version = (): string => (JSON.parse(readFileSync(MANIFEST, "utf8")) as { version: string }).version;

/** En Linux y macOS, la consola cambia `*.html` por los ficheros que hay. En Windows, no. */
function expand(place: string): string[] {
  const found = existsSync(place) ? [] : globSync(place);
  return found.length > 0 ? found : [place];
}

/**
 * Llama a `build` cada poco. `fs.watch` no avisa de nada en `/mnt/c` desde WSL ni en las carpetas que Docker comparte.
 * @returns  Cómo dejar de mirar.
 */
function keepLooking(build: () => void): () => void {
  let timer: NodeJS.Timeout | undefined;
  let failed = "";
  const look = () => {
    const since = performance.now();
    try {
      build();
      failed = "";
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message !== failed) process.stderr.write(`✖ ${message}\n`);
      failed = message;
    }
    // Como mucho, una vigésima parte del tiempo.
    timer = setTimeout(look, Math.max(250, 20 * (performance.now() - since)));
  };
  look();
  return () => {
    clearTimeout(timer);
  };
}

/** @returns  Cómo dejar de mirar, con `--watch`. */
export function run(args: string[]): (() => void) | undefined {
  const { values, positionals } = parseArgs({ args, options: OPTIONS, allowPositionals: true });
  const [kind = "", ...places] = positionals;
  if (values.version) return void process.stdout.write(`${version()}\n`);
  if (values.help || !kind) return void process.stdout.write(HELP);
  if (!isKind(kind)) throw new Error(`Falta decir qué clases: «prefixes» o «utilities». «${kind}» no es ninguna de las dos.`);
  if (values.watch && !values.output) throw new Error("Con `--watch` hace falta `--output`.");

  const project = createProject({
    ...(places.length > 0 && { content: places.flatMap(expand) }),
    screens: Object.fromEntries((values.screen ?? []).map((text) => text.split("=", 2) as [string, string])),
    colors: values.color ?? [],
  });
  const output = values.output && resolve(values.output);
  let written: string | undefined;
  let warned = "";
  const build = (): void => {
    const { css, files, warnings } = project.build(kind);
    if (output && files.includes(output)) throw new Error(`${output} es uno de los ficheros en los que se busca.`);
    const problems = warnings.map((warning) => `⚠ ${warning}\n`).join("");
    if (problems !== warned) process.stderr.write(problems);
    warned = problems;
    if (!output) process.stdout.write(css);
    else if (css !== written) {
      mkdirSync(dirname(output), { recursive: true });
      writeFileSync(output, css);
      process.stderr.write(`✓ ${String(values.output)} (${(css.length / 1000).toFixed(1).replace(".", ",")} kB)\n`);
    }
    written = css;
  };
  // La primera vez, si algo falla, se para.
  build();
  return values.watch ? keepLooking(build) : undefined;
}
