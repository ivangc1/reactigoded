/**
 * Un correo, una URL o un nombre de fichero más largos que su línea se parten: no se salen de su
 * componente ni ensanchan la rejilla donde va. Una palabra que cabe sigue entera, también en una
 * fila estrecha, y un icono conserva su ancho.
 */
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, onTestFinished } from "vitest";
import { render, screen } from "@testing-library/react";
import { page } from "vitest/browser";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Alert } from "@/components/Alert";
import { Avatar } from "@/components/Avatar";
import { Badge } from "@/components/Badge";
import { Breadcrumb, BreadcrumbItem } from "@/components/Breadcrumb";
import { Button } from "@/components/Button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogHeader, DialogTrigger } from "@/components/Dialog";
import { Divider } from "@/components/Divider";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { ErrorText, HelperText, Input, InputAddon, InputGroup, Label } from "@/components/Input";
import { NavbarLogo } from "@/components/Navbar";
import { Pagination } from "@/components/Pagination";
import { Radio } from "@/components/Radio";
import { Sidebar, SidebarFooter, SidebarHeader, SidebarLabel, SidebarNav } from "@/components/Sidebar";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { Table, TableBody, TableCell, TableRow } from "@/components/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/Tabs";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { Toast } from "@/components/Toast";
import { letraDelNavegador } from "@/test/letra";
import { trozos } from "@/test/trozos";
import base from "./igoded-base.css?raw";
import componentes from "./igoded-components.css?raw";

afterEach(async () => {
  await letraDelNavegador(16);
  await page.viewport(1280, 800);
});

/** Sin guiones, que es por donde el navegador ya parte una palabra. */
const CORREO = "maria.fernandez.gutierrez@departamento.matematicas.universidadpolitecnica.example.com";

const acordeon = (contenido: ReactNode, pregunta = CORREO) => (
  <Accordion defaultValue="a">
    <AccordionItem value="a">
      <AccordionTrigger>{pregunta}</AccordionTrigger>
      <AccordionContent>{contenido}</AccordionContent>
    </AccordionItem>
  </Accordion>
);
const pestanas = (contenido: ReactNode, orientation: "horizontal" | "vertical" = "horizontal", nombre = "Ventas") => (
  <Tabs defaultValue="a" orientation={orientation}>
    <TabsList aria-label="Datos">
      <TabsTrigger value="a">{nombre}</TabsTrigger>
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
  ["Tabs", pestanas(CORREO, "horizontal", CORREO)],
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

const menu = (contenido: ReactNode) => (
  <Menu defaultOpen>
    <MenuTrigger>Abrir</MenuTrigger>
    <MenuContent style={{ width: 240 }}>
      <MenuItem>{contenido}</MenuItem>
    </MenuContent>
  </Menu>
);
const dialogo = (cabecera: ReactNode) => (
  <Dialog defaultOpen>
    <DialogContent size="sm">
      <DialogHeader>{cabecera}</DialogHeader>
      <DialogBody>{CORREO}</DialogBody>
    </DialogContent>
  </Dialog>
);

/** Un sitio con la hoja como la entienden Firefox y Safari, que no tienen `calc-size()`. */
function sinCalcSize(): HTMLElement {
  const anfitrion = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => {
    anfitrion.remove();
  });
  const hoja = (base + componentes).replace(/^\s*[\w-]+: calc-size\(.*;$/gm, "");
  expect(hoja).not.toMatch(/: calc-size\(/);
  const [estilo, caja] = [document.createElement("style"), document.createElement("div")];
  estilo.textContent = hoja;
  anfitrion.attachShadow({ mode: "open" }).append(estilo, caja);
  return caja;
}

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
    render(dialogo(cabecera));
    expect(noCabe(screen.getByRole("dialog"))).toEqual([]);
  });

  it("ni de Menu, debajo de un nombre y al lado de un Avatar", () => {
    render(
      menu([
        <Avatar key="a" size="sm" initials="AP" />,
        <span key="b" style={{ display: "flex", flexDirection: "column" }}>Ana Pérez<small>{CORREO}</small></span>,
      ]),
    );
    expect(noCabe(screen.getByRole("menu"))).toEqual([]);
  });
});

