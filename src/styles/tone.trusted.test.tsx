/** El color de un componente (docs/CSSAPI.mdx, «El color»): la misma clase en todos, también con un color tuyo. */
import type { CSSProperties, ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Alert } from "@/components/Alert";
import { Avatar } from "@/components/Avatar";
import { Badge } from "@/components/Badge";
import { Breadcrumb, BreadcrumbItem } from "@/components/Breadcrumb";
import { Button, IconButton } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Divider } from "@/components/Divider";
import { Navbar, NavbarLink, NavbarNav } from "@/components/Navbar";
import { Pagination } from "@/components/Pagination";
import { Progress } from "@/components/Progress";
import { Radio } from "@/components/Radio";
import { Rating } from "@/components/Rating";
import { Sidebar, SidebarItem, SidebarNav } from "@/components/Sidebar";
import { Slider } from "@/components/Slider";
import { Spinner } from "@/components/Spinner";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { Table, TableBody, TableCell, TableRow } from "@/components/Table";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { Toast } from "@/components/Toast";
import utilidades from "@/styles/igoded-utilities.css?raw";
import { diferencias, ver } from "@/test/aspecto";
import { apilar, contraste, contrasteDelTexto, delSistema } from "@/test/colores";
import { emula } from "@/test/emula";
import { fotografiar } from "@/test/foto";
import { cn } from "@/utils/cn";
import doc from "../../docs/DesignTokens.mdx?raw";
import variantes from "../../docs/Variants.mdx?raw";

