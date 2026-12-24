/** Lo que mide el aro de `Spinner` en el navegador. */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Spinner } from "./index";

it.each([
  ["xs", 12],
  ["sm", 16],
  ["md", 24],
  ["lg", 32],
  ["xl", 48],
] as const)("`size=\"%s\"`: al lado de un texto largo sigue siendo un círculo de %i px", (size, lado) => {
  render(
    <div className="ig-flex" style={{ width: 200 }}>
      <Spinner size={size} />
      <p>{"Preparando la copia de todos los ficheros del proyecto. ".repeat(4)}</p>
    </div>,
  );
  const aro = screen.getByRole("status");
  expect([aro.offsetWidth, aro.offsetHeight]).toEqual([lado, lado]);
});