describe("en un móvil, no ensancha la rejilla donde va", () => {
  const PIEZAS: [string, ReactNode][] = [
    ...BLOQUES,
    ["Stepper", <Stepper key="s">{["Cesta", "Datos", "Envío", "Pago", "Identificación", "Confirmación"].map((paso) => <Step key={paso}>{paso}</Step>)}</Stepper>],
    ["Stepper, sin etiquetas", <Stepper key="s">{Array.from({ length: 10 }, (_, i) => <Step key={i} />)}</Stepper>],
  ];
  const enRejilla = (pieza: ReactNode, sitio?: HTMLElement) => {
    const { container } = render(<div style={{ display: "grid", width: 288 }}>{pieza}</div>, sitio && { container: sitio });
    return noCabe(container.firstElementChild!);
  };

  it.each(PIEZAS)("%s", async (_, pieza) => {
    await page.viewport(320, 800);
    expect(enRejilla(pieza)).toEqual([]);
  });

  it.each(PIEZAS)("%s, donde no se entiende `calc-size()`, como en Firefox y en Safari", async (_, pieza) => {
    await page.viewport(320, 800);
    expect(enRejilla(pieza, sinCalcSize())).toEqual([]);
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
    ["Tabs", pestanas(tabla, "horizontal", CORREO)],
    ["Tabs, en vertical", pestanas(tabla, "vertical")],
  ])("en %s, dentro de una rejilla", (_, pieza) => {
    render(<div data-testid="rejilla" className="ig-grid" style={{ width: 400 }}>{pieza}</div>);
    const rejilla = screen.getByTestId("rejilla");
    expect(rejilla.scrollWidth).toBe(400);
    expect(screen.getByRole("region", { name: "Ventas" }).scrollWidth).toBe(900);
  });
});

const PARRAFO = "Un texto que ocupa varias líneas y cede el sitio que haga falta. ".repeat(5);

/** Un icono que es un componente web, como `<ion-icon>`: visto desde fuera, un elemento vacío. */
class IconoWeb extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = "<style>:host { display: inline-block; width: 16px; height: 16px }</style>";
  }
}
customElements.define("icono-web", IconoWeb);

describe("en una fila en la que no cabe todo", () => {
  type Fila = (texto: ReactNode, iconos?: ReactNode) => ReactNode;
  const FILAS: [string, Fila][] = [
    ["Badge", (texto, iconos) => <Badge>{iconos}{texto}</Badge>],
    ["Button", (texto, iconos) => <Button>{iconos}{texto}</Button>],
    ["Button, en un enlace", (texto, iconos) => <Button asChild><a href="#guardar">{iconos}{texto}</a></Button>],
    ["Chip", (texto, iconos) => <Chip>{iconos}{texto}</Chip>],
    ["Chip, que se elige", (texto, iconos) => <Chip selectable>{iconos}{texto}</Chip>],
    ["DialogHeader", (texto, iconos) => dialogo([iconos, <h2 key="h">{texto}</h2>, <DialogClose key="c" />])],
    ["Divider", (texto, iconos) => <Divider>{iconos}{texto}</Divider>],
    ["InputAddon", (texto, iconos) => <InputGroup><InputAddon>{iconos}{texto}</InputAddon></InputGroup>],
    ["MenuItem", (texto, iconos) => menu([iconos, texto])],
    ["NavbarLogo", (texto, iconos) => <NavbarLogo>{iconos}{texto}</NavbarLogo>],
    ["Pagination", (texto, iconos) => <Pagination totalPages={2} nextIcon={<>{texto}{iconos}</>} />],
    ["SidebarHeader", (texto, iconos) => <SidebarHeader icon={iconos}>{texto}</SidebarHeader>],
  ];
  const EN_HTML: [string, Fila][] = [
    ["un `<button>`", (texto, iconos) => <button type="button" className="ig-btn">{iconos}{texto}</button>],
    ["un `<button>` de acordeón", (texto, iconos) => <button type="button" className="ig-accordion-trigger">{iconos}<span>{texto}</span></button>],
  ];
  const pinta = (contenido: ReactNode) => render(<div style={{ width: 260 }}>{contenido}</div>);

  it.each([...FILAS, ...EN_HTML])("los iconos de %s conservan su ancho", (_, fila) => {
    const marca = { "data-testid": "icono", "aria-hidden": true };
    pinta(
      fila(PARRAFO, [
        <svg key="svg" {...marca} width={16} height={16} />,
        <i key="fuente" {...marca} className="fuente" style={{ display: "inline-block", width: 16, height: 16 }} />,
        createElement("icono-web", { key: "web", ...marca }),
      ]),
    );
    expect(screen.getAllByTestId("icono").map((icono) => getComputedStyle(icono).width)).toEqual(["16px", "16px", "16px"]);
  });

  it.each(FILAS)("los textos de %s no parten sus palabras para hacerse sitio", (_, fila) => {
    pinta(fila(<>Estado: <b>pendiente de que lo revise el equipo de compras</b> <small>hoy</small></>));
    const palabras = [/^Estado:/, /^pendiente/, /^hoy/].flatMap((texto) => {
      const de = [...screen.getByText(texto).childNodes].find((nodo) => nodo instanceof Text && texto.test(nodo.data));
      return trozos(de as Text).palabras;
    });
    expect(palabras).toEqual(Array.from({ length: 11 }, () => 1));
  });

  it("lo corto de una fila tuya dentro de un MenuItem sigue entero", () => {
    render(menu(<span style={{ display: "flex", gap: 8 }}><span>{PARRAFO}</span><kbd>Intro</kbd></span>));
    expect(trozos(screen.getByText("Intro").firstChild as Text).palabras).toEqual([1]);
  });

  it.each([
    ["suelto", "ACME"],
    ["en un `<strong>`", <strong key="s">ACME</strong>],
  ])("el logo de SidebarHeader puede ser un texto, %s, y tampoco se parte", (_, logo) => {
    pinta(<SidebarHeader icon={logo}>Panel de administración de los pedidos</SidebarHeader>);
    const texto = document.createTreeWalker(screen.getByText(/ACME/), NodeFilter.SHOW_TEXT).nextNode();
    expect(trozos(texto as Text).palabras).toEqual([1]);
  });

  it("en la cabecera de un Dialog, nada se pega a un título largo", () => {
    render(
      dialogo([
        <svg key="i" width={16} height={16} aria-hidden />,
        <h2 key="h">{PARRAFO}</h2>,
        <Badge key="b">Nuevo</Badge>,
        <DialogClose key="c" />,
      ]),
    );
    const cajas = [...screen.getByRole("heading").parentElement!.children].map((el) => el.getBoundingClientRect());
    expect(cajas.slice(1).map(({ left }, i) => Math.round(left - cajas[i]!.right))).toEqual([12, 12, 12]);
  });
});

