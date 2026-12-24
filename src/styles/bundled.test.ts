// @vitest-environment node
/**
 * Las hojas, como quedan en una app hecha con Vite: al compilarla, Lightning CSS las encoge y las adapta a navegadores
 * de 2023, y Next hace lo mismo con Turbopack. Por el camino no se puede perder ningún selector, ni ninguna de sus
 * propiedades.
 */
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import postcss, { type Container } from "postcss";
import { build, type Rolldown } from "vite";
import { createGenerator } from "../tools/generator.ts";

const lee = (hoja: string) => readFileSync(resolve(import.meta.dirname, hoja), "utf8");
const HOJAS = ["tokens", "base", "components", "utilities", "reset"].map((nombre) => [nombre, lee(`igoded-${nombre}.css`)] as const);

/** El CSS que deja `vite build`, sin configurar nada. */
async function compilada(css: string): Promise<string> {
  const { output } = (await build({
    configFile: false,
    logLevel: "error",
    build: { write: false, rolldownOptions: { input: "app" } },
    plugins: [
      {
        name: "app",
        resolveId: (id) => (id === "app" ? id : id === "app.css" ? "/app.css" : null),
        load: (id) => (id === "app" ? 'import "app.css"' : id === "/app.css" ? css : null),
      },
    ],
  })) as Rolldown.RolldownOutput;
  const hoja = output.find(({ fileName }) => fileName.endsWith(".css"));
  return hoja?.type === "asset" ? String(hoja.source) : "";
}

/** Escrito de una sola forma: `@media (min-width: 1px)` y `@media (width>=1px)` son lo mismo. */
const igual = (texto: string) =>
  texto
    .replace(/\s+/g, " ")
    .replace(/\s*([>+~,()<=])\s*|(:)\s+/g, "$1$2")
    .replace(/["']|\\(?=[ :])/g, "")
    .replace(/\((min|max)-([a-z]+):/g, (_, lado: string, medida: string) => `(${medida}${lado === "min" ? ">=" : "<="}`)
    .replace(/::(before|after|first-letter|first-line)/g, ":$1")
    .replace(/\*(?=:)/g, "")
    .replace("(even)", "(2n)")
    .replace("and(not(prefers-color-scheme:light))", "and not(prefers-color-scheme:light)");

/** De cada selector, con las reglas `@` en las que está, sus propiedades. */
function propiedades(css: string): Map<string, Set<string>> {
  const deCada = new Map<string, Set<string>>();
  const mira = (caja: Container, dentro: string, padre: string): void => {
    caja.each((n) => {
      if (n.type === "atrule" && n.nodes && !n.name.includes("keyframes")) mira(n, `${dentro}${igual(`@${n.name} ${n.params}`)} · `, padre);
      if (n.type !== "rule") return;
      for (const selector of n.selectors.map((s) => igual(padre ? s.replaceAll("&", padre) : s))) {
        const clave = dentro + selector;
        const suyas = deCada.get(clave) ?? new Set();
        for (const d of n.nodes) if (d.type === "decl") suyas.add(d.prop);
        if (suyas.size > 0) deCada.set(clave, suyas);
        mira(n, dentro, selector);
      }
    });
  };
  mira(postcss.parse(css), "", "");
  return deCada;
}

/** Las que junta en otra. */
const JUNTAS: Record<string, string> = { "container-type": "container", "container-name": "container", "border-top-color": "border-color" };

async function sePierde(css: string): Promise<string[]> {
  const queda = propiedades(await compilada(css));
  return [...propiedades(css)].flatMap(([selector, suyas]) => {
    const quedan = queda.get(selector);
    if (!quedan) return [selector];
    return [...suyas].filter((p) => !quedan.has(p) && !quedan.has(JUNTAS[p] ?? "")).map((p) => `${selector} { ${p} }`);
  });
}

describe("una app hecha con Vite no pierde nada", () => {
  it.each(HOJAS)("de igoded-%s.css", async (_, css) => {
    expect(await sePierde(css)).toEqual([]);
  });

  it("de ningún prefijo", async () => {
    const [tokens, utilities] = [lee("igoded-tokens.css"), lee("igoded-utilities.css")];
    const { generate, prefixes } = createGenerator({ utilities, tokens });
    const { css } = generate(prefixes.map((prefijo) => `${prefijo}:ig-underline`));
    expect(propiedades(css).size).toBeGreaterThan(100);
    expect(await sePierde(css)).toEqual([]);
  });
});
