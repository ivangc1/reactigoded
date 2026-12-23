/** La card en el navegador: qué se pulsa y cómo se suman sus aspectos. */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/Button";
import { Card, CardBody } from "./index";

it("un enlace puede ocupar toda la card, sin tapar sus botones ni lo de fuera", () => {
  render(
    <>
      <style>{'.curso::after { content: ""; position: absolute; inset: 0 }'}</style>
      <Card data-testid="card">
        <CardBody>
          <h3>
            <a className="curso" href="#curso">
              Curso de React
            </a>
          </h3>
          <Button className="ig-relative">Guardar</Button>
        </CardBody>
      </Card>
      <p>Fuera</p>
    </>,
  );
  /** Lo que se pulsa en un punto del elemento, desde su esquina de abajo a la derecha. */
  const pulsado = (el: Element, dentro: number) => {
    const { right, bottom } = el.getBoundingClientRect();
    return document.elementFromPoint(right - dentro, bottom - dentro);
  };
  const button = screen.getByRole("button", { name: "Guardar" });
  expect(pulsado(screen.getByTestId("card"), 8)).toBe(screen.getByRole("link"));
  expect(pulsado(button, 8)).toBe(button);
  expect(pulsado(screen.getByText("Fuera"), 4)).toBe(screen.getByText("Fuera"));
});
