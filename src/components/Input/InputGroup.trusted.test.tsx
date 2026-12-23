import type { ReactNode } from "react";
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/Button";
import { Tooltip } from "@/components/floating/Tooltip";
import { NativeSelect } from "@/components/NativeSelect";
import { Input, InputAddon, InputGroup } from ".";

const desplegable = (texto: string) => (
  <NativeSelect aria-label="Prefijo">
    <option>{texto}</option>
  </NativeSelect>
);

it.each([
  { size: "sm", alto: 32 },
  { size: "md", alto: 39 },
  { size: "lg", alto: 50 },
] as const)("talla $size: mide lo que su campo", ({ size, alto }) => {
  render(
    <InputGroup data-testid="grupo">
      <InputAddon>€</InputAddon>
      <Input size={size} aria-label="Precio" />
      <Button size={size}>Cambiar</Button>
    </InputGroup>,
  );
  expect(screen.getByTestId("grupo").offsetHeight).toBe(alto);
});

it("al lado de un Input, el desplegable mide lo que su texto, y como mucho la mitad", () => {
  const ancho = (grupo: ReactNode) => {
    const { unmount } = render(<div style={{ display: "grid", width: 240 }}>{grupo}</div>);
    const { offsetWidth } = screen.getByRole("combobox");
    unmount();
    return offsetWidth;
  };
  const campo = <Input aria-label="Teléfono" />;
  expect(ancho(<InputGroup>{desplegable("+34")}{campo}</InputGroup>)).toBeLessThan(100);
  expect(ancho(<InputGroup>{desplegable("República Centroafricana (+236)")}{campo}</InputGroup>)).toBe(120);
  expect(ancho(<InputGroup>{desplegable("+34")}</InputGroup>)).toBe(240);
});

it("entre dos piezas queda una línea, y la que tiene el foco va por encima", () => {
  render(
    <InputGroup>
      {desplegable("+34")}
      <Input aria-label="Teléfono" />
      <Button appearance="outline">Llamar</Button>
    </InputGroup>,
  );
  const [prefijo, campo, boton] = [screen.getByRole("combobox"), screen.getByRole("textbox"), screen.getByRole("button")];
  const caja = campo.getBoundingClientRect();
  expect(prefijo.getBoundingClientRect().right).toBe(caja.left + 1);
  expect(boton.getBoundingClientRect().left).toBe(caja.right - 1);
  const enLaLinea = (x: number) => document.elementFromPoint(x, caja.top + caja.height / 2);
  campo.focus();
  expect(enLaLinea(caja.left + 0.5)).toBe(campo);
  expect(enLaLinea(caja.right - 0.5)).toBe(campo);
  prefijo.focus();
  expect(enLaLinea(caja.left + 0.5)).toBe(prefijo);
});

it("redondea las esquinas de fuera, también con un Tooltip", () => {
  const piezas = [desplegable("+34"), <Input key="tel" aria-label="Teléfono" />, <Button key="ir">Llamar</Button>];
  render(
    <>
      <InputGroup>{...piezas}</InputGroup>
      <InputGroup>
        {piezas.map((pieza) => (
          <Tooltip key={pieza.key} content="Ayuda">
            {pieza}
          </Tooltip>
        ))}
      </InputGroup>
    </>,
  );
  const esquinas = [...document.querySelectorAll(".ig-native-select, .ig-input, .ig-btn")].map(
    (el) => getComputedStyle(el).borderRadius,
  );
  const fila = ["6px 0px 0px 6px", "0px", "0px 6px 6px 0px"];
  expect(esquinas).toEqual([...fila, ...fila]);
});
