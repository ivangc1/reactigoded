/**
 * Pagination con teclado y puntero reales. Al llegar a la primera o a la última
 * página, «Anterior» o «Siguiente» quedan `disabled` justo cuando se acaban de
 * pulsar, y el navegador le quita el foco a un control deshabilitado: tiene que
 * quedarse en la paginación, en el botón de la página actual (WCAG 2.4.3).
 * happy-dom lo deja en el botón deshabilitado.
 */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Pagination } from "./Pagination";

const boton = (name: string) => screen.getByRole("button", { name });

it("«Siguiente» no se mueve de debajo del puntero al ir pasando páginas", async () => {
  render(<Pagination totalPages={10} />);
  const { x } = boton("Siguiente").getBoundingClientRect();
  for (const page of ["2", "3", "4", "5", "6", "7", "8", "9"]) {
    await userEvent.click(boton("Siguiente"));
    expect(boton(`Página ${page}`)).toHaveAttribute("aria-current", "page");
    expect(boton("Siguiente").getBoundingClientRect().x).toBe(x);
  }
});

it("cada color lleva encima su texto, también con el de tu marca", () => {
  const variantes = ["brand", "secondary", "success", "warning", "danger", "info"] as const;
  const marca = Object.fromEntries(
    variantes.map((variant, i) => [`--ig-text-on-${variant}`, `rgb(${String(i)}, 0, 0)`]),
  );
  render(
    <div style={marca}>
      {variantes.map((variant) => (
        <Pagination key={variant} aria-label={variant} variant={variant} totalPages={1} />
      ))}
    </div>,
  );
  const actuales = screen.getAllByRole("button", { current: "page" });
  expect(actuales.map((el) => getComputedStyle(el).color)).toEqual(Object.values(marca));
});

describe("Pagination: el foco al llegar a un extremo", () => {
  it("Enter en «Siguiente» hasta la última página: el foco pasa a la página actual", async () => {
    render(<Pagination totalPages={4} />);
    boton("Siguiente").focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(boton("Página 3")).toHaveAttribute("aria-current", "page");
    expect(boton("Siguiente")).toHaveFocus();

    await userEvent.keyboard("{Enter}");
    expect(boton("Siguiente")).toBeDisabled();
    expect(boton("Página 4")).toHaveAttribute("aria-current", "page");
    expect(boton("Página 4")).toHaveFocus();

    // El teclado sigue desde ahí, no desde el principio de la página.
    await userEvent.tab({ shift: true });
    expect(boton("Página 3")).toHaveFocus();
  });

  it("igual con «Anterior» en la primera, y con Espacio", async () => {
    render(<Pagination totalPages={4} defaultPage={2} />);
    boton("Anterior").focus();
    await userEvent.keyboard(" ");
    expect(boton("Anterior")).toBeDisabled();
    expect(boton("Página 1")).toHaveAttribute("aria-current", "page");
    expect(boton("Página 1")).toHaveFocus();
  });

  it("igual con el puntero", async () => {
    render(<Pagination totalPages={2} />);
    await userEvent.click(boton("Siguiente"));
    expect(boton("Siguiente")).toBeDisabled();
    expect(boton("Página 2")).toHaveFocus();
  });
});
