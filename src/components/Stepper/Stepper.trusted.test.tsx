import type { CSSProperties } from "react";
import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Step, Stepper } from "./index";

const caja = (el: Element) => el.getBoundingClientRect();
/** El lado de la línea de un paso, en la página. */
const linea = (paso: Element) => {
  const { left, right, top, height, width, position } = getComputedStyle(paso, "::before");
  const li = caja(paso);
  if (position !== "absolute") return { ancho: parseFloat(width) };
  return {
    desde: li.left + parseFloat(left),
    hasta: li.right - parseFloat(right),
    centro: li.top + parseFloat(top) + parseFloat(height) / 2,
  };
};

const ETIQUETAS = ["Datos", "Dirección", "Envío", "Pago", "Confirmación"];

it.each(["2rem", "3rem"])("con etiquetas, la línea va de círculo a círculo (círculos de %s)", (ancho) => {
  render(
    <Stepper active={1} style={{ "--ig-stepper-dot-size": ancho } as CSSProperties}>
      {ETIQUETAS.map((texto) => (
        <Step key={texto}>{texto}</Step>
      ))}
    </Stepper>,
  );
  const pasos = screen.getAllByRole("listitem");
  const circulos = screen.getAllByRole("img").map(caja);
  circulos.slice(0, -1).forEach((circulo, i) => {
    const { desde, hasta, centro } = linea(pasos[i]!);
    expect(desde).toBeCloseTo(circulo.right, 0);
    expect(hasta).toBeCloseTo(circulos[i + 1]!.left, 0);
    expect(centro).toBeCloseTo(circulo.top + circulo.height / 2, 0);
  });
});

it("sin etiquetas, los círculos van de lado a lado", () => {
  render(
    <Stepper active={1}>
      <Step />
      <Step />
      <Step />
    </Stepper>,
  );
  const lista = caja(screen.getByRole("list"));
  const circulos = screen.getAllByRole("img").map(caja);
  expect(circulos[0]!.left).toBe(lista.left);
  expect(circulos[2]!.right).toBe(lista.right);
  expect(circulos[1]!.left - circulos[0]!.right).toBeCloseTo(linea(screen.getAllByRole("listitem")[0]!).ancho!, 0);
});

it.each([
  ["cinco pasos con etiqueta", ETIQUETAS],
  ["siete sin ella", Array<undefined>(7).fill(undefined)],
])("cabe en 320 px: %s", (_caso, etiquetas) => {
  render(
    <div style={{ width: 288 }}>
      <Stepper defaultActive={0}>
        {etiquetas.map((texto, i) => (
          <Step key={i}>{texto}</Step>
        ))}
      </Stepper>
    </div>,
  );
  const lista = screen.getByRole("list");
  expect(lista.scrollWidth).toBe(lista.clientWidth);
  const botones = screen.getAllByRole("button").map(caja);
  botones.slice(0, -1).forEach((boton, i) => {
    expect(boton.right).toBeLessThanOrEqual(botones[i + 1]!.left);
  });
});

it("en un formulario bloqueado, los pasos no responden", async () => {
  const cambia = vi.fn();
  render(
    <fieldset disabled>
      <Stepper onActiveChange={cambia}>
        <Step>Datos</Step>
        <Step>Pago</Step>
      </Stepper>
    </fieldset>,
  );
  const pago = screen.getByRole("button", { name: "Paso 2 Pago" });
  expect(getComputedStyle(pago).cursor).toBe("not-allowed");
  await userEvent.click(pago, { force: true });
  await userEvent.tab();
  expect(document.body).toHaveFocus();
  expect(cambia).not.toHaveBeenCalled();
});
