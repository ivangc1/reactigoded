/**
 * El plugin de Vite, `reactigoded/vite`. Hace lo mismo que el de PostCSS, y dos cosas que aquel no puede: ve los ficheros
 * nuevos en cuanto se crean, y vale con `css: { transformer: "lightningcss" }`, que no pasa por PostCSS.
 */
import type { Plugin } from "vite";
import type { Options } from "./options.ts";
import { createProject, isSource, MISPLACED } from "./project.ts";

export type { Options };

/** Lo que Vite trata como una hoja, y de eso, lo que ya es CSS. */
const SHEET = /\.(?:css|less|pcss|postcss|sass|scss|sss|styl|stylus)(?:$|\?)/;
const PLAIN = /\.(?:p|post)?css(?:$|\?)/;
/** `?raw` y `?url` piden el fichero, y no el CSS. */
const NOT_CSS = /[?&](?:raw|url)\b/;
const COMMENT = String.raw`/\*[^]*?(?:\*/|$)`;
/** De una hoja, los `@import` y nuestra regla. Y delante, para no buscar en ello, lo que puede llevar dentro una arroba. */
const PARTS = new RegExp(
  [
    COMMENT,
    String.raw`"(?:\\(?:\r\n|[^])|[^"\\\n\r\f])*"?`,
    String.raw`'(?:\\(?:\r\n|[^])|[^'\\\n\r\f])*'?`,
    String.raw`(?<![\w-])url\((?:\\[^]|[^\\)"'])*\)?`,
    String.raw`\\[^]`,
    String.raw`@import(?![\w-])`,
    String.raw`@reactigoded(?![\w-])((?:${COMMENT}|[^;{}])*);?`,
  ].join("|"),
  "gi",
);

/** Lo que devuelve va sin los tipos de Vite, que es de la app: con pnpm, desde aquí no se encuentra. */
function reactigoded(options: Options = {}): { name: string }[] {
  let project: ReturnType<typeof createProject>;
  /** Las hojas con nuestra regla. */
  const sheets = new Set<string>();

  /** @param isOwn  Si la hoja está como la has escrito, o ya la ha juntado Vite con las que importa. */
  const transform = (isOwn: boolean): NonNullable<Plugin["transform"]> => ({
    filter: { id: { include: isOwn ? PLAIN : SHEET, exclude: NOT_CSS }, code: "@reactigoded" },
    handler(code, id) {
      sheets.add(id);
      let isDone = false;
      const css = code.replace(PARTS, (text, kind: string | undefined, at: number) => {
        if (kind === undefined) {
          if (isOwn && isDone && text.toLowerCase() === "@import") this.error(MISPLACED, at);
          return text;
        }
        isDone = true;
        try {
          const { css, files, folders, warnings } = project.build(kind.replace(new RegExp(COMMENT, "g"), "").trim());
          for (const path of [...files, ...folders]) this.addWatchFile(path);
          for (const warning of warnings) this.warn(warning, at);
          // En una línea, para que lo que va detrás siga en la suya.
          return css.replaceAll("\n", " ");
        } catch (error) {
          return this.error(error instanceof Error ? error : String(error), at);
        }
      });
      return { code: css, map: null };
    },
  });

  const plugins: Plugin[] = [
    {
      name: "reactigoded",
      // Antes que Vite: así el CSS pasa por lo que tengas puesto, y Lightning CSS no encuentra una regla que no conoce.
      enforce: "pre",
      configResolved({ root }) {
        project = createProject(options, root);
      },
      transform: transform(true),
      hotUpdate({ type, file, modules }) {
        // Aunque todavía no nombre ninguna clase, hay que empezar a mirarlo.
        if (type !== "create" || !isSource(file)) return;
        const { moduleGraph } = this.environment;
        return [...modules, ...[...sheets].flatMap((id) => moduleGraph.getModuleById(id) ?? [])];
      },
    },
    // Y después, por si la regla está en una hoja que otra trae con `@import`: Vite las junta sin enseñárselas a nadie.
    { name: "reactigoded:imported", transform: transform(false) },
  ];
  return plugins;
}

export default reactigoded;
// Para un `vite.config.cjs`: sin esto, `require()` da el módulo entero, y no la función.
export { reactigoded as "module.exports" };
