/** En una fila, en una columna o en una rejilla, cada pieza conserva su tamaño y lo que lleva dentro. */
import type { CSSProperties, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Badge } from "@/components/Badge";
import { Button, IconButton } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { InputAddon } from "@/components/Input";
import { Pagination } from "@/components/Pagination";
import { trozos } from "@/test/trozos";

/** Lo que mide la pieza dentro de una caja de 400 px de ancho con ese estilo. */
function medida(pieza: ReactNode, caja: CSSProperties = {}) {
  const { unmount } = render(<div style={{ width: 400, ...caja }}>{pieza}</div>);
  const marcada = screen.getByTestId("pieza");
  // En un `Chip` que se elige, la marca va en el botón de dentro.
  const { width, height } = (marcada.closest(".ig-chip") ?? marcada).getBoundingClientRect();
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

describe("no se estira en una fila, en una columna ni en una rejilla", () => {
  it.each([
    ["Badge", <Badge key="b" data-testid="pieza">Nuevo</Badge>],
    ["Badge, un punto", <Badge key="p" dot data-testid="pieza">Conectada</Badge>],
    ["Chip", <Chip key="c" data-testid="pieza">Madrid</Chip>],
    ["Chip, que se elige", <Chip key="s" selectable data-testid="pieza">Madrid</Chip>],
    ["la ×", <button key="x" type="button" className="ig-close" aria-label="Cerrar" data-testid="pieza">×</button>],
  ])("%s", (_, pieza) => {
    const suelta = medida(pieza);
    expect(medida(pieza, { display: "flex", height: 200 })).toEqual(suelta);
    expect(medida(pieza, { display: "flex", flexDirection: "column", height: 200 })).toEqual(suelta);
    expect(medida(pieza, { display: "grid", height: 200 })).toEqual(suelta);
  });
});

it("un `Button` ocupa el ancho de su columna o de su celda, y en una fila solo el suyo", () => {
  const boton = <Button data-testid="pieza">Entrar</Button>;
  const { width } = medida(boton);
  expect(width).toBeLessThan(200);
  expect(medida(boton, { display: "flex" }).width).toBe(width);
  expect(medida(boton, { display: "flex", flexDirection: "column" }).width).toBe(400);
  expect(medida(boton, { display: "grid" }).width).toBe(400);
});

describe("encima de un botón más estrecho que su texto", () => {
  const encima: CSSProperties = { position: "absolute", bottom: "60%", left: "60%" };

  it.each([
    ["Badge", <Badge key="b" size="lg" style={encima}>1.234</Badge>],
    ["Chip", <Chip key="c" style={encima}>1.234</Chip>],
  ])("un %s sale en una línea", (_, pieza) => {
    render(
      <span style={{ position: "relative", display: "inline-flex" }}>
        <IconButton size="xs" aria-label="Avisos">A</IconButton>
        {pieza}
      </span>,
    );
    expect(trozos(screen.getByText("1.234").firstChild as Text)).toEqual({ lineas: 1, palabras: [1] });
  });

  it.each([
    ["una clase", { className: "ayuda" }],
    ["un `style`", { style: { position: "absolute", whiteSpace: "nowrap" } as const }],
  ])("una ayuda tuya dentro de él, con %s, mide lo que su texto", (_, ayudaProps) => {
    render(
      <Button style={{ position: "relative" }}>
        <style>{".ayuda { position: absolute; white-space: nowrap }"}</style>
        Guardar
        <span {...ayudaProps}>Guarda los cambios del pedido</span>
      </Button>,
    );
    const ayuda = screen.getByText("Guarda los cambios del pedido");
    expect(ayuda.offsetWidth).toBeGreaterThan(screen.getByRole("button").offsetWidth);
    expect(ayuda.scrollWidth).toBeLessThanOrEqual(ayuda.offsetWidth);
  });
});

it("un fondo tuyo dentro de un `Button` lo cubre entero", () => {
  render(
    <Button style={{ position: "relative" }}>
      <span data-testid="fondo" style={{ position: "absolute", inset: 0 }} />
      Guardar
    </Button>,
  );
  expect(screen.getByTestId("fondo").offsetWidth).toBe(screen.getByRole("button").clientWidth);
});

// En un flex, el espacio entre un texto y lo que lleva al lado no cuenta: sin `gap`, sería «Stock3».
describe("un icono o una negrita no se pegan al texto", () => {
  const frase = <>Stock <b>3</b></>;
  it.each([
    ["Badge", <Badge key="b">{frase}</Badge>],
    ["Button", <Button key="t">{frase}</Button>],
    ["Chip", <Chip key="c">{frase}</Chip>],
    ["InputAddon", <InputAddon key="i">{frase}</InputAddon>],
    ["Pagination", <Pagination key="p" totalPages={2} nextIcon={frase} />],
  ])("%s", (_, pieza) => {
    const { container } = render(pieza);
    const negrita = screen.getByText("3", { selector: "b" });
    const antes = document.createRange();
    antes.setStart(container, 0);
    antes.setEndBefore(negrita);
    expect(negrita.getBoundingClientRect().left - antes.getBoundingClientRect().right).toBeGreaterThanOrEqual(4);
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
