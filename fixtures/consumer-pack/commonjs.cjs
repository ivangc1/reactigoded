// Y en marcha: Node carga con `require()` un paquete que es solo ESM.
const { createElement } = require("react");
const { renderToString } = require("react-dom/server");
const { Button } = require("reactigoded");

const html = renderToString(createElement(Button, null, "Guardar"));
if (!/^<button .*Guardar<\/button>$/.test(html)) throw new Error(`Button ha pintado: ${html}`);
