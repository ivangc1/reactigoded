// Y en marcha: Node carga con `require()` un paquete que es solo ESM.
const { createElement } = require("react");
const { renderToString } = require("react-dom/server");
const { Button } = require("reactigoded");
const plugin = require("reactigoded/postcss");

const html = renderToString(createElement(Button, null, "Guardar"));
if (!/^<button .*Guardar<\/button>$/.test(html)) throw new Error(`Button ha pintado: ${html}`);

// Quien carga plugins por su nombre espera que `require()` dé la función, y no el módulo.
if (plugin().postcssPlugin !== "reactigoded") throw new Error(`El plugin es: ${String(plugin)}`);
