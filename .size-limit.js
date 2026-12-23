// Presupuestos de tamaño, con gzip. La política para subirlos está en
// docs/decisions/D9-size-limit-baseline.md.

/**
 * El JavaScript que añade a una app importar `que`: esbuild lo junta, quita lo
 * que no se usa y lo minifica, como hará el bundler de quien instala.
 */
const js = (name, que, limit) => ({
  name,
  path: "dist/index.js",
  import: que,
  limit,
  gzip: true,
});

/** Un CSS, tal como se publica. */
const css = (name, fichero, limit) => ({
  name,
  path: `dist/styles/${fichero}`,
  limit,
  gzip: true,
  disablePlugins: ["@size-limit/esbuild"],
});

export default [
  js("Button", "{ Button }", "1.6 KB"),
  js("Dialog con sus partes", "{ Dialog, DialogTrigger, DialogContent, DialogHeader, DialogBody, DialogFooter, DialogClose }", "5 KB"),
  js("todo", "*", "58 KB"),
  css("design.css meta-importer", "igoded-design.css", "256 B"),
  css("tokens.css solo (consumer minimal)", "igoded-tokens.css", "8.5 KB"),
  css("components.css publicado", "igoded-components.css", "15 KB"),
  css("utilities.css publicado", "igoded-utilities.css", "24 KB"),
  css("base.css globales mínimos", "igoded-base.css", "600 B"),
  css("reset.css HTML nativo opt-in", "igoded-reset.css", "1.6 KB"),
  css("fonts.css Google Fonts opt-in", "igoded-fonts.css", "200 B"),
  css("state/hover.css, como cualquier otro estado", "state/hover.css", "25 KB"),
  css("state.css: todos los estados", "state/*.css", "1000 KB"),
];
