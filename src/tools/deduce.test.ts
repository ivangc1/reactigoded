// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { transformSync } from "esbuild";
import { describe, expect, it } from "vitest";
import { createDeduction } from "./deduce.ts";
import { createGenerator } from "./generator.ts";
import { readClasses, readTokens } from "./sheet.ts";

const read = (sheet: string) => readFileSync(resolve(import.meta.dirname, `../styles/igoded-${sheet}.css`), "utf8");

describe.each([
  ["de `src`", (css: string) => css],
  ["publicada, que va minificada", (css: string) => transformSync(css, { loader: "css", minify: true }).code],
])("con la hoja %s", (_, como) => {
  const sheets = { utilities: como(read("utilities")), tokens: como(read("tokens")) };
  const classes = new Map([...readClasses(sheets.utilities).classes, ...readClasses(sheets.tokens).classes]);
  const tokens = readTokens(sheets.tokens);
  const deduce = createDeduction(classes, tokens, ["acme"]);
  const { generate } = createGenerator(sheets, { colors: ["acme"] });

  /** Lo que hace una clase, sin su nombre y escrito siempre igual: `0.5` y `.5`, `75ms` y `.075s`, el token y su valor. */
  const says = (rules: ReturnType<typeof deduce>) =>
    rules?.map(({ template, body }) =>
      `${template} ${body}`
        .replace(/var\((--ig-(?:space-\d|duration|glow|gradient)[\w-]*)\)/g, (token, name: string) => tokens.get(name) ?? token)
        .replace(/([\d.]+)ms\b/g, (_, ms: string) => `${String(Number(ms) / 1000)}s`)
        .replace(/(?<![\w.#])0(?=\.\d)/g, "")
        .replace(/\s+|;$/g, ""),
    );

  it("deduce lo mismo que dice la hoja", () => {
    // Escritas de otra forma: el 0, y el negro y el blanco con opacidad (`rgb(0 0 0 / 0.5)`).
    const names = [...classes.keys()].filter((name) => !/-0$|(?:black|white)\/\d+$/.test(name) && deduce(name));
    expect(names.length).toBeGreaterThan(2000);
    expect(names.filter((name) => String(says(deduce(name))) !== String(says(classes.get(name))))).toEqual([
      // Con colores forzados van del color del texto, y la marca, del de los enlaces.
      ...["ig-tone-success", "ig-tone-warning", "ig-tone-danger"],
    ]);
  });

  it("de las que llevan un número o la marca, las que no siguen a sus hermanas son estas", () => {
    const own = [...classes.keys()].filter((name) => /[1-9]\d*$|-brand$/.test(name) && !deduce(name));
    expect(own.toSorted()).toEqual([
      "ig--scale-x-100",
      "ig--scale-y-100",
      "ig--translate-1/2",
      // Estas llevan más colores que la marca.
      "ig-filter-brand",
      "ig-gradient-conic-brand",
      "ig-gradient-radial-brand",
      ...["b", "bl", "br", "l", "r", "t", "tl", "tr"].map((side) => `ig-gradient-to-${side}-brand`),
    ]);
  });

  it.each([
    ["ig-p-13", "padding: calc(var(--ig-space-unit) * 13)"],
    ["ig-p-9.25", "padding: calc(var(--ig-space-unit) * 9.25)"],
    ["ig--mt-7", "margin-top: calc(var(--ig-space-unit) * -7)"],
    ["ig-z-35", "z-index: 35"],
    ["ig-order-0", "order: 0"],
    ["ig-opacity-35", "opacity: 0.35"],
    ["ig-duration-250", "--ig-duration: 0.25s; transition-duration: var(--ig-duration)"],
    ["ig-leading-7.5", "--ig-leading: calc(var(--ig-space-unit) * 7.5); line-height: var(--ig-leading)"],
    ["ig-grid-cols-16", "grid-template-columns: repeat(16, minmax(0, 1fr))"],
    ["ig-w-5/7", "width: 71.428571%"],
    ["ig--translate-x-1/3", "--ig-translate-x: -33.333333%"],
    ["ig-aspect-3/2", "aspect-ratio: 3 / 2"],
    ["ig-border-neutral-300", "border-color: var(--ig-neutral-300)"],
    ["ig-fill-text-muted", "fill: var(--ig-text-muted)"],
    ["ig-bg-brand/35", "background-color: color-mix(in srgb, var(--ig-brand) 35%, transparent)"],
    ["ig-via-vitreus-lux/50", "--ig-gradient-via: color-mix(in srgb, var(--ig-vitreus-lux) 50%, transparent),"],
    ["ig-bg-acme", "background-color: var(--ig-acme)"],
    ["ig-ring-acme/60", "--ig-ring-color: color-mix(in srgb, var(--ig-acme) 60%, transparent)"],
    ["ig-text-on-acme", "color: var(--ig-text-on-acme)"],
    ["ig-text-shadow-acme", "text-shadow: 0 2px 8px color-mix(in srgb, var(--ig-acme) 50%, transparent)"],
    ["ig-glow-pulse-acme", "--ig-glow-pulse-color: var(--ig-acme); animation: ig-glow-pulse-color 2s ease-in-out infinite"],
    ["ig-tone-acme", "--ig-tone: var(--ig-acme); --ig-text-on-tone: var(--ig-text-on-acme); --ig-toned: 1"],
    ["ig-bg-tone/35", "background-color: color-mix(in srgb, var(--ig-tone) 35%, transparent)"],
  ])("%s: %s", (name, body) => {
    const [, selector, does] = /^\.(\S+) \{ (.*?);? \}/m.exec(generate([name]).css.replace(/^@.*\n/gm, "")) ?? [];
    expect(selector?.replaceAll("\\", "")).toBe(name);
    expect(does?.replaceAll(/\s/g, "")).toBe(body.replaceAll(/\s/g, ""));
  });

  it.each(["vitreus", "axis", "laurus", "rutilus", "malum", "kobalium", "cinis", "fundus"])("todas las de %s, el color de la paleta", (color) => {
    const familias = ["bg", "text", "text-on", "border", "ring", "outline", "fill", "stroke", "from", "to", "decoration", "caret", "accent", "divide", "tone"];
    const names = familias.flatMap((familia) => [`ig-${familia}-${color}`, `hover:ig-${familia}-${color}`, `md:dark:ig-${familia}-${color}`]);
    expect([...generate([...names, `ig-bg-${color}/20`, `hover:ig-text-${color}/60`]).unknown.keys()]).toEqual([]);
    expect(generate([`ig-bg-${color}`]).css).toBe(generate(["ig-bg-brand"]).css.replaceAll("brand", color));
  });

  it("no se inventa las que no se sabe qué harían", () => {
    const names = [
      ...["ig-p-9.3", "ig-z-1.5", "ig-text-neutral-150", "ig-tracking-7", "ig-blur-5"],
      ...["ig-w-1/0", "ig-p-1/2", "ig-font-1/2"],
      ...["ig-grid-cols-0", "ig-col-span-0", "ig-row-start-0", "ig-col-end-0", "ig-columns-0", "ig-line-clamp-0", "ig-orphans-0", "ig-widows-0"],
      ...["ig-bg-otro", "ig-text-on-neutral-300", "ig-shadow-acme", "ig-gradient-to-r-acme", "ig-btn-acme"],
      ...["ig-tone-otro", "ig-tone-neutral-300", "ig-tone-text-muted", "ig-tone-tone", "ig-tone-brand/50"],
      ...["ig-bg-brand/135", "ig-bg-brand/1.5", "ig-p-4/50", "ig-text-gradient-brand/50"],
      ...["ig-p-05", "ig-p-1.50", "ig-w-01/2", "ig-w-1/02", "ig-aspect-03/2", "ig-bg-brand/05", `ig-z-1${"0".repeat(21)}`],
    ];
    expect([...generate(names).unknown.keys()]).toEqual(names);
  });
});

describe("en su sitio", () => {
  const { generate } = createGenerator({ utilities: read("utilities"), tokens: read("tokens") });
  const order = (css: string) => [...css.matchAll(/\.((?:\\.|[\w-])+) \{/g)].map(([, name = ""]) => name.replaceAll("\\", ""));

  it("entre las de su familia, y delante de las más concretas", () => {
    expect(order(generate(["ig-pt-13", "ig-px-2", "ig-p-14", "ig-p-13", "ig-p-12"]).css)).toEqual([
      "ig-p-12",
      "ig-p-13",
      "ig-p-14",
      "ig-px-2",
      "ig-pt-13",
    ]);
  });

  it("para ir detrás de `utilities.css`, repite las que tienen que ganarle", () => {
    // Las que van antes que ella no hacen falta: ya pierden.
    const names = ["ig-flex", "ig-p-13", "ig-px-2", "md:ig-p-4"];
    expect(order(generate(names, { standalone: false }).css)).toEqual(["ig-p-13", "ig-px-2", "md:ig-p-4"]);
    expect(order(generate(["ig-flex", "ig-px-2"], { standalone: false }).css)).toEqual([]);
    // Lo que un elemento dice de sus hijos va antes que todas, también que las del color, que están en la hoja de los tokens.
    const alsoOfChildren = ["ig-flex", "ig-tone-danger", "*:ig-p-4"];
    for (const standalone of [true, false]) expect(order(generate(alsoOfChildren, { standalone }).css)).toEqual(["ig-flex", "ig-tone-danger", "ig-tone-danger"]);
    expect(order(generate(["ig-flex", "ig-tone-danger"]).css)).toEqual(["ig-flex"]);
  });
});
