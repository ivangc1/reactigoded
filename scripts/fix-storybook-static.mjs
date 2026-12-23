#!/usr/bin/env node
/**
 * Corrige el HTML que deja `storybook build`, que es lo que leen los buscadores, las vistas
 * previas de un enlace y quien no tiene JavaScript: dice que la web está en inglés y que se
 * llama «storybook - Storybook», delante del título de `.storybook/manager-head.html`.
 *
 * Lo lanza `npm run build-storybook`. Si Storybook cambia su plantilla y ya no está lo que
 * hay que corregir, falla.
 */
import { readFileSync, writeFileSync } from "node:fs";

const IDIOMA = [/<html lang="[^"]*"/, '<html lang="es"'];

/** @param {string} fichero @param {[RegExp, string][]} cambios */
function corrige(fichero, cambios) {
  const ruta = `storybook-static/${fichero}`;
  let html = readFileSync(ruta, "utf8");
  for (const [busca, pone] of cambios) {
    if (!busca.test(html)) {
      console.error(`[fix-storybook-static] ${ruta}: no aparece ${String(busca)}. ¿Ha cambiado la plantilla de Storybook?`);
      process.exit(1);
    }
    html = html.replace(busca, pone);
  }
  writeFileSync(ruta, html);
}

corrige("index.html", [
  IDIOMA,
  // El primero de los dos.
  [/<title>[^<]*<\/title>\s*(?=[\s\S]*<title>)/, ""],
]);
corrige("iframe.html", [IDIOMA, [/<title>[^<]*<\/title>/, "<title>Igoded Design System</title>"]]);
