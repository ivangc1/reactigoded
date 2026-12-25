// Y en marcha: Node carga con `require()` un paquete que es solo ESM.
const { createElement } = require("react");
const { renderToString } = require("react-dom/server");
const { Button } = require("reactigoded");
const postcss = require("reactigoded/postcss");
const vite = require("reactigoded/vite");

// Un `<button>` que dice «Guardar». Lo que lleve por dentro es cosa del componente.
const html = renderToString(createElement(Button, null, "Guardar"));
if (!/^<button .*<\/button>$/.test(html) || html.replace(/<[^>]*>/g, "") !== "Guardar") throw new Error(`Button ha pintado: ${html}`);

// Quien carga un plugin espera que `require()` dé la función, y no el módulo.
if (postcss().postcssPlugin !== "reactigoded") throw new Error(`El plugin de PostCSS es: ${String(postcss)}`);
if (vite()[0].name !== "reactigoded") throw new Error(`El plugin de Vite es: ${String(vite)}`);
