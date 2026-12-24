/** `Progress` cuando la barra no se puede mover, con el CSS del navegador. */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { emula } from "@/test/emula";
import { Progress } from "./index";

afterEach(() => emula());

it.each([
  ["con movimiento reducido", { "prefers-reduced-motion": "reduce" }, "screen"],
  ["con movimiento reducido y colores forzados", { "prefers-reduced-motion": "reduce", "forced-colors": "active" }, "screen"],
  ["al imprimir", {}, "print"],
] as const)("%s, sin saber cuánto falta la barra sale entera y a rayas, no como un 30 %%", async (_, pide, media) => {
  await emula(pide, media);
  render(<Progress indeterminate />);
  const pista = screen.getByRole("progressbar");
  const barra = pista.firstElementChild!;
  expect(barra.getBoundingClientRect()).toMatchObject({
    x: pista.getBoundingClientRect().x,
    width: pista.clientWidth,
  });
  expect(getComputedStyle(barra).backgroundImage).toContain("repeating-linear-gradient");
});
