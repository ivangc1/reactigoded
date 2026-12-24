/** `Progress` cuando la barra no se puede mover, con el CSS del navegador. */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp } from "vitest/browser";
import { Progress } from "./index";

/** Emula lo que pide el usuario o la impresora; sin nada, vuelve lo de verdad. */
const emular = (media = "", movimiento = "", colores = "") =>
  cdp().send("Emulation.setEmulatedMedia", {
    media,
    features: [
      { name: "prefers-reduced-motion", value: movimiento },
      { name: "forced-colors", value: colores },
    ],
  });
afterEach(() => emular());

it.each([
  { caso: "con movimiento reducido", emulado: ["", "reduce"] },
  { caso: "con movimiento reducido y colores forzados", emulado: ["", "reduce", "active"] },
  { caso: "al imprimir", emulado: ["print"] },
])("$caso, sin saber cuánto falta la barra sale entera y a rayas, no como un 30 %", async ({ emulado }) => {
  await emular(...emulado);
  render(<Progress indeterminate />);
  const pista = screen.getByRole("progressbar");
  const barra = pista.firstElementChild!;
  expect(barra.getBoundingClientRect()).toMatchObject({
    x: pista.getBoundingClientRect().x,
    width: pista.clientWidth,
  });
  expect(getComputedStyle(barra).backgroundImage).toContain("repeating-linear-gradient");
});
