import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Breadcrumb } from "./Breadcrumb";
import { BreadcrumbItem } from "./BreadcrumbItem";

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
