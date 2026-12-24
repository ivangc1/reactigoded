/**
 * Lo que cambia con el ancho de la pantalla cambia a la vez: `Navbar`, `ig-container` y los
 * prefijos. Se mide en `rem`: cuenta la letra que cada cual tiene puesta en su navegador.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, page } from "vitest/browser";
import { Navbar, NavbarMenuButton } from "@/components/Navbar";
import { createGenerator } from "../tools/generator.ts";
import tokens from "./igoded-tokens.css?raw";
import utilities from "./igoded-utilities.css?raw";

const { css } = createGenerator({ utilities, tokens }).generate(["md:ig-underline", "max-md:ig-italic"]);

/** La que se elige en los ajustes del navegador, no la de `<html>` en el CSS. */
const letraDelNavegador = (px: number) => cdp().send("Page.setFontSizes", { fontSizes: { standard: px, fixed: px } });

afterEach(async () => {
  await letraDelNavegador(16);
  await page.viewport(1280, 800);
});

it.each([
  [16, 767, "640px", "pequeña"],
  [16, 768, "768px", "mediana"],
  [32, 1535, "1280px", "pequeña"],
  [32, 1536, "1536px", "mediana"],
])("con la letra a %i px, una pantalla de %i", async (letra, ancho, contenedor, pantalla) => {
  await letraDelNavegador(letra);
  await page.viewport(ancho, 800);
  render(
    <>
      <style>{css}</style>
      <Navbar>
        <NavbarMenuButton />
      </Navbar>
      <p className="ig-container md:ig-underline max-md:ig-italic">Texto</p>
    </>,
  );
  const { maxWidth, textDecorationLine, fontStyle } = getComputedStyle(screen.getByText("Texto"));
  expect({ maxWidth, textDecorationLine, fontStyle, boton: screen.queryAllByRole("button").length }).toEqual(
    pantalla === "pequeña"
      ? { maxWidth: contenedor, textDecorationLine: "none", fontStyle: "italic", boton: 1 }
      : { maxWidth: contenedor, textDecorationLine: "underline", fontStyle: "normal", boton: 0 },
  );
});
