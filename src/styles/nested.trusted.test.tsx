/**
 * Un componente dentro de otro se ve como si estuviera solo: no hereda la orientación, el
 * aspecto, el color ni la letra del de fuera.
 */
import { afterEach, describe, expect, it } from "vitest";
import type { ReactElement, ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { cdp } from "vitest/browser";
import { Alert } from "@/components/Alert";
import { Avatar, AvatarGroup } from "@/components/Avatar";
import { Breadcrumb, BreadcrumbItem } from "@/components/Breadcrumb";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/Dialog";
import { Navbar } from "@/components/Navbar";
import { Sidebar, SidebarFooter } from "@/components/Sidebar";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger, type TabsProps } from "@/components/Tabs";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { aspecto, diferencias, ver } from "@/test/aspecto";

/** Lo que cambia de uno a otro, menos lo que depende del sitio que haya. */
const cambia = (uno: Element, otro: Element) =>
  diferencias(aspecto([uno]), aspecto([otro])).filter((linea) => !/ (?:(?:width|height|(?:inline|block)-size)|(?:perspective|transform)-origin): /.test(linea));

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
        expect(cambia(screen.getByTestId(`sola-${elegida}`), screen.getByTestId(`${elegida} en ${nombre}`))).toEqual([]);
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
  expect(cambia(screen.getByTestId("sola"), screen.getByTestId("dentro"))).toEqual([]);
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

const seAbre: [string, string, ReactElement][] = [
  [
    "un Dialog",
    ".ig-dialog",
    <Dialog key="d" defaultOpen>
      <DialogContent>
        <DialogHeader>
          <h2>Borrar la factura</h2>
        </DialogHeader>
        <DialogBody>
          <p>No se puede deshacer. Quien tenga el enlace ya no la verá.</p>
          <h3>La ven</h3>
          <ul>
            <li>
              <Avatar initials="AR" status="online" /> Ana Ruiz
            </li>
          </ul>
          <AvatarGroup>
            <Avatar initials="LG" />
          </AvatarGroup>
          <Table>
            <TableBody>
              <TableRow>
                <TableCell>
                  <Button size="sm">Ver el pedido</Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </DialogBody>
        <DialogFooter>
          <Button>Cancelar</Button>
          <Button variant="danger">Borrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>,
  ],
  [
    "un menú",
    ".ig-menu-content",
    <div key="m" className="ig-menu-content" style={{ position: "fixed", top: 0, left: 0 }}>
      <p>Ordenar</p>
      <button type="button" className="ig-menu-item">
        Por fecha
      </button>
    </div>,
  ],
  [
    "una ayuda",
    ".ig-tooltip",
    <div key="t" className="ig-tooltip" style={{ position: "fixed", top: 0, left: 0 }}>
      Se guarda solo
    </div>,
  ],
  [
    "un aviso",
    ".ig-toast-container",
    <div key="a" className="ig-toast-container ig-toast-container-top-right">
      <div className="ig-toast">Guardado</div>
    </div>,
  ],
];

/** Lo que cambia de `pieza` sola en la página a dentro de lo que devuelve `desde`. */
const cambiaDesde = (selector: string, pieza: ReactElement, desde: (dentro: ReactNode) => ReactNode) => {
  const visto = (contenido: ReactNode) => {
    const { unmount } = render(
      <>
        {sinTransiciones}
        {contenido}
      </>,
    );
    const lineas = aspecto([...document.querySelectorAll(selector)].slice(-1));
    unmount();
    return lineas;
  };
  // Los bordes de una tabla y la viñeta de una lista se heredan, pero no se ven más que en otra. El `z-index` del
  // estado de un avatar no sale del diálogo.
  return diferencias(visto(pieza), visto(desde(pieza))).filter(
    (linea) => !/ (?:border-collapse|-webkit-border-(?:horizontal|vertical)-spacing|list-style-type): |^\S+-status-\w+ z-index: /.test(linea),
  );
};

describe.each<[string, (dentro: ReactNode) => ReactNode]>([
  [
    "una celda",
    (dentro) => (
      <Table>
        <TableBody>
          <TableRow className="ig-cursor-pointer">
            <TableCell align="end" className="ig-whitespace-nowrap">
              {dentro}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    ),
  ],
  [
    "la cabecera de una tabla",
    (dentro) => (
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>{dentro}</TableHeaderCell>
          </TableRow>
        </TableHead>
      </Table>
    ),
  ],
  ["un Alert", (dentro) => <Alert variant="danger">{dentro}</Alert>],
  [
    "la cabecera de una Card",
    (dentro) => (
      <Card>
        <CardHeader>{dentro}</CardHeader>
      </Card>
    ),
  ],
  [
    "una Sidebar plegada",
    (dentro) => (
      <Sidebar collapsed>
        <SidebarFooter>{dentro}</SidebarFooter>
      </Sidebar>
    ),
  ],
  ["un AvatarGroup", (dentro) => <AvatarGroup>{dentro}</AvatarGroup>],
  [
    "un Breadcrumb",
    (dentro) => (
      <Breadcrumb>
        <BreadcrumbItem>{dentro}</BreadcrumbItem>
      </Breadcrumb>
    ),
  ],
  ["un rótulo", (dentro) => <div className="ig-uppercase ig-italic ig-tracking-wide ig-break-all ig-text-xl">{dentro}</div>],
])("lo que se abre desde %s se ve como en cualquier otro sitio", (_, desde) => {
  it.each(seAbre)("%s", (_nombre, selector, pieza) => {
    expect(cambiaDesde(selector, pieza, desde)).toEqual([]);
  });
});

it("un Dialog que se abre desde la cabecera de otro se ve como en cualquier otro sitio", () => {
  const cambios = cambiaDesde(".ig-dialog", seAbre[0]![2], (dentro) => (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogHeader>{dentro}</DialogHeader>
      </DialogContent>
    </Dialog>
  ));
  expect(cambios).toEqual([]);
});

it.each<[string, ReactElement]>([
  ["Alert", <Alert key="l">Guardado</Alert>],
  [
    "Card",
    <Card key="c">
      <CardBody>Diez proyectos</CardBody>
    </Card>,
  ],
  [
    "Card, que es un enlace",
    <Card key="e" asChild>
      <a href="#plan">
        <CardBody>Diez proyectos</CardBody>
      </a>
    </Card>,
  ],
  ["Navbar", <Navbar key="n">Hola, Ana</Navbar>],
  ["Sidebar", <Sidebar key="s">Proyectos</Sidebar>],
  [
    "un toast",
    <div key="o" className="ig-toast">
      Guardado
    </div>,
  ],
])("%s tiene su fondo y su color de texto: se lee en una franja con la letra de otro color", (_, pieza) => {
  expect(diferencias(ver(pieza), ver(pieza, { style: { color: "white" } }))).toEqual([]);
});
