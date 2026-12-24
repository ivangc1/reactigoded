/** En una fila, en una columna o en una rejilla, cada pieza conserva su tamaño y lo que lleva dentro. */
import type { CSSProperties, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Card, CardBody, CardHeader } from "@/components/Card";

/** Lo que mide la pieza dentro de una caja de 400 px de ancho con ese estilo. */
function medida(pieza: ReactNode, caja: CSSProperties = {}) {
  const { unmount } = render(<div style={{ width: 400, ...caja }}>{pieza}</div>);
  const { width, height } = screen.getByTestId("pieza").getBoundingClientRect();
  unmount();
  return { width, height };
}

describe("en una columna con scroll, lo que no cabe se desplaza: no se aplasta", () => {
  it.each([
    [
      "Card",
      <Card key="c" data-testid="pieza">
        <CardHeader>Tu plan</CardHeader>
        <CardBody>Diez proyectos y soporte por correo.</CardBody>
      </Card>,
    ],
    [
      "Card, que es un enlace",
      <Card key="e" asChild>
        <a href="#plan" data-testid="pieza">
          <CardBody>Tu plan</CardBody>
        </a>
      </Card>,
    ],
    [
      "Accordion",
      <Accordion key="a" defaultValue="a" data-testid="pieza">
        <AccordionItem value="a">
          <AccordionTrigger>¿Cuánto cuesta?</AccordionTrigger>
          <AccordionContent>Nada.</AccordionContent>
        </AccordionItem>
      </Accordion>,
    ],
  ])("%s", (_, pieza) => {
    const suelta = medida(pieza);
    expect(suelta.height).toBeGreaterThan(30);
    expect(medida(pieza, { display: "flex", flexDirection: "column", height: 30, overflowY: "auto" })).toEqual(suelta);
  });
});

it("los márgenes de lo que lleva una `Card` sin borde se quedan dentro de ella", () => {
  const { height } = medida(
    <Card elevated data-testid="pieza">
      <div style={{ height: 50, margin: 20 }} />
    </Card>,
  );
  expect(height).toBe(90);
});

it("un `position: sticky` dentro de una `Card` se pega a lo que se desplaza, no a la tarjeta", () => {
  render(
    <div data-testid="pagina" style={{ height: 200, overflowY: "auto" }}>
      <Card>
        <div data-testid="cabecera" style={{ position: "sticky", top: 0 }}>Ventas</div>
        <div style={{ height: 900 }} />
      </Card>
    </div>,
  );
  const pagina = screen.getByTestId("pagina");
  pagina.scrollTop = 300;
  expect(pagina.scrollTop).toBe(300);
  expect(screen.getByTestId("cabecera").getBoundingClientRect().top).toBe(pagina.getBoundingClientRect().top);
});
