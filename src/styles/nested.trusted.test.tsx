/**
 * Un componente dentro de otro igual se ve como si estuviera solo: no hereda la
 * orientación, el aspecto ni el color del de fuera.
 */
import { afterEach, describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { cdp } from "vitest/browser";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger, type TabsProps } from "@/components/Tabs";
import { Timeline, TimelineItem } from "@/components/Timeline";

/** Lo que depende del sitio que haya. */
const MEDIDAS = /^(width|height|inline-size|block-size|perspective-origin|transform-origin)$/;

/** Lo que cambia entre dos partes iguales, con su clase. */
function diferencias(unas: Element, otras: Element) {
  const partes = [unas, otras].map((raiz) => [raiz, ...raiz.querySelectorAll("*")]) as [Element[], Element[]];
  expect(partes[0].length).toBe(partes[1].length);
  return partes[0].flatMap((parte, i) => {
    const otra = getComputedStyle(partes[1][i]!);
    const una = getComputedStyle(parte);
    return [...una]
      .filter((nombre) => !MEDIDAS.test(nombre) && una.getPropertyValue(nombre) !== otra.getPropertyValue(nombre))
      .map((nombre) => `${parte.className || parte.tagName} ${nombre}: ${una.getPropertyValue(nombre)} ≠ ${otra.getPropertyValue(nombre)}`);
  });
}

const sinTransiciones = <style>{"*, ::before { transition: none !important; animation: none !important }"}</style>;

const pestañas = (props: TabsProps, dentro: ReactNode = "Panel", id = "fuera") => (
  <Tabs {...props} data-testid={id}>
    <TabsList>
      <TabsTrigger value="a">Una</TabsTrigger>
      <TabsTrigger value="b">Otra</TabsTrigger>
      <TabsTrigger value="c" disabled>
        Deshabilitada
      </TabsTrigger>
    </TabsList>
    <TabsContent value="a">{dentro}</TabsContent>
    <TabsContent value="c">{dentro}</TabsContent>
  </Tabs>
);

const dePestañas: [string, TabsProps][] = [
  ["sin nada", {}],
  ["en vertical", { orientation: "vertical" }],
  ["en píldoras", { appearance: "pills" }],
  ["en vertical, píldoras y rojo", { orientation: "vertical", appearance: "pills", variant: "danger" }],
  ["en verde", { variant: "success" }],
];

afterEach(() => cdp().send("Emulation.setEmulatedMedia", { media: "", features: [] }));

describe.each([
  ["", []],
  [" con colores forzados", [{ name: "forced-colors", value: "active" }]],
  [" con más contraste", [{ name: "prefers-contrast", value: "more" }]],
])("Tabs dentro de Tabs%s", (_, features) => {
  it.each(dePestañas)("%s, dentro de otras de cualquier clase", async (_, dentro) => {
    await cdp().send("Emulation.setEmulatedMedia", { media: "", features });
    render(
      <>
        {sinTransiciones}
        {["a", "c"].map((elegida) => (
          <div key={elegida}>
            {pestañas({ ...dentro, value: elegida }, "Panel", `sola-${elegida}`)}
            {dePestañas.map(([nombre, fuera]) => (
              <div key={nombre}>
                {pestañas({ ...fuera, defaultValue: "a" }, pestañas({ ...dentro, value: elegida }, "Panel", `${elegida} en ${nombre}`))}
              </div>
            ))}
          </div>
        ))}
      </>,
    );
    for (const elegida of ["a", "c"]) {
      for (const [nombre] of dePestañas) {
        expect(diferencias(screen.getByTestId(`sola-${elegida}`), screen.getByTestId(`${elegida} en ${nombre}`))).toEqual([]);
      }
    }
  });
});

const tabla = (dentro: ReactNode, id: string, props = {}) => (
  <Table {...props} data-testid={id}>
    <TableHead>
      <TableRow>
        <TableHeaderCell>Pedido</TableHeaderCell>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow aria-selected={id === "fuera"}>
        <TableCell>{dentro}</TableCell>
      </TableRow>
      <TableRow>
        <TableHeaderCell scope="row">Otro</TableHeaderCell>
      </TableRow>
    </TableBody>
  </Table>
);

it.each([
  ["", []],
  [" con colores forzados", [{ name: "forced-colors", value: "active" }]],
])("una tabla dentro de una celda no hereda rayas, bordes ni tamaño%s", async (_, features) => {
  await cdp().send("Emulation.setEmulatedMedia", { media: "", features });
  render(
    <>
      {sinTransiciones}
      {tabla("Celda", "sola")}
      {tabla(tabla("Celda", "dentro"), "fuera", { striped: true, hover: true, bordered: true, size: "sm" })}
    </>,
  );
  expect(diferencias(screen.getByTestId("sola"), screen.getByTestId("dentro"))).toEqual([]);
});

it("los puntos de una cronología no cambian de sitio por los de otra que lleve dentro", () => {
  const cronologia = (id: string, dentro?: ReactNode) => (
    <Timeline data-testid={id}>
      <TimelineItem title="Uno">{dentro}</TimelineItem>
    </Timeline>
  );
  render(
    <>
      {cronologia("sola", <p />)}
      {cronologia("fuera", <Timeline><TimelineItem title="Dos" dotContent="2" /></Timeline>)}
    </>,
  );
  const sitio = (id: string) => {
    const lista = screen.getByTestId(id);
    return [
      getComputedStyle(lista.querySelector(".ig-timeline-dot")!).margin,
      getComputedStyle(lista, "::before").left,
    ];
  };
  expect(sitio("fuera")).toEqual(sitio("sola"));
});
