// @vitest-environment node
/** Las clases de `igoded-utilities.css`, todas a la vez: que no se repitan y que no falte ninguna. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { readClasses } from "../tools/sheet.ts";

const { classes } = readClasses(readFileSync(resolve(import.meta.dirname, "igoded-utilities.css"), "utf8"));

/** Con el texto en horizontal, `inline-size` es `width`, y poner `left` y `right` es poner `inset-inline`. */
const inHorizontal = (css: string) =>
  css
    .replaceAll("inset-", "")
    .replaceAll("inline-size", "width")
    .replaceAll("block-size", "height")
    .replace(/left: ([^;]+); [\w-]*right: \1;/g, "inline: $1;")
    .replace(/top: ([^;]+); [\w-]*bottom: \1;/g, "block: $1;");

it("no hay dos clases que hagan lo mismo", () => {
  const does = new Map<string, string[]>();
  for (const [name, rules] of classes) {
    // `ig-w-2/4` es `ig-w-1/2`, pero quien cuenta en cuartos no tiene que simplificar.
    if (name.includes("/")) continue;
    const css = inHorizontal(rules.map(({ within, template, body }) => [...within, template, body].join(" ")).join("\n"));
    does.set(css, [...(does.get(css) ?? []), name]);
  }
  const same = [...does.values()].filter((names) => names.length > 1);
  // Una quita la sombra de cualquiera; la otra es una de las formas de `ig-neuo`.
  expect(same).toEqual([["ig-neuo-flat", "ig-shadow-none"]]);
});

/**
 * Las familias que se parecen llevan los mismos pasos: quien ha usado `ig-pt-6` escribe `ig-pr-6` sin mirar si está. Un
 * paso nuevo va a todas las de su línea.
 */