describe("un botón que no cabe en una línea", () => {
  const estrecho = (contenido: ReactNode, width: number) => {
    render(<div style={{ width }}><Button size="sm">{contenido}</Button></div>);
    const boton = screen.getByRole("button");
    const { left, right } = boton.getBoundingClientRect();
    expect(right - left).toBeLessThanOrEqual(width);
    const { paddingLeft, borderLeftWidth } = getComputedStyle(boton);
    const relleno = parseFloat(paddingLeft) + parseFloat(borderLeftWidth);
    return { boton, izquierda: left + relleno, derecha: right - relleno };
  };

  it.each([
    ["un icono", <svg key="i" data-testid="icono" width={16} height={16} aria-hidden />],
    ["un Avatar", <Avatar key="a" data-testid="icono" size="xs" initials="MF" />],
  ])("con %s y un correo largo, respeta su relleno", (_, icono) => {
    const { izquierda, derecha } = estrecho([icono, CORREO], 240);
    expect(screen.getByTestId("icono").getBoundingClientRect().left).toBeGreaterThanOrEqual(izquierda - 0.5);
    expect(screen.getByText(CORREO).getBoundingClientRect().right).toBeLessThanOrEqual(derecha + 0.5);
  });

  it("con una palabra en negrita, no parte ninguna", () => {
    estrecho(["Guardar los cambios pendientes ", <b key="b">automáticamente</b>], 250);
    expect(trozos(screen.getByText("Guardar los cambios pendientes").firstChild as Text).palabras).toEqual([1, 1, 1, 1]);
    expect(trozos(screen.getByText("automáticamente").firstChild as Text).palabras).toEqual([1]);
  });

  it("en un móvil con la letra del navegador más grande, se parte entre palabras y no ensancha la rejilla", async () => {
    await page.viewport(320, 800);
    await letraDelNavegador(32);
    render(
      <div data-testid="rejilla" className="ig-grid" style={{ width: 288 }}>
        <div>
          <Button>Guardar los cambios y seguir editando</Button>
        </div>
      </div>,
    );
    expect(screen.getByTestId("rejilla").scrollWidth).toBe(288);
    const { palabras } = trozos(screen.getByText("Guardar los cambios y seguir editando").firstChild as Text);
    expect(palabras).toEqual([1, 1, 1, 1, 1, 1]);
  });
});

