import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const src = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Cada módulo se publica como un fichero, y desde un Server Component se puede
 * importar cualquiera: el que necesita el navegador tiene que decirlo con
 * `"use client"`. Los demás llevan `@server-safe`, que es lo que hace que
 * `test:server-safe-markers` los revise. Un módulo sin ninguna de las dos cosas
 * es uno que nadie ha mirado.
 */
const modulos = ["components", "hooks", "utils"].flatMap((carpeta) =>
  readdirSync(resolve(src, carpeta), { recursive: true, encoding: "utf8" })
    .map((fichero) => `${carpeta}/${fichero.replaceAll("\\", "/")}`)
    .filter((f) => /\.tsx?$/.test(f) && !/\.(test|stories)\.|\/index\.ts$/.test(f)),
);

describe("módulos publicados", () => {
  it("los encuentra", () => {
    expect(modulos.length).toBeGreaterThan(80);
  });

  it.each(modulos)("%s dice en qué lado corre", (fichero) => {
    const codigo = readFileSync(resolve(src, fichero), "utf8");
    const deCliente = /^(?:\s|\/\/.*|\/\*[\s\S]*?\*\/)*["']use client["']/.test(codigo);
    const deServidor = /^\s*(?:\/\*)?\*\s*@server-safe\b/m.test(codigo);
    expect(deCliente).not.toBe(deServidor);
    // `renderToString` admite los hooks, así que las pruebas de servidor no lo notan. Un Server Component, no.
    if (deServidor) expect(codigo.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "")).not.toMatch(/\buse[A-Z]\w*\(/);
  });
});