describe("ninguna familia se queda a medias", () => {
  const SPACE = "0 px 0.5 1 1.5 2 2.5 3 3.5 4 5 6 7 8 9 10 11 12 14 16 20 24 28 32";
  const SIZE = `${SPACE} 36 40 44 48 52 56 60 64 72 80 96`;
  const OUT = "px 0.5 1 1.5 2 3 4 5 6 8 10 12 16";
  const NUMBER = /^(?:px|[\d.]+)$/;
  const COLORS = "brand secondary success warning danger info";
  const WITH_TONE = `${COLORS} tone`;
  const COLOR = new RegExp(`^(?:${WITH_TONE.replaceAll(" ", "|")})$`);

  const PART = /^\d+\/\d+$/;

  it.each<[steps: string, like: RegExp, families: string]>([
    [SPACE, NUMBER, "p px py pt pr pb pl ps pe m mx my mt mr mb ml ms me gap gap-x gap-y space-x space-y"],
    [SPACE, NUMBER, "inset inset-x inset-y inset-s inset-e top right bottom left"],
    [SIZE, NUMBER, "w h size min-w max-w min-h max-h basis"],
    [OUT, NUMBER, "-m -mx -my -mt -mr -mb -ml -ms -me -space-x -space-y -translate-x -translate-y"],
    [OUT, NUMBER, "-inset -inset-x -inset-y -inset-s -inset-e -top -right -bottom -left"],
    [`0 ${OUT}`, NUMBER, "translate-x translate-y"],
    ["1/2 1/3 2/3 1/4 2/4 3/4 1/5 2/5 3/5 4/5 1/6 2/6 3/6 4/6 5/6", PART, "w h basis"],
    ["1/2", PART, "translate-x translate-y -translate-x -translate-y"],
    ["1/2", PART, "inset inset-x inset-y inset-s inset-e top right bottom left"],
    ["1/2", PART, "-inset -inset-x -inset-y -inset-s -inset-e -top -right -bottom -left"],
    ["auto full", /^(?:auto|full)$/, "inset inset-x inset-y inset-s inset-e top right bottom left w h size basis"],
    ["min max fit", /^(?:min|max|fit)$/, "w h size min-w max-w min-h max-h"],
    ["0 4 8 12 16 20 24", NUMBER, "scroll-m scroll-mx scroll-my scroll-mt scroll-mr scroll-mb scroll-ml scroll-ms scroll-me"],
    ["0 4 8 12 16 20 24", NUMBER, "scroll-p scroll-px scroll-py scroll-pt scroll-pr scroll-pb scroll-pl scroll-ps scroll-pe"],
    ["0 2 4", NUMBER, "border-x border-y border-t border-r border-b border-l border-s border-e"],
    ["none sm md lg xl 2xl 3xl full", /^(?:none|full|\d?[a-z]{2})$/, "rounded-tl rounded-tr rounded-br rounded-bl"],
    ["none sm md lg xl 2xl 3xl full", /^(?:none|full|sm|md|lg|\d?xl)$/, "rounded rounded-t rounded-r rounded-b rounded-l rounded-s rounded-e"],
    ["none sm md lg xl 2xl 3xl full", /^(?:none|full|sm|md|lg|\d?xl)$/, "rounded-ss rounded-se rounded-es rounded-ee"],
    ["0 75 100 150 200 300 500 700 1000 1500 2000 2500 3000 4000 5000", NUMBER, "duration delay"],
    ["1 2 3 6 12", /^[1-9]\d*$/, "skew-x skew-y -skew-x -skew-y"],
    ["auto hidden clip visible scroll", /^[a-z]+$/, "overflow overflow-x overflow-y"],
    ["auto contain none", /^[a-z]+$/, "overscroll overscroll-x overscroll-y"],
    ["start end center stretch", /^(?:start|end|center|stretch)$/, "items self place-items place-self justify-items justify-self"],
    ["1 2 3 6 12 45 90 180", /^[1-9]\d*$/, "rotate -rotate"],
    [WITH_TONE, COLOR, "text text-on text-gradient text-glow text-shadow bg gradient from via to border divide column-rule"],
    [WITH_TONE, COLOR, "decoration ring outline caret accent fill stroke marker placeholder selection glass neuo"],
    [WITH_TONE, COLOR, "glow glow-pulse drop-shadow"],
    [COLORS, COLOR, "filter"],
    ["10 20", NUMBER, WITH_TONE.replace(/\w+/g, "bg-$&/")],
    ["10 20 30 50 70", NUMBER, "bg-black/ from-black/ via-black/ to-black/"],
    ["10 20 30 50", NUMBER, "bg-white/ from-white/ via-white/ to-white/"],
  ])("%s, en las que son como %s", (steps, like, families) => {
    for (const family of families.split(" ")) {
      const start = `ig-${family}${family.endsWith("/") ? "" : "-"}`;
      const found = [...classes.keys()].filter((name) => name.startsWith(start)).map((name) => name.slice(start.length));
      expect(new Set(found.filter((step) => like.test(step))), family).toEqual(new Set(steps.split(" ")));
    }
  });
});

it("la que tiene los seis colores tiene también `tone`, el del componente", () => {
  const brand = [...classes.keys()].filter((name) => /-brand\b/.test(name));
  expect(brand.length).toBeGreaterThan(40);
  expect(brand.filter((name) => !classes.has(name.replace("-brand", "-tone"))).toSorted()).toEqual([
    // Un filtro hecho para cada una.
    "ig-filter-brand",
    // Dos colores a la vez.
    ...["danger", "secondary", "success", "warning"].map((color) => `ig-gradient-brand-${color}`),
    // Los dos tonos de la paleta.
    "ig-gradient-conic-brand",
    "ig-gradient-radial-brand",
    ...["b", "bl", "br", "l", "r", "t", "tl", "tr"].map((side) => `ig-gradient-to-${side}-brand`),
    ...["secondary", "success"].map((color) => `ig-text-gradient-brand-${color}`),
  ]);
});
