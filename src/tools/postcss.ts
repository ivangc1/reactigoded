/**
 * El plugin de PostCSS, `reactigoded/postcss`. Cambia `@reactigoded prefixes;` por el CSS de las clases con prefijo que
 * nombra el proyecto (`md:hover:ig-shadow-lg`), y `@reactigoded utilities;`, por el de todas.
 */
import type { AtRule, Helpers } from "postcss";
import type { Options } from "./options.ts";
import { type Built, createProject, MANIFEST, MISPLACED } from "./project.ts";

export type { Options };

/** Sin los tipos de PostCSS, que es del bundler: quien instala la librería puede no tenerlo a mano. */
interface Plugin {
  postcssPlugin: string;
  AtRule: { reactigoded: (rule: object, helpers: object) => void };
}

function reactigoded(options: Options = {}): Plugin {
  const project = createProject(options);

  function build(rule: AtRule): Built {
    for (let next = rule.next(); next; next = next.next()) {
      if (next.type === "atrule" && next.name === "import") throw next.error(MISPLACED);
    }
    try {
      return project.build(rule.params.trim());
    } catch (error) {
      throw rule.error(error instanceof Error ? error.message : String(error));
    }
  }

  function replace(rule: AtRule, { postcss, result }: Helpers): void {
    const { css, files, folders, warnings } = build(rule);
    for (const warning of warnings) result.warn(warning, { node: rule });
    const parent = result.opts.from;
    result.messages.push(
      // Con otra versión de la librería hay que volver a hacerlas, y los bundlers guardan lo que ya hicieron.
      ...[MANIFEST, ...files].map((file) => ({ type: "dependency", plugin: "reactigoded", file, parent })),
      // Sin `glob`, Turbopack se para.
      ...folders.map((dir) => ({ type: "dir-dependency", plugin: "reactigoded", dir, glob: "**/*", parent })),
    );
    const generated = postcss.parse(css);
    // Para los mapas de fuentes, cada regla sale del sitio donde está la nuestra.
    generated.walk((node) => {
      if (rule.source) node.source = rule.source;
    });
    rule.replaceWith(generated.nodes);
  }

  return {
    postcssPlugin: "reactigoded",
    AtRule: { reactigoded: (rule, helpers) => { replace(rule as AtRule, helpers as Helpers); } },
  };
}
reactigoded.postcss = true as const;

export default reactigoded;
// Webpack, dentro de Next.js, lo carga con `require()`: sin esto recibe el módulo entero, y no la función.
export { reactigoded as "module.exports" };
