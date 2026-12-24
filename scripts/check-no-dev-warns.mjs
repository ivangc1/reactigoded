#!/usr/bin/env node
/**
 * check-no-dev-warns.mjs — los avisos `[reactigoded]` salen en desarrollo y no
 * llegan a producción.
 *
 * Son la ayuda para quien usa mal un componente, y tienen dos formas de
 * romperse. Una, sin guard: se quedan en la app publicada. Otra, con el guard
 * resuelto al construir la librería: nadie los ve nunca. Así estuvieron de
 * beta.21 a rc.4, con este gate en verde porque solo miraba la primera.
 *
 * En `src` el guard es `import.meta.env.DEV`; `vite.lib.config.ts` lo publica
 * como `process.env.NODE_ENV !== "production"`. Se junta `dist/` como lo haría
 * el bundler de una app (`lib/js-publicado.mjs`) y se mira:
 *   (a) con `NODE_ENV=production`: ningún `[reactigoded]`;
 *   (b) con `NODE_ENV=development`: están;
 *   (c) ningún `import.meta.env`: fuera de Vite no existe, y leerlo rompe la app.
 * Solo cuenta ese prefijo: los `console.error` de `tabbable` y otras
 * dependencias son suyos.
 *
 * Invoker: `npm run test:no-dev-warns` (`verify:unit` y `verify.yml`), después de
 * `npm run build`. Sin flags. Fallback: ERROR (exit 1).
 */
import { jsPublicado } from "./lib/js-publicado.mjs";

const PREFIJO = "[reactigoded]";

/**
 * @param {string} js
 * @param {string} texto
 * @returns {string[]} cada aparición, con lo que la rodea.
 */
function apariciones(js, texto) {
  const sitios = [];
  for (let i = js.indexOf(texto); i !== -1; i = js.indexOf(texto, i + 1)) {
    sitios.push(js.slice(Math.max(0, i - 20), i + texto.length + 40).replace(/\s+/g, " "));
  }
  return sitios;
}

const enProduccion = jsPublicado("production");
const fallos = [];

const seQuedan = apariciones(enProduccion, PREFIJO);
if (seQuedan.length > 0) {
  fallos.push(
    `${String(seQuedan.length)} aviso(s) llegan a producción. Van detrás de \`import.meta.env.DEV\` ` +
      `(ver src/components/Slider/Slider.tsx):\n    ${seQuedan.join("\n    ")}`,
  );
}

const enDesarrollo = apariciones(jsPublicado("development"), PREFIJO).length;
if (enDesarrollo === 0) {
  fallos.push(
    "en desarrollo no hay ningún aviso: el build de la librería los ha quitado. ¿Falta el " +
      "`define` de `import.meta.env.DEV` en vite.lib.config.ts?",
  );
}

const deVite = apariciones(enProduccion, "import.meta.env");
if (deVite.length > 0) {
  fallos.push(`queda \`import.meta.env\`, que solo existe en Vite:\n    ${deVite.join("\n    ")}`);
}

if (fallos.length > 0) {
  for (const f of fallos) console.error(`✗ ${f}`);
  process.exit(1);
}
console.log(`✓ avisos de desarrollo: ${String(enDesarrollo)} en desarrollo, 0 en producción.`);
