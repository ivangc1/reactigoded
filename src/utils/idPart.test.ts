import { expect, it } from "vitest";
import { idPart } from "./idPart";

it("no deja espacios, y dos `value` distintos nunca dan lo mismo", () => {
  const values = ["a b", "a%20b", "a%0020b", "a\tb", "a\u00a0b", "a\u2003b", "a 03b", "a%b", "ab"];
  const trozos = values.map(idPart);
  expect(trozos.filter((trozo) => /\s/.test(trozo))).toEqual([]);
  expect(new Set(trozos).size).toBe(values.length);
});

it("sin espacios ni `%`, lo deja como está", () => {
  expect(idPart("gastos-de-envío_2")).toBe("gastos-de-envío_2");
});
