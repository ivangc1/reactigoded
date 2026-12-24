import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { arbolDe } from "@/test/accesibilidad";
import { conReset } from "@/test/reset";
import { Breadcrumb } from "./Breadcrumb";
import { BreadcrumbItem } from "./BreadcrumbItem";

afterEach(() => {
  conReset(true);
});

it.each([true, false])("se oye como una lista y se ve en una línea (reset.css: %s)", async (reset) => {
  conReset(reset);
  render(
    <Breadcrumb>
      <BreadcrumbItem href="#inicio">Inicio</BreadcrumbItem>
      <BreadcrumbItem href="#ventas">Ventas</BreadcrumbItem>
    </Breadcrumb>,
  );
  const nav = screen.getByRole("navigation");
  const roles = (await arbolDe(nav)).map((nodo) => nodo.split(" ")[0]);
  expect(roles).toEqual(["navigation", "list", "listitem", "link", "listitem", "link"]);

  const [inicio, barra, ventas] = ["Inicio", "/", "Ventas"].map((texto) =>
    screen.getByText(texto).getBoundingClientRect(),
  );
  expect(inicio?.left).toBe(nav.getBoundingClientRect().left);
  expect(barra?.left).toBeCloseTo((inicio?.right ?? 0) + 8);
  expect(ventas?.left).toBeCloseTo((barra?.right ?? 0) + 8);
  expect([barra?.top, ventas?.top]).toEqual([inicio?.top, inicio?.top]);
});

it("al pasar el puntero solo cambia el nivel que es un enlace", async () => {
  render(
    <>
      <style>{"* { transition: none !important }"}</style>
      <Breadcrumb>
        <BreadcrumbItem href="#ventas">Ventas</BreadcrumbItem>
        <BreadcrumbItem>Facturas</BreadcrumbItem>
      </Breadcrumb>
    </>,
  );
  const cambia = async (texto: string) => {
    const el = screen.getByText(texto);
    const antes = getComputedStyle(el).color;
    await userEvent.hover(el);
    return getComputedStyle(el).color !== antes;
  };
  expect([await cambia("Ventas"), await cambia("Facturas")]).toEqual([true, false]);
});
