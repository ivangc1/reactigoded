import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { NativeSelect } from "./NativeSelect";

afterEach(() => {
  document.documentElement.removeAttribute("style");
});

it.each([
  { size: "sm", alto: 32 },
  { size: "md", alto: 39 },
  { size: "lg", alto: 50 },
] as const)("talla $size: los campos miden lo mismo, y el texto del desplegable no pisa su flecha", ({ size, alto }) => {
  render(
    <>
      <style>{"* { transition: none !important }"}</style>
      <Input size={size} aria-label="Nombre" />
      <Input size={size} aria-label="Color" type="color" />
      <Input size={size} aria-label="Fecha" type="date" />
      <Input size={size} aria-label="Hora" type="time" />
      <Input size={size} aria-label="Foto" type="file" />
      <Textarea size={size} aria-label="Notas" rows={1} />
      <NativeSelect size={size} aria-label="País" />
    </>,
  );
  const desplegable = screen.getByRole("combobox");
  const campos = screen.getAllByLabelText(/./);
  const altos = () => new Set(campos.map((el) => el.getBoundingClientRect().height));
  expect(altos()).toEqual(new Set([alto]));
  const { fontSize, paddingInlineEnd } = getComputedStyle(desplegable);
  expect(new Set(campos.map((el) => getComputedStyle(el).fontSize))).toEqual(new Set([fontSize]));
  // La flecha mide 1,5 em y está a 8 px del borde.
  expect(parseFloat(paddingInlineEnd)).toBeGreaterThan(1.5 * parseFloat(fontSize) + 8);
  // Con otra letra, otro espaciado y otro borde, tampoco hay uno más bajo que los demás.
  for (const [variable, valor] of [["--ig-text-base", "2rem"], ["--ig-space-unit", "0.5rem"], ["--ig-border-width", "3px"]] as const) {
    const [antes = 0] = altos();
    document.documentElement.style.setProperty(variable, valor);
    expect(altos().size, variable).toBe(1);
    expect([...altos()][0], variable).toBeGreaterThan(antes);
  }
});

it("con `multiple` enseña filas enteras, y sin la flecha del desplegable", () => {
  render(
    <NativeSelect multiple aria-label="Países">
      {["Chile", "Cuba", "Italia", "Malta", "Perú"].map((pais) => (
        <option key={pais}>{pais}</option>
      ))}
    </NativeSelect>,
  );
  const lista = screen.getByRole("listbox");
  expect(lista.clientHeight).toBe(4 * screen.getByRole("option", { name: "Cuba" }).offsetHeight);
  expect(getComputedStyle(lista).backgroundImage).toBe("none");
});