/** «Un color más»: el color, el de su texto y su clase. */
const [, receta = ""] = /```css\n([^`]*\.ig-tone-acme[^`]*)```/.exec(doc) ?? [];

/** «Si no dices ninguna»: cada color, y los que van de él. */
const SIN_DECIRLO = [...variantes.matchAll(/^\| `(\w+)` \| (.+) \|$/gm)];

const SEIS = ["brand", "secondary", "success", "warning", "danger", "info"] as const;
type Color = (typeof SEIS)[number];
interface Con<T> {
  variant?: T;
  className?: string;
}

/** Los que sin color son grises, con algo en todas sus partes. */
const GRISES: Record<string, (con: Con<Color | "neutral">) => ReactElement> = {
  Alert: (con) => (
    <Alert title="Aviso" icon="✓" dismissible {...con}>
      Texto
    </Alert>
  ),
  Badge: (con) => (
    <>
      <Badge dot {...con}>
        Nuevo
      </Badge>
      <Badge appearance="outline" {...con}>
        Nuevo
      </Badge>
    </>
  ),
  Button: (con) => (
    <>
      {(["solid", "outline", "ghost"] as const).map((appearance) => (
        <Button key={appearance} appearance={appearance} {...con}>
          Enviar
        </Button>
      ))}
      <Button disabled {...con}>
        Enviar
      </Button>
      <Button loading {...con}>
        Enviar
      </Button>
      <IconButton aria-label="Enviar" {...con}>
        →
      </IconButton>
    </>
  ),
  '<Button appearance="link">': (con) => (
    <Button appearance="link" {...con}>
      Enviar
    </Button>
  ),
  Card: (con) => (
    <>
      {[{}, { appearance: "soft" }, { appearance: "soft", glass: true }, { elevated: true }].map((props, i) => (
        <Card key={i} {...(props as { appearance?: "soft" })} {...con}>
          <CardHeader>Título</CardHeader>
          <CardBody>Texto</CardBody>
        </Card>
      ))}
    </>
  ),
  Chip: (con) => (
    <>
      <Chip onRemove={() => {}} {...con}>
        Filtro
      </Chip>
      <Chip selectable selected onRemove={() => {}} {...con}>
        Filtro
      </Chip>
    </>
  ),
  Divider: (con) => (
    <>
      <Divider {...con} />
      <Divider dashed {...con}>
        o
      </Divider>
    </>
  ),
  Toast: (con) => (
    <Toast title="Guardado" icon="✓" onDismiss={() => {}} {...con}>
      Texto
    </Toast>
  ),
  // La burbuja se monta aparte: es la clase, en HTML.
  Tooltip: ({ variant = "neutral", className }) => (
    <span className={cn("ig-tooltip", variant !== "neutral" && `ig-tone-${variant}`, className)}>Ayuda</span>
  ),
};

/** Los que sin color son del de `secondary`. */
const DE_SECONDARY: Record<string, (con: Con<Color>) => ReactElement> = {
  Checkbox: (con) => (
    <>
      <Checkbox {...con}>No</Checkbox>
      <Checkbox defaultChecked {...con}>
        Sí
      </Checkbox>
      <Checkbox indeterminate {...con}>
        En parte
      </Checkbox>
      <Checkbox defaultChecked disabled {...con}>
        Apagada
      </Checkbox>
    </>
  ),
  Pagination: (con) => <Pagination page={2} totalPages={3} onPageChange={() => {}} {...con} />,
  Progress: (con) => (
    <>
      <Progress aria-label="Subida" value={40} {...con} />
      <Progress aria-label="Subida" indeterminate {...con} />
    </>
  ),
  Radio: (con) => (
    <>
      <Radio {...con}>No</Radio>
      <Radio defaultChecked {...con}>
        Sí
      </Radio>
    </>
  ),
  Spinner: (con) => <Spinner {...con} />,
  Switch: (con) => (
    <>
      <Switch {...con}>No</Switch>
      <Switch defaultChecked {...con}>
        Sí
      </Switch>
    </>
  ),
  Tabs: (con) => (
    <Tabs defaultValue="a" {...con}>
      <TabsList aria-label="Vistas">
        <TabsTrigger value="a">Una</TabsTrigger>
        <TabsTrigger value="b">Otra</TabsTrigger>
      </TabsList>
    </Tabs>
  ),
  // Tu clase va en el evento, y `dotVariant`, en su punto.
  Timeline: ({ variant, className }) => (
    <Timeline>
      <TimelineItem title="Alta" className={className} dotVariant={className ? undefined : variant} />
      <TimelineItem title="Baja" className={className} dotVariant={className ? undefined : variant} dotContent="2" />
    </Timeline>
  ),
};

/** Los que sin color tienen algo suyo: el relleno, gris, y el texto, del de `secondary`. */
const OTROS: Record<string, (con: Con<Color>) => ReactElement> = {
  '<Tabs appearance="pills">': (con) => (
    <Tabs appearance="pills" defaultValue="a" {...con}>
      <TabsList aria-label="Vistas">
        <TabsTrigger value="a">Una</TabsTrigger>
        <TabsTrigger value="b">Otra</TabsTrigger>
      </TabsList>
    </Tabs>
  ),
};

/** Los que no tienen `variant`: su color va solo en la clase. */
const SIN_VARIANT: Record<string, (className: string) => ReactElement> = {
  Avatar: (className) => <Avatar initials="AR" alt="Ana Ruiz" className={className} />,
  // Un menú se pinta al abrirse: es la clase, en HTML.
  MenuItem: (className) => (
    <>
      <button className={cn("ig-menu-item", className)}>Editar</button>
      <button className={cn("ig-menu-item ig-menu-item-checked", className)}>Como lista</button>
    </>
  ),
  Navbar: (className) => (
    <Navbar className={className}>
      <NavbarNav>
        <NavbarLink href="#a" active>
          Inicio
        </NavbarLink>
        <NavbarLink href="#b">Precios</NavbarLink>
      </NavbarNav>
    </Navbar>
  ),
  Rating: (className) => <Rating defaultValue={3} className={className} />,
  Sidebar: (className) => (
    <Sidebar className={className}>
      <SidebarNav>
        <SidebarItem href="#a" active>
          Inicio
        </SidebarItem>
        <SidebarItem href="#b">Pedidos</SidebarItem>
      </SidebarNav>
    </Sidebar>
  ),
  Stepper: (className) => (
    <Stepper active={1} className={className}>
      <Step>Datos</Step>
      <Step>Pago</Step>
      <Step>Fin</Step>
    </Stepper>
  ),
  Table: (className) => (
    <Table className={className}>
      <TableBody>
        <TableRow aria-selected>
          <TableCell>Uno</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Dos</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

/** Su nombre, cómo es sin color, y cómo se pinta. */
const PIEZAS = [
  ...Object.entries(GRISES).map(([nombre, pieza]) => [nombre, pieza({ variant: "neutral" }), pieza] as const),
  ...Object.entries(DE_SECONDARY).map(([nombre, pieza]) => [nombre, pieza({ variant: "secondary" }), pieza] as const),
  ...Object.entries(OTROS).map(([nombre, pieza]) => [nombre, pieza({}), pieza] as const),
  ...Object.entries(SIN_VARIANT).map(([nombre, pieza]) => {
    const pinta = ({ variant, className }: Con<Color>) => pieza(cn(variant && `ig-tone-${variant}`, className));
    return [nombre, pinta({}), pinta] as const;
  }),
];

const raiz = document.documentElement;
beforeEach(() => {
  const hoja = document.head.appendChild(document.createElement("style"));
  hoja.dataset["prueba"] = "";
  // Las animaciones, quietas todas en el mismo punto.
  hoja.textContent = `
    * { animation-delay: -0.5s !important; animation-play-state: paused !important; transition: none !important }
    ${receta}`;
});
afterEach(async () => {
  document.querySelector("style[data-prueba]")?.remove();
  delete raiz.dataset["theme"];
  await emula();
});

describe.each(["light", "dark"])("tema %s", (tema) => {
  beforeEach(() => {
    raiz.dataset["theme"] = tema;
  });

  it.each(PIEZAS)("%s con un color tuyo se ve como el de marca, en ese color", (_, __, pieza) => {
    const tuyo = ver(pieza({ className: "ig-tone-acme" }));
    // `Progress` pinta siempre el tono del tema oscuro: su pista es oscura en los dos.
    const marca = { "--ig-brand": "var(--ig-acme)", "--ig-text-on-brand": "var(--ig-text-on-acme)", "--ig-vitreus-nox": "var(--ig-acme)" };
    expect(diferencias(tuyo, ver(pieza({ variant: "brand" }), { style: marca as CSSProperties }))).toEqual([]);
    expect(diferencias(tuyo, ver(pieza({ variant: "brand" })))).not.toEqual([]);
  });

  it("con un color tuyo se leen, y la barra se distingue de la pista", () => {
    render(
      <>
        <Button className="ig-tone-acme">Relleno</Button>
        <Button appearance="outline" className="ig-tone-acme">
          Con borde
        </Button>
        <Badge className="ig-tone-acme">Insignia</Badge>
        <Alert className="ig-tone-acme">Aviso</Alert>
        <Card appearance="soft" className="ig-tone-acme">
          <CardBody>Tarjeta</CardBody>
        </Card>
        <Progress aria-label="Subida" value={40} className="ig-tone-acme" />
      </>,
    );
    for (const texto of ["Relleno", "Con borde", "Insignia", "Aviso", "Tarjeta"]) {
      expect.soft(contrasteDelTexto(screen.getByText(texto)), texto).toBeGreaterThan(4.5);
    }
    const pista = screen.getByRole("progressbar");
    const [detras, barra] = [pista, pista.firstElementChild!].map((el) => apilar([getComputedStyle(el).backgroundColor]));
    expect(contraste(barra!, detras!)).toBeGreaterThan(3);
  });

  it.each(SEIS)("donde estás, la opción elegida y las iniciales se leen con el de %s", (color) => {
    for (const [nombre, texto] of [
      ["Navbar", "Inicio"],
      ["Sidebar", "Inicio"],
      ["MenuItem", "Como lista"],
      ["Avatar", "AR"],
    ] as const) {
      const { unmount } = render(<div className="ig-bg-elevated">{SIN_VARIANT[nombre]!(`ig-tone-${color}`)}</div>);
      expect.soft(contrasteDelTexto(screen.getByText(texto)), nombre).toBeGreaterThan(4.5);
      unmount();
    }
  });

  it("una tarjeta suave sin color es un poco gris, y dentro se lee todo", () => {
    render(
      <Card appearance="soft" data-testid="suave">
        <CardBody>
          Texto <span className="ig-text-muted">apagado</span> <a href="#a">y enlace</a>
        </CardBody>
      </Card>,
    );
    const suave = getComputedStyle(screen.getByTestId("suave")).backgroundColor;
    expect(suave).not.toBe(delSistema("var(--ig-bg-surface)"));
    for (const texto of ["apagado", "y enlace"]) expect(contrasteDelTexto(screen.getByText(texto))).toBeGreaterThan(4.5);
  });
});

it.each(PIEZAS)("%s sin color no toma el de lo que lo contiene, y `ig-tone-neutral` se lo quita", (_, sin, pieza) => {
  for (const suelto of [sin, pieza({})]) expect(diferencias(ver(suelto), ver(suelto, { className: "ig-tone-danger" }))).toEqual([]);
  expect(diferencias(ver(pieza({ variant: "danger", className: "ig-tone-neutral" })), ver(sin))).toEqual([]);
});

it.each(Object.entries({ ...GRISES, ...DE_SECONDARY }))("%s, si no dices su color, va del que pone en «Variantes»", (nombre, pieza) => {
  const [, color] = SIN_DECIRLO.find(([, , quien]) => quien?.includes(`\`${nombre}`)) ?? [];
  expect(["neutral", ...SEIS]).toContain(color);
  expect(diferencias(ver(pieza({})), ver(pieza({ variant: color as Color })))).toEqual([]);
  expect(diferencias(ver(pieza({})), ver(pieza({ variant: "danger" })))).not.toEqual([]);
});

it.each(PIEZAS)("con colores forzados, %s con un color tuyo se ve como el de marca", async (_, __, pieza) => {
  await emula({ "forced-colors": "active" });
  expect(diferencias(ver(pieza({ className: "ig-tone-acme" })), ver(pieza({ variant: "brand" })))).toEqual([]);
});

it("en unos pasos, el color va en la lista o en uno", () => {
  render(
    <Stepper active={2} className="ig-tone-brand">
      <Step>Datos</Step>
      <Step className="ig-tone-danger">Pago</Step>
      <Step>Fin</Step>
    </Stepper>,
  );
  const circulos = [...document.querySelectorAll(".ig-step-dot")].map((el) => getComputedStyle(el).backgroundColor);
  expect(circulos).toEqual(["brand", "danger", "brand"].map((color) => delSistema(`var(--ig-${color})`)));
});

it("el tirador de un deslizador es de su color, y no del de lo que lo contiene", async () => {
  // Es una parte del navegador, que `getComputedStyle` no enseña: se mira en una foto.
  const tirador = async (pieza: ReactElement) => {
    const { unmount } = render(<div className="ig-tone-danger">{pieza}</div>);
    const barra = screen.getByRole("slider");
    const punto = await fotografiar(barra);
    const visto = punto(Math.round(barra.clientWidth / 2), Math.round(barra.clientHeight / 2));
    unmount();
    return visto;
  };
  const de = (color: string) => apilar([delSistema(`var(--ig-${color})`)]);
  expect(await tirador(<Slider aria-label="Volumen" defaultValue={50} />)).toEqual(de("secondary"));
  expect(await tirador(<Slider aria-label="Volumen" defaultValue={50} className="ig-tone-success" />)).toEqual(de("success"));
  // En HTML puede ir sin su caja, y entonces la clase va en él.
  expect(await tirador(<input type="range" aria-label="Volumen" className="ig-slider" />)).toEqual(de("secondary"));
  expect(await tirador(<input type="range" aria-label="Volumen" className="ig-slider ig-tone-success" />)).toEqual(de("success"));
});

it.each([
  ["un enlace de las migas", "color"],
  ["una opción de un menú", "color"],
  ["una opción de un menú", "backgroundColor"],
  ["una fila de una tabla", "backgroundColor"],
] as const)("con el puntero encima, %s es de su color (%s)", async (que, propiedad) => {
  const con = (className?: string) =>
    ({
      "un enlace de las migas": (
        <Breadcrumb className={className}>
          <BreadcrumbItem href="#a" data-testid="uno">
            Inicio
          </BreadcrumbItem>
          <BreadcrumbItem>Pedidos</BreadcrumbItem>
        </Breadcrumb>
      ),
      "una opción de un menú": (
        <button className={cn("ig-menu-item", className)} data-testid="uno">
          Borrar
        </button>
      ),
      "una fila de una tabla": (
        <Table hover className={className}>
          <TableBody>
            <TableRow data-testid="uno">
              <TableCell>Uno</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      ),
    })[que];
  const senalado = async (className?: string) => {
    const { unmount } = render(<div className="ig-tone-danger ig-p-4">{con(className)}</div>);
    await userEvent.hover(screen.getByTestId("uno"));
    const visto = getComputedStyle(screen.getByTestId("uno"))[propiedad];
    unmount();
    return visto;
  };
  const [sin, neutro, info, rojo] = [await senalado(), await senalado("ig-tone-neutral"), await senalado("ig-tone-info"), await senalado("ig-tone-danger")];
  expect(neutro).toBe(sin);
  expect(new Set([sin, info, rojo]).size).toBe(3);
  if (propiedad === "color") expect(info).toBe(delSistema("var(--ig-info)"));
});

it("en una cronología, el color va en el punto, en el evento o en la lista", () => {
  render(
    <Timeline className="ig-tone-danger">
      <TimelineItem title="De la lista" />
      <TimelineItem title="Del evento" className="ig-tone-success" />
      <TimelineItem title="Del punto" className="ig-tone-success" dotVariant="info" />
    </Timeline>,
  );
  const puntos = [...document.querySelectorAll(".ig-timeline-dot")].map((el) => getComputedStyle(el).backgroundColor);
  expect(puntos).toEqual(["danger", "success", "info"].map((color) => delSistema(`var(--ig-${color})`)));
});

it("con tu propio fondo, del color del botón no queda ni el borde", () => {
  render(<Button style={{ background: "#1d4ed8" }}>Reservar</Button>);
  const { backgroundColor, borderTopColor, borderTopWidth } = getComputedStyle(screen.getByRole("button"));
  expect(borderTopWidth).toBe("1px");
  expect(apilar([backgroundColor, borderTopColor])).toEqual(apilar(["#1d4ed8"]));
});

const SUELTAS = [...new Set(utilidades.replace(/\/\*[\s\S]*?\*\//g, "").match(/(?<=\.)ig-[\w-]*\btone\b[\w-]*/g))];

/** Las que dicen solo de qué color es algo, con la que lo pinta. */
const LA_QUE_PINTA: Record<string, string> = {
  ...{ from: "ig-bg-gradient-to-r", via: "ig-bg-gradient-to-r", to: "ig-bg-gradient-to-r" },
  ...{ divide: "ig-divide-y", ring: "ig-ring-2" },
};

it.each(SUELTAS.filter((clase) => clase !== "ig-placeholder-tone"))("%s pinta con el color de lo que la contiene", (clase) => {
  const [, familia = ""] = /^ig-(\w+)/.exec(clase) ?? [];
  const con = (otra: string) => (
    <ul className={cn(LA_QUE_PINTA[familia], otra)}>
      <li>Uno</li>
      <li>Otro</li>
    </ul>
  );
  const partes = ["::before", "::after", "::marker", "::selection"];
  const dentroDe = (color: string, otra = clase) => ver(con(otra), { className: `ig-tone-${color}` }, partes);
  expect(SUELTAS.length).toBeGreaterThan(30);
  expect(diferencias(dentroDe("danger"), dentroDe("danger", clase.replace("tone", "danger")))).toEqual([]);
  expect(diferencias(dentroDe("danger"), dentroDe("acme"))).not.toEqual([]);
});

// `getComputedStyle` no lee `::placeholder`: se mira en una foto.
it("ig-placeholder-tone pinta con el color de lo que la contiene", async () => {
  const letra = async (clase: string) => {
    const { unmount } = render(
      <div className="ig-tone-danger">
        <input aria-label="Nombre" placeholder="████" className={cn("ig-text-4xl", clase)} />
      </div>,
    );
    const campo = screen.getByRole("textbox");
    const punto = await fotografiar(campo);
    const visto = punto(20, Math.round(campo.clientHeight / 2));
    unmount();
    return visto;
  };
  const roja = await letra("ig-placeholder-danger");
  expect(await letra("ig-placeholder-tone")).toEqual(roja);
  expect(await letra("")).not.toEqual(roja);
});
