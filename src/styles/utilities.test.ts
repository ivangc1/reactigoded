// @vitest-environment node
/** Las clases de `igoded-utilities.css`, todas a la vez: que no se repitan. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { createGenerator, escapeClass } from "../tools/generator.ts";

const read = (sheet: string) => readFileSync(resolve(import.meta.dirname, `igoded-${sheet}.css`), "utf8");
const { classes, generate } = createGenerator({ utilities: read("utilities"), tokens: read("tokens") });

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
  for (const name of classes) {
    // `ig-w-2/4` es `ig-w-1/2`, pero quien cuenta en cuartos no tiene que simplificar.
    if (name.includes("/")) continue;
    const css = inHorizontal(generate([name], { standalone: false }).css.replaceAll(`.${escapeClass(name)}`, "&"));
    does.set(css, [...(does.get(css) ?? []), name]);
  }
  const same = [...does.values()].filter((names) => names.length > 1);
  // Una quita la sombra de cualquiera; la otra es una de las formas de `ig-neuo`.
  expect(same).toEqual([["ig-neuo-flat", "ig-shadow-none"]]);
});
