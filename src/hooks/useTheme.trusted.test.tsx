/** `useTheme` sin `data-theme`: el tema del sistema, que es el que pinta el CSS. */
import { afterEach, beforeEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { fondo } from "@/test/colores";
import { useTheme } from "./useTheme";

const html = document.documentElement;

/** Emula el tema del sistema; con `""` vuelve a ser el de verdad. */
const sistema = (tema: "light" | "dark" | "") =>
  cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: tema }],
  });

beforeEach(() => {
  html.removeAttribute("data-theme");
});
afterEach(async () => {
  html.removeAttribute("data-theme");
  await sistema("");
});

function Boton() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      {theme}
    </button>
  );
}

it("sigue al sistema hasta que alguien pone un tema, y otra vez al quitarlo", async () => {
  await sistema("light");
  render(<Boton />);
  const boton = screen.getByRole("button");
  /** Lo que dice el hook y lo que pinta el CSS. */
  const esperarTema = (tema: "light" | "dark") =>
    expect
      .poll(() => [boton.textContent, fondo(document.body)[0]! > 128])
      .toEqual([tema, tema === "light"]);

  await esperarTema("light");
  await sistema("dark");
  await esperarTema("dark");

  await userEvent.click(boton);
  await esperarTema("light");
  await sistema("light");
  await userEvent.click(boton);
  await esperarTema("dark");

  html.removeAttribute("data-theme");
  await esperarTema("light");
});
