/**
 * Slider en Chromium: el navegador ajusta el valor de un `<input type="range">`,
 * y Slider enseña el que ha quedado.
 */
import { hydrateRoot } from "react-dom/client";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { apilar, delSistema } from "@/test/colores";
import { fotografiar } from "@/test/foto";
import { Slider, type SliderProps } from "./index";

const Precio = (props: SliderProps) => (
  <Slider aria-label="Precio" showValue formatValue={(v) => `${String(v)} €`} {...props} />
);

/** Lo que vale, lo que se lee al lado y lo que oye un lector de pantalla. */
const dice = () => {
  const slider = screen.getByRole<HTMLInputElement>("slider");
  return [slider.value, slider.nextElementSibling?.textContent, slider.getAttribute("aria-valuetext")];
};
const todoDice = (valor: string) => [valor, `${valor} €`, `${valor} €`];

it.each<[string, SliderProps, string]>([
  ["por encima de `max`", { value: 150, onValueChange: () => {} }, "100"],
  ["por debajo de `min`", { defaultValue: -5 }, "0"],
  ["entre dos pasos", { defaultValue: 33, step: 10 }, "30"],
])("%s: enseña el valor que se envía", (_caso, props, valor) => {
  render(<Precio {...props} />);
  expect(dice()).toEqual(todoDice(valor));
});

it("si `max` baja, el valor baja con él", () => {
  const { rerender } = render(<Precio defaultValue={80} />);
  rerender(<Precio defaultValue={80} max={50} />);
  expect(dice()).toEqual(todoDice("50"));
});

it("si el padre no acepta el valor nuevo, sigue el de antes; si tarda, llega con él", async () => {
  const pide = vi.fn();
  const { rerender } = render(<Precio value={150} onValueChange={pide} />);
  await userEvent.tab();
  await userEvent.keyboard("{Home}");
  expect(pide).toHaveBeenCalledExactlyOnceWith(0);
  expect(dice()).toEqual(todoDice("100"));
  rerender(<Precio value={0} onValueChange={pide} />);
  expect(dice()).toEqual(todoDice("0"));
});

it("al volver atrás, enseña el valor que repone el navegador antes de que React arranque", async () => {
  const { container, unmount } = render(<Precio defaultValue={20} />);
  const servida = document.body.appendChild(document.createElement("div"));
  servida.innerHTML = container.innerHTML;
  unmount();
  screen.getByRole<HTMLInputElement>("slider").value = "80";
  const root = hydrateRoot(servida, <Precio defaultValue={20} />);
  await vi.waitFor(() => {
    expect(dice()).toEqual(todoDice("80"));
  });
  root.unmount();
  servida.remove();
});

it("la caja mide lo mismo con el número y sin él, y el tirador cabe", () => {
  const { container, rerender } = render(<Slider aria-label="Volumen" />);
  const caja = container.firstElementChild!;
  const { height } = caja.getBoundingClientRect();
  const tirador = Number.parseFloat(getComputedStyle(caja).getPropertyValue("--ig-slider-thumb-size"));
  expect(height).toBeGreaterThanOrEqual(tirador);
  rerender(<Slider aria-label="Volumen" showValue />);
  expect(caja.getBoundingClientRect().height).toBe(height);
});

it("se pulsa en 24 px de alto; la barra, fina, y el tirador van en el medio", async () => {
  render(<Slider aria-label="Volumen" defaultValue={0} />);
  const slider = screen.getByRole<HTMLInputElement>("slider");
  const { width, height } = slider.getBoundingClientRect();
  expect(height).toBe(24);

  const color = await fotografiar(slider);
  /** Las filas de esa columna que tienen el color de `variable`. */
  const filas = (x: number, variable: string) => {
    const buscado = apilar([delSistema(`var(${variable})`)]).join();
    return Array.from({ length: height }, (_, y) => y).filter((y) => color(x, y).join() === buscado);
  };
  expect(filas(Math.round(width * 0.75), "--ig-slider-track")).toEqual([9, 10, 11, 12, 13, 14]);
  // Centrado: 18 px, con 2 de borde del color de la página. En las filas del extremo, el
  // navegador suaviza la curva.
  expect(filas(9, "--ig-slider-thumb-bg")).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);

  await userEvent.click(slider, { position: { x: width / 2, y: 1 } });
  expect(slider.value).toBe("50");
});
