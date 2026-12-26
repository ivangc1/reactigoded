/**
 * Pagination con teclado y puntero reales. Al llegar a la primera o a la última
 * página, «Anterior» o «Siguiente» quedan `disabled` justo cuando se acaban de
 * pulsar, y el navegador le quita el foco a un control deshabilitado: tiene que
 * quedarse en la paginación, en el botón de la página actual (WCAG 2.4.3).
 * happy-dom lo deja en el botón deshabilitado.
 */
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { arbolDe } from "@/test/accesibilidad";
import { emula } from "@/test/emula";
import { conReset } from "@/test/reset";
import { Pagination, type PaginationProps } from "./index";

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

it("en una pantalla de 320 px no se sale: sigue en otra línea", () => {
  render(<Pagination style={{ width: 300 }} totalPages={20} defaultPage={10} />);
  const nav = screen.getByRole("navigation");
  expect(nav.scrollWidth).toBe(nav.clientWidth);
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

  it("si tu CSS esconde los números, pasa al otro botón", async () => {
    render(
      <>
        <style>{".ig-pagination-item:not(.ig-pagination-prev, .ig-pagination-next) { display: none }"}</style>
        <Pagination totalPages={2} />
      </>,
    );
    boton("Siguiente").focus();
    await userEvent.keyboard("{Enter}");
    expect(boton("Anterior")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(boton("Siguiente")).toHaveFocus();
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

describe("Pagination con getPageHref: las páginas son enlaces", () => {
  const getPageHref = (page: number) => `#pagina-${String(page)}`;
  const enlace = (name: string) => screen.getByRole("link", { name });

  /** Los clics que el componente deja al navegador, sin que lleguen a abrir nada. */
  const delNavegador = vi.fn();
  const alNavegar = (e: MouseEvent) => {
    if (e.defaultPrevented) return;
    delNavegador((e.target as Element).closest("a")?.hash);
    e.preventDefault();
  };
  window.addEventListener("click", alNavegar);
  afterEach(() => {
    delNavegador.mockClear();
  });

  it("cada una lleva a su dirección, y el extremo que no lleva a ninguna está apagado", async () => {
    render(<Pagination totalPages={3} getPageHref={getPageHref} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      null,
      "#pagina-1",
      "#pagina-2",
      "#pagina-3",
      "#pagina-2",
    ]);
    expect(enlace("Página 1")).toHaveAttribute("aria-current", "page");
    expect(await arbolDe(enlace("Anterior"))).toEqual([expect.stringContaining('link "Anterior" disabled')]);
    // Tab no pasa por él.
    await userEvent.tab();
    expect(enlace("Página 1")).toHaveFocus();
  });

  it("sin onPageChange, el clic es del navegador y la actual no cambia", async () => {
    const avisos = vi.spyOn(console, "warn");
    render(<Pagination page={1} totalPages={3} getPageHref={getPageHref} />);
    await userEvent.click(enlace("Página 2"));
    await userEvent.click(enlace("Siguiente"));
    expect(delNavegador.mock.calls).toEqual([["#pagina-2"], ["#pagina-2"]]);
    expect(enlace("Página 1")).toHaveAttribute("aria-current", "page");
    expect(avisos).not.toHaveBeenCalled();
  });

  it("con onPageChange, un clic normal o Enter lo llaman, y con Ctrl, Mayús, Alt o Meta es del navegador", async () => {
    const onPageChange = vi.fn();
    render(<Pagination totalPages={5} getPageHref={getPageHref} onPageChange={onPageChange} />);
    await userEvent.click(enlace("Página 3"));
    enlace("Siguiente").focus();
    await userEvent.keyboard("{Enter}");
    expect(onPageChange.mock.calls).toEqual([[3], [4]]);
    // La actual no pide nada, y tampoco recarga.
    await userEvent.click(enlace("Página 4"));
    expect(onPageChange).toHaveBeenCalledTimes(2);
    expect(delNavegador).not.toHaveBeenCalled();

    for (const modifiers of [["Control"], ["Shift"], ["Alt"], ["Meta"]] as const) {
      await userEvent.click(enlace("Página 2"), { modifiers: [...modifiers] });
    }
    expect(delNavegador.mock.calls).toEqual(Array(4).fill(["#pagina-2"]));
    expect(onPageChange).toHaveBeenCalledTimes(2);
  });

  it("al llegar a un extremo, el foco pasa a la página actual, aunque el cambio tarde", async () => {
    function Lista() {
      const [page, setPage] = useState(3);
      return (
        <Pagination
          page={page}
          totalPages={4}
          getPageHref={getPageHref}
          onPageChange={(p) => setTimeout(() => { setPage(p); }, 50)}
        />
      );
    }
    render(<Lista />);
    enlace("Siguiente").focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => { expect(enlace("Página 4")).toHaveAttribute("aria-current", "page"); });
    expect(enlace("Siguiente")).not.toHaveAttribute("href");
    expect(enlace("Página 4")).toHaveFocus();
  });

  describe("se ven como los botones", () => {
    afterEach(async () => {
      conReset(true);
      await emula();
    });

    it.each([
      [true, "none"],
      [false, "none"],
      [true, "active"],
    ] as const)("con reset: %s; forced-colors: %s", async (reset, forzados) => {
      conReset(reset);
      await emula({ "forced-colors": forzados });
      const props: PaginationProps = { totalPages: 10, variant: "success" };
      render(
        <>
          <style>{"* { transition: none !important }"}</style>
          <Pagination {...props} aria-label="Botones" />
          <Pagination {...props} aria-label="Enlaces" getPageHref={getPageHref} />
        </>,
      );
      const aspecto = (nombre: string) =>
        [...screen.getByRole("navigation", { name: nombre }).children].map((el) => {
          const { backgroundColor, borderColor, color, cursor, opacity, textDecorationLine } = getComputedStyle(el);
          const { width, height } = el.getBoundingClientRect();
          return { texto: el.textContent, backgroundColor, borderColor, color, cursor, opacity, textDecorationLine, width, height };
        });
      expect(aspecto("Enlaces")).toEqual(aspecto("Botones"));
    });
  });
});
