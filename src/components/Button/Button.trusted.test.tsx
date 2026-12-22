/**
 * El botón «cargando» como se ve en el navegador: el texto y el icono se esconden
 * y el indicador se distingue de su botón en todas las variantes.
 */
import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "./Button";
import { apilar, contraste, fondo } from "@/test/colores";

/** Contraste del indicador con su botón, atenuados los dos por la opacidad de este. */
const contrasteDelIndicador = (boton: HTMLElement): number => {
  const opacidad = Number(getComputedStyle(boton).opacity);
  const pagina = fondo(boton.parentElement!);
  const visto = (color: string) =>
    apilar([`rgb(${fondo(boton).join(" ")})`, color]).map((c, i) => c * opacidad + pagina[i]! * (1 - opacidad));
  return contraste(visto(getComputedStyle(boton, "::after").borderTopColor), visto("transparent"));
};

const VARIANTES = ["brand", "secondary", "success", "warning", "danger", "info"] as const;

describe("Button loading", () => {
  afterEach(() => {
    delete document.documentElement.dataset["theme"];
  });

  it.each(["dark", "light"])("tema %s: el indicador se distingue en las 24 variantes", (tema) => {
    document.documentElement.dataset["theme"] = tema;
    render(
      <>
        <style>{"* { transition: none !important }"}</style>
        {(["solid", "outline", "ghost", "link"] as const).flatMap((appearance) =>
          VARIANTES.map((variant) => (
            <Button key={`${appearance} ${variant}`} appearance={appearance} variant={variant} loading>
              {`${appearance} ${variant}`}
            </Button>
          )),
        )}
      </>,
    );
    const contrastes = screen.getAllByRole("button").map((el) => [el.textContent, contrasteDelIndicador(el)] as const);
    expect(contrastes).toHaveLength(24);
    expect(contrastes.filter(([, valor]) => valor < 3)).toEqual([]);
  });

  it("esconde el texto y el icono, y conserva su nombre", () => {
    render(
      <>
        <style>{"* { transition: none !important }"}</style>
        <Button loading>
          <svg data-testid="icono" />
          Enviando
        </Button>
      </>,
    );
    const boton = screen.getByRole("button", { name: "Enviando" });
    expect(getComputedStyle(boton).webkitTextFillColor).toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(screen.getByTestId("icono")).opacity).toBe("0");
  });
});
