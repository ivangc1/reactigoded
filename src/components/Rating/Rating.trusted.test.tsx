/**
 * El teclado del Rating en el navegador: Tab, flechas y foco de confianza, al
 * lado de los radios nativos, que son la referencia.
 */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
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