describe("un botón al lado de un texto largo", () => {
  const conFila = (pieza: ReactNode, fila: string) => {
    render(
      <div data-testid="fila" className="ig-flex ig-gap-2" style={{ width: 400 }}>
        <p>{PARRAFO}</p>
        <div className={fila}>
          <Button>Cancelar</Button>
          {pieza}
        </div>
      </div>,
    );
    expect(screen.getByTestId("fila").scrollWidth).toBe(400);
    return trozos(screen.getByText("Guardar cambios").firstChild as Text);
  };

  describe.each([["en un `<div>`", ""], ["en otra fila", "ig-flex ig-gap-2"]])("%s", (_, fila) => {
    it.each([
      ["Button", <Button key="b">Guardar cambios</Button>],
      ["Button, con un icono", <Button key="i"><svg width={16} height={16} aria-hidden />Guardar cambios</Button>],
      ["Button, en un enlace", <Button key="e" asChild><a href="#guardar">Guardar cambios</a></Button>],
      ["DialogTrigger", <Dialog key="d"><DialogTrigger>Guardar cambios</DialogTrigger></Dialog>],
      ["MenuTrigger", <Menu key="m"><MenuTrigger>Guardar cambios</MenuTrigger></Menu>],
      ["un `<button>` con un `<span>`", <button key="h" type="button" className="ig-btn"><span>Guardar cambios</span></button>],
    ])("%s sigue en una línea", (_nombre, pieza) => {
      expect(conFila(pieza, fila)).toEqual({ lineas: 1, palabras: [1, 1] });
    });
  });

  it("con una palabra en negrita, las dos siguen enteras", () => {
    conFila(<Button key="n">Guardar cambios <b>automáticamente</b></Button>, "");
    expect(trozos(screen.getByText("automáticamente").firstChild as Text).palabras).toEqual([1]);
  });

  it("un `<button>` con el texto suelto se parte entre palabras", () => {
    const suelto = <button type="button" className="ig-btn">Guardar cambios</button>;
    expect(conFila(suelto, "").palabras).toEqual([1, 1]);
  });
});

describe("lo que va al lado de un texto largo no baja de su palabra más larga", () => {
  const PALABRA = "Administración";
  const con = (palabra: string): [string, ReactNode][] => [
    ["Alert", <Alert key="a">{palabra}</Alert>],
    ["Breadcrumb", <Breadcrumb key="b"><BreadcrumbItem active>{palabra}</BreadcrumbItem></Breadcrumb>],
    ["Divider", <Divider key="d">{palabra}</Divider>],
    ["Tabs", pestanas(palabra)],
    ["Tabs, en vertical", pestanas(palabra, "vertical")],
    ["Timeline", <Timeline key="t"><TimelineItem title={palabra} /></Timeline>],
    ["Toast", <Toast key="t">{palabra}</Toast>],
  ];
  const PIEZAS = con(PALABRA);
  const enFila = (pieza: ReactNode) => {
    render(
      <div data-testid="fila" className="ig-flex ig-gap-2" style={{ width: 400 }}>
        <p>{PARRAFO}</p>
        {pieza}
      </div>,
    );
    expect(screen.getByTestId("fila").scrollWidth).toBe(400);
    return trozos(screen.getByText(PALABRA).firstChild as Text).palabras;
  };

  it.each(PIEZAS)("%s", (_, pieza) => {
    expect(enFila(pieza)).toEqual([1]);
  });

  it.each(PIEZAS)("%s, dentro de otra fila", (_, pieza) => {
    expect(enFila(<div className="ig-flex">{pieza}</div>)).toEqual([1]);
  });

  describe("donde no se entiende `calc-size()`, con las palabras normales", () => {
    const sinPartir = (palabra: string, pieza: ReactNode) => {
      const { getByText } = render(
        <div style={{ display: "flex", gap: 8, width: 700 }}>
          <p>{PARRAFO}</p>
          {pieza}
        </div>,
        { container: sinCalcSize() },
      );
      expect(trozos(getByText(palabra).firstChild as Text).palabras).toEqual([1]);
    };

    it.each(con("Hecho"))("%s", (_, pieza) => {
      sinPartir("Hecho", pieza);
    });

    it.each(con("Facturación").filter(([nombre]) => !/Breadcrumb|Divider/.test(nombre)))(
      "%s, que además lleva relleno",
      (_, pieza) => {
        sinPartir("Facturación", pieza);
      },
    );

    it("y tres caben en la fila de un móvil", () => {
      const tres = ["Hecho", "Listo", "Nuevo"].map((texto) => <Alert key={texto}>{texto}</Alert>);
      const { getByTestId } = render(
        <div data-testid="fila" style={{ display: "flex", gap: 16, width: 288 }}>{tres}</div>,
        { container: sinCalcSize() },
      );
      expect(getByTestId("fila").scrollWidth).toBe(288);
    });
  });
});

it.each([
  ["Accordion", <div key="a">{acordeon("Nada", "Recordarme")}</div>],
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
  expect(trozos(screen.getByText("Recordarme").firstChild as Text).palabras).toEqual([1]);
});
