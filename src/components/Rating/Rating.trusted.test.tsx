/**
 * Rating en el navegador: el teclado, al lado de los radios nativos, que son la
 * referencia, y el puntero.
 */
import { afterEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, page, userEvent } from "vitest/browser";
import { Rating } from "./Rating";

const VALORES = [1, 2, 3, 4, 5];

/** Entra con Tab, pulsa las teclas y apunta la opción con el foco en cada paso. */
async function recorrer(grupo: HTMLElement[], ...teclas: string[]) {
  const pasos: number[] = [];
  for (const tecla of ["Tab", ...teclas]) {
    await userEvent.keyboard(`{${tecla}}`);
    pasos.push(grupo.findIndex((radio) => radio === document.activeElement) + 1);
  }
  return pasos;
}

it("las flechas llevan a la misma opción que en los radios del navegador", async () => {
  render(
    <>
      {VALORES.map((v) => (
        <input key={v} type="radio" name="nativos" aria-label={String(v)} defaultChecked={v === 4} />
      ))}
      <Rating defaultValue={4} />
    </>,
  );
  const radios = screen.getAllByRole("radio");
  const teclas = ["ArrowRight", "ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"];
  const nativos = await recorrer(radios.slice(0, 5), ...teclas);
  expect(nativos).toEqual([4, 5, 1, 5, 1, 5]);
  expect(radios[4]).toBeChecked();
  expect(await recorrer(radios.slice(5), ...teclas)).toEqual(nativos);
  expect(radios[9]).toBeChecked();
});

it("si el padre no acepta el valor, pide y mueve el foco igual que ellos", async () => {
  const pedidos: Record<"nativos" | "rating", number[]> = { nativos: [], rating: [] };
  render(
    <>
      {VALORES.map((v) => (
        <input
          key={v}
          type="radio"
          name="nativos"
          aria-label={String(v)}
          checked={v === 2}
          onChange={() => {
            pedidos.nativos.push(v);
          }}
        />
      ))}
      <Rating
        value={2}
        onValueChange={(v) => {
          pedidos.rating.push(v);
        }}
      />
    </>,
  );
  const radios = screen.getAllByRole("radio");
  const teclas = ["ArrowRight", "ArrowRight", "ArrowRight"];
  const nativos = await recorrer(radios.slice(0, 5), ...teclas);
  expect(nativos).toEqual([2, 3, 4, 5]);
  expect(await recorrer(radios.slice(5), ...teclas)).toEqual(nativos);
  expect(pedidos.rating).toEqual(pedidos.nativos);
  expect(radios[6]).toBeChecked();
});

/** Las estrellas que se ven llenas. */
const llenas = () => document.querySelectorAll(".ig-rating-star-filled").length;

it("con el puntero quieto encima se ve lo que elige el teclado, y al salir avisa a tu `onPointerLeave`", async () => {
  const onPointerLeave = vi.fn();
  render(
    <>
      <Rating onPointerLeave={onPointerLeave} />
      <button>Fuera</button>
    </>,
  );
  await userEvent.click(screen.getByRole("radio", { name: "2 estrellas" }));
  await userEvent.hover(screen.getByRole("radio", { name: "5 estrellas" }));
  expect(llenas()).toBe(5);
  await userEvent.keyboard("{ArrowRight}");
  expect(llenas()).toBe(3);
  expect(onPointerLeave).not.toHaveBeenCalled();
  await userEvent.hover(screen.getByRole("button"));
  expect(onPointerLeave).toHaveBeenCalledOnce();
  expect(llenas()).toBe(3);
});

it("al tocar con el dedo se ve la nota que hay, no la última que se tocó", async () => {
  const pedidas: number[] = [];
  render(<Rating value={2} onValueChange={(nota) => pedidas.push(nota)} />);
  const { x, y, width, height } = screen.getByRole("radio", { name: "5 estrellas" }).getBoundingClientRect();
  const marco = window.frameElement?.getBoundingClientRect() ?? { x: 0, y: 0 };
  const dedo = { x: marco.x + x + width / 2, y: marco.y + y + height / 2 };
  await cdp().send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [dedo] });
  await expect.poll(llenas).toBe(5);
  await cdp().send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => pedidas).toEqual([5]);
  // El aviso llega antes de que React vuelva a pintar las estrellas.
  await expect.poll(llenas).toBe(2);
});

afterEach(() => page.viewport(1280, 800));

it("en una pantalla de 320 px, diez estrellas pasan a otra línea", async () => {
  await page.viewport(320, 800);
  render(<Rating max={10} size="xl" />);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});
