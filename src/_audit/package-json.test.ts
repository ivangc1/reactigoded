/**
 * package-json.test.ts — lo que `package.json` le dice a quien instala el paquete.
 *
 * Se lee con el React que se usa aquí para probarlo todo (`devDependencies`): al pasar a la 20, estas pruebas piden
 * ampliar también lo que se admite.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
  peerDependencies: Record<string, string>;
  peerDependenciesMeta: Record<string, { optional?: boolean }>;
  devDependencies: Record<string, string>;
  browserslist?: unknown;
};
const probado = /^\^(\d+)\./.exec(pkg.devDependencies.react ?? "")?.[1] ?? "(ninguno)";

describe("package.json: lo que pide a quien lo instala", () => {
  it("React, solo en la versión mayor con la que se prueba", () => {
    // Con `>=19.0.0`, npm instalaba el paquete junto a un React 20 sin avisar. Y estrechar un rango ya publicado
    // rompe; ampliarlo, no.
    const rango = `^${probado}.0.0`;
    expect(pkg.peerDependencies).toEqual({ "@types/react": rango, react: rango, "react-dom": rango });
  });

  it("los tipos de React, solo a quien use TypeScript", () => {
    // Los `.d.ts` importan los tipos de React. Declarados, el gestor de paquetes les da los de la aplicación, y no
    // los de otra del mismo repositorio.
    expect(pkg.peerDependenciesMeta).toEqual({ "@types/react": { optional: true } });
  });

  it("y no le impone sus navegadores: sin `browserslist`", () => {
    // Autoprefixer lo busca desde la carpeta de cada hoja hacia arriba: con las de `reactigoded` encontraría este, y
    // no el de la aplicación. Los navegadores que se admiten están en el README.
    expect(pkg.browserslist).toBeUndefined();
  });
});
