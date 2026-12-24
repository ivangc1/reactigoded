/**
 * Un correo, una URL o un nombre de fichero más largos que su línea se parten: no se salen de su
 * componente ni ensanchan la rejilla donde va. Una palabra que cabe sigue entera, también en una
 * fila estrecha.
 */
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Alert } from "@/components/Alert";
import { Badge } from "@/components/Badge";
import { Breadcrumb, BreadcrumbItem } from "@/components/Breadcrumb";
import { Button } from "@/components/Button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogHeader } from "@/components/Dialog";
import { Divider } from "@/components/Divider";
import { ErrorText, HelperText, Input, Label } from "@/components/Input";
import { Radio } from "@/components/Radio";
import { Sidebar, SidebarFooter, SidebarHeader, SidebarLabel, SidebarNav } from "@/components/Sidebar";
import { Switch } from "@/components/Switch";
import { Table, TableBody, TableCell, TableRow } from "@/components/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/Tabs";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { Toast } from "@/components/Toast";

/** Sin guiones, que es por donde el navegador ya parte una palabra. */
const CORREO = "maria.fernandez.gutierrez@departamento.matematicas.universidadpolitecnica.example.com";

const acordeon = (contenido: ReactNode) => (
  <Accordion defaultValue="a">
    <AccordionItem value="a">
      <AccordionTrigger>{CORREO}</AccordionTrigger>
      <AccordionContent>{contenido}</AccordionContent>
    </AccordionItem>
  </Accordion>
);
const pestanas = (contenido: ReactNode, orientation: "horizontal" | "vertical" = "horizontal") => (
  <Tabs defaultValue="a" orientation={orientation}>
    <TabsList aria-label="Datos">
      <TabsTrigger value="a">{orientation === "vertical" ? "Ventas" : CORREO}</TabsTrigger>
      <TabsTrigger value="b">Otra</TabsTrigger>
    </TabsList>
    <TabsContent value="a">{contenido}</TabsContent>
    <TabsContent value="b">Nada</TabsContent>
  </Tabs>
);
const BLOQUES: [string, ReactNode][] = [
  ["Accordion", acordeon(CORREO)],
  ["Alert", <Alert key="a" title={CORREO} dismissible>{CORREO}</Alert>],
  [
    "Breadcrumb",
    <Breadcrumb key="b">
      <BreadcrumbItem href="/">{CORREO}</BreadcrumbItem>
      <BreadcrumbItem active>{CORREO}</BreadcrumbItem>
    </Breadcrumb>,
  ],
  [
    "Card",
    <Card key="c">
      <CardHeader>{CORREO}</CardHeader>
      <CardBody>{CORREO}</CardBody>
      <CardFooter>{CORREO}</CardFooter>
    </Card>,
  ],
  ["Tabs", pestanas(CORREO)],
  [
    "Timeline",
    <Timeline key="t">
      <TimelineItem date={CORREO} title={CORREO} description={CORREO} />
    </Timeline>,
  ],
];
const TEXTOS: [string, ReactNode][] = [
  ["Badge", <Badge key="b">{CORREO}</Badge>],
  ["Button", <Button key="b">{CORREO}</Button>],
  ["Checkbox", <Checkbox key="c">{CORREO}</Checkbox>],
  ["Chip", <Chip key="c">{CORREO}</Chip>],
  ["Divider", <Divider key="d">{CORREO}</Divider>],
  ["ErrorText", <ErrorText key="e">{CORREO}</ErrorText>],
  ["HelperText", <HelperText key="h">{CORREO}</HelperText>],
  ["Label", <Label key="l">{CORREO}</Label>],
  ["Radio", <Radio key="r" name="r">{CORREO}</Radio>],
  [
    "Sidebar",
    <Sidebar key="s" style={{ height: "auto" }}>
      <SidebarHeader>{CORREO}</SidebarHeader>
      <SidebarNav aria-label="Principal">
        <SidebarLabel>{CORREO}</SidebarLabel>
      </SidebarNav>
      <SidebarFooter>{CORREO}</SidebarFooter>
    </Sidebar>,
  ],
  ["Switch", <Switch key="s">{CORREO}</Switch>],
  ["Toast", <Toast key="t" title={CORREO} dismissible>{CORREO}</Toast>],
];

/** Lo que no cabe a lo ancho: se sale, se corta o saca una barra de desplazamiento. */
function noCabe(raiz: Element): string[] {
  return [raiz, ...raiz.querySelectorAll("*")]
    // La × se pulsa en más sitio del que ocupa.
    .filter((el) => !el.closest(".ig-close, .ig-sr-only") && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
    .map((el) => `${el.tagName.toLowerCase()}.${el.className}: ${String(el.scrollWidth)} px en ${String(el.clientWidth)}`);
}

describe("un correo más largo que su línea", () => {
  it.each([...BLOQUES, ...TEXTOS])("no se sale de %s", (_, pieza) => {
    render(<div data-testid="caja" style={{ width: 288 }}>{pieza}</div>);
    expect(noCabe(screen.getByTestId("caja"))).toEqual([]);
  });

  it.each([
    ["un texto suelto", CORREO],
    ["un <h2> y su ×", [<h2 key="h">{CORREO}</h2>, <DialogClose key="c" />]],
  ])("ni de Dialog, con %s de título", (_, cabecera) => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>{cabecera}</DialogHeader>
          <DialogBody>{CORREO}</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(noCabe(screen.getByRole("dialog"))).toEqual([]);
  });

  it.each(BLOQUES)("no ensancha la rejilla de %s", (_, pieza) => {
    render(<div data-testid="rejilla" className="ig-grid ig-gap-4" style={{ width: 288 }}>{pieza}</div>);
    expect(noCabe(screen.getByTestId("rejilla"))).toEqual([]);
  });
});

describe("una tabla ancha se desplaza dentro de su caja", () => {
  const tabla = (
    <Table scrollable aria-label="Ventas">
      <TableBody>
        <TableRow>
          <TableCell style={{ minWidth: 900 }}>Enero</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
  it.each([
    ["Tabs", pestanas(tabla)],
    ["Tabs, en vertical", pestanas(tabla, "vertical")],
  ])("en %s, dentro de una rejilla", (_, pieza) => {
    render(<div data-testid="rejilla" className="ig-grid" style={{ width: 400 }}>{pieza}</div>);
    const rejilla = screen.getByTestId("rejilla");
    expect(rejilla.scrollWidth).toBe(400);
    expect(screen.getByRole("region", { name: "Ventas" }).scrollWidth).toBe(900);
  });
});

it.each([
  ["Checkbox", <Checkbox key="c">Recordarme</Checkbox>],
  ["Radio", <Radio key="r" name="r">Recordarme</Radio>],
  ["Switch", <Switch key="s">Recordarme</Switch>],
  ["Label", <Label key="l">Recordarme</Label>],
])("en una fila estrecha, al lado de un campo, la palabra de %s sigue entera", (_, pieza) => {
  render(
    <div className="ig-flex ig-gap-2" style={{ width: 240 }}>
      {pieza}
      <Input aria-label="Correo" />
    </div>,
  );
  const texto = document.createRange();
  texto.selectNodeContents(screen.getByText("Recordarme"));
  expect(texto.getClientRects()).toHaveLength(1);
});
