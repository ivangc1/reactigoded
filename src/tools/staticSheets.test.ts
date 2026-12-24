// @vitest-environment node
/** Las hojas de `styles/prefixes/`, y la página de ejemplo que las usa. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { findClasses } from "./findClasses.ts";
import { createGenerator } from "./generator.ts";
import { STATIC_PREFIXES, staticSheet } from "./staticSheets.ts";

const lee = (ruta: string) => readFileSync(join(import.meta.dirname, "..", ruta), "utf8");
const generator = createGenerator({ utilities: lee("styles/igoded-utilities.css"), tokens: lee("styles/igoded-tokens.css") });

it("cada hoja lleva todas las clases sueltas, y van en el orden en que gana una a otra", () => {
  for (const prefix of STATIC_PREFIXES) {
    const { unknown } = generator.generate(findClasses(generator.classes.map((name) => `${prefix}:${name}`).join(" ")));
    expect([...unknown]).toEqual([]);
    expect(staticSheet(generator, prefix)).toContain(`.${prefix}\\:ig-flex`);
  }
  const { css } = generator.generate(STATIC_PREFIXES.toReversed().map((prefix) => `${prefix}:ig-flex`));
  const conditions = ["sm", "md", "lg", "xl", "dark"];
  // Las condiciones pesan menos que los estados y, juntas en una hoja, van antes.
  const order = [...new Set([...css.matchAll(/\.([\w-]+)\\:ig-flex/g)].map(([, prefix = ""]) => prefix))];
  expect(order).toEqual([...conditions, ...STATIC_PREFIXES.filter((prefix) => !conditions.includes(prefix))]);
});

it("la página de ejemplo solo usa clases que existen y carga justo las hojas que usa", () => {
  const page = lee("stories/Cookbook/solo-css.html");
  const names = [...findClasses(page.replaceAll(/<!--.*-->|<link.*>/g, ""))];
  const { unknown } = generator.generate(names);
  const components = lee("styles/igoded-components.css");
  expect(names.length).toBeGreaterThan(30);
  expect([...unknown.keys()].filter((name) => !new RegExp(`\\.${name}(?![\\w-])`).test(components))).toEqual([]);

  const loaded = [...page.matchAll(/\/prefixes\/([\w-]+)\.css/g)].map(([, prefix = ""]) => prefix);
  const used = new Set(names.filter((name) => name.includes(":")).map((name) => name.split(":")[0] ?? ""));
  expect(loaded).toEqual(STATIC_PREFIXES.filter((prefix) => used.has(prefix)));
  expect(loaded).toHaveLength(used.size);
});
