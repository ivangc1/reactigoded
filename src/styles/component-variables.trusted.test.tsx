/** «Un solo componente» y «Lo que pinta el navegador» (docs/DesignTokens.mdx): lo que se cambia hace efecto donde se ponga. */
import type { CSSProperties, ReactElement } from "react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { Alert } from "@/components/Alert";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Input } from "@/components/Input";
import { Navbar } from "@/components/Navbar";
import { Progress } from "@/components/Progress";
import { Radio } from "@/components/Radio";
import { Rating } from "@/components/Rating";
import { Sidebar, SidebarItem } from "@/components/Sidebar";
import { Skeleton } from "@/components/Skeleton";
import { Slider } from "@/components/Slider";
import { Spinner } from "@/components/Spinner";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { diferencias, ver } from "@/test/aspecto";
import { fotografiar } from "@/test/foto";
import doc from "../../docs/DesignTokens.mdx?raw";

/** La primera columna de la tabla que hay entre dos títulos. */
const variablesDe = (desde: string, hasta: string) =>
  [...doc.slice(doc.indexOf(desde), doc.indexOf(hasta)).matchAll(/^\| (`--ig-[^|]+) \|/gm)].flatMap(([, celda = ""]) => celda.match(/--ig-[\w-]+/g) ?? []);
const VARIABLES = variablesDe("### Un solo componente", "### Lo que pinta el navegador");
const DEL_NAVEGADOR = variablesDe("### Lo que pinta el navegador", "## Fondos y textos");

/** Pintan un pseudoelemento que `getComputedStyle` no enseña. */
const EN_FOTO = VARIABLES.filter((variable) => /^--ig-(?:slider-|input-placeholder)/.test(variable));

type Con = { style?: CSSProperties | undefined };
/** Cada componente, con algo en todas sus partes. */
const PIEZAS: Record<string, (props: Con) => ReactElement> = {
  alert: (props) => <Alert variant="success" title="Hecho" icon="✓" {...props} />,
  avatar: (props) => (
    <>
      <Avatar initials="AR" {...props} />
      <Skeleton shape="avatar" {...props} />
    </>
  ),
  card: (props) => (
    <>
      <Card {...props}>
        <CardHeader>Suelta</CardHeader>
      </Card>
      <Card variant="brand" {...props}>
        <CardBody>De la marca</CardBody>
      </Card>
    </>
  ),
  check: (props) => (
    <>
      <Checkbox aria-label="Sí" defaultChecked {...props} />
      <Checkbox aria-label="En parte" indeterminate {...props} />
      <Radio aria-label="Este" defaultChecked {...props} />
    </>
  ),
  close: (props) => (
    <button type="button" className="ig-close" {...props}>
      ×
    </button>
  ),
  disabled: (props) => (
    <Button variant="brand" disabled {...props}>
      Enviar
    </Button>
  ),
  input: (props) => (
    <>
      <Input aria-label="Vacío" placeholder="Ejemplo" {...props} />
      <Input aria-label="Escrito" defaultValue="Ana" {...props} />
      <Input aria-label="Apagado" defaultValue="Ana" disabled {...props} />
      <Input aria-label="Bien" className="ig-input-valid" {...props} />
      <Input aria-label="Mal" aria-invalid {...props} />
      <Input aria-label="Con el foco" ref={(el) => el?.focus()} {...props} />
      <Checkbox aria-label="Acepto" {...props} />
    </>
  ),
  navbar: (props) => <Navbar {...props} />,
  progress: (props) => <Progress aria-label="Subida" value={40} {...props} />,
  rating: (props) => <Rating aria-label="Nota" defaultValue={2} {...props} />,
  sidebar: (props) => (
    <>
      <Sidebar {...props}>
        <SidebarItem href="#a" active>
          Inicio
        </SidebarItem>
      </Sidebar>
      <Sidebar collapsed {...props} />
    </>
  ),
  skeleton: (props) => <Skeleton {...props} />,
  slider: (props) => <Slider aria-label="Volumen" defaultValue={50} {...props} />,
  spinner: (props) => <Spinner variant="danger" {...props} />,
  stepper: (props) => (
    <Stepper active={1} {...props}>
      <Step>Datos</Step>
      <Step>Pago</Step>
      <Step>Fin</Step>
    </Stepper>
  ),
  switch: (props) => (
    <>
      <Switch aria-label="No" {...props} />
      <Switch aria-label="Sí" defaultChecked {...props} />
    </>
  ),
  timeline: (props) => (
    <Timeline {...props}>
      <TimelineItem title="Alta" />
      <TimelineItem title="Baja" />
    </Timeline>
  ),
  // La burbuja no admite `style`: es la clase, en HTML.
  tooltip: (props) => (
    <span className="ig-tooltip" {...props}>
      Ayuda
    </span>
  ),
};
const Pestañas = (props: Con) => (
  <Tabs defaultValue="a" {...props}>
    <TabsList aria-label="Vistas">
      <TabsTrigger value="a">Una</TabsTrigger>
      <TabsTrigger value="b">Otra</TabsTrigger>
    </TabsList>
  </Tabs>
);

const COLOR = "rgb(200, 0, 200)";
const valorPara = (variable: string) => {
  if (/-(?:ring|glow)$/.test(variable)) return `0 0 0 5px ${COLOR}`;
  if (variable.endsWith("-opacity")) return "0.37";
  return /-(?:size|h|w|width|offset|collapsed|top|padding)$/.test(variable) ? "37px" : COLOR;
};
const con = (variable: string, valor = valorPara(variable)) => ({ [variable]: valor }) as CSSProperties;

const raiz = document.documentElement;
beforeEach(() => {
  const quieto = document.head.appendChild(document.createElement("style"));
  quieto.dataset["prueba"] = "";
  quieto.textContent = "* { animation: none !important; transition: none !important }";
});
afterEach(async () => {
  document.querySelector("style[data-prueba]")?.remove();
  raiz.removeAttribute("style");
  await cdp().send("Emulation.setEmulatedMedia", { media: "", features: [] });
});

it.each(VARIABLES.filter((variable) => !EN_FOTO.includes(variable)))("%s cambia un componente, un trozo de la página o la página entera", (variable) => {
  const Pieza = PIEZAS[/^--ig-([a-z]+)/.exec(variable)?.[1] ?? ""]!;
  const sin = ver(<Pieza />);
  expect.soft(diferencias(ver(<Pieza style={con(variable)} />), sin), "un componente").not.toEqual([]);
  expect.soft(diferencias(ver(<Pieza />, { style: con(variable) }), sin), "un trozo").not.toEqual([]);
  raiz.style.setProperty(variable, valorPara(variable));
  expect.soft(diferencias(ver(<Pieza />), sin), "la página").not.toEqual([]);
});

it.each([
  ["la talla de Avatar", <Avatar key="a" initials="AR" size="lg" style={con("--ig-avatar-size")} />, "width", "37px"],
  ["la talla de la ×", <button key="e" className="ig-close ig-close-lg" style={con("--ig-close-size")} />, "height", "37px"],
  ["la talla de Skeleton", <Skeleton key="b" shape="avatar" size="lg" style={con("--ig-avatar-size")} />, "width", "37px"],
  ["la talla de Rating", <Rating key="c" aria-label="Nota" size="lg" style={con("--ig-rating-size")} />, "font-size", "37px"],
  ["la variante de Progress", <Progress key="d" aria-label="Subida" variant="success" style={con("--ig-progress-fill")} />, "background-color", COLOR],
])("en el componente, la variable le gana a %s", (_, pieza, propiedad, valor) => {
  const { container } = render(pieza);
  const vistos = [...container.querySelectorAll("*")].map((el) => getComputedStyle(el).getPropertyValue(propiedad));
  expect(vistos).toContain(valor);
});

it.each([
  ["--ig-input-placeholder", <Input key="a" aria-label="Nombre" placeholder="Ejemplo" />],
  ["--ig-slider-track", <Slider key="b" aria-label="Volumen" />],
  ["--ig-slider-thumb", <Slider key="c" aria-label="Volumen" />],
  ["--ig-secondary", <Slider key="d" aria-label="Volumen" />],
])("%s se ve en la foto", async (variable, pieza) => {
  render(<div style={con(variable)}>{pieza}</div>);
  const campo = document.querySelector("input")!;
  const { width, height } = campo.getBoundingClientRect();
  const punto = await fotografiar(campo);
  const puntos = Array.from({ length: Math.floor(width) * Math.floor(height) }, (_, i) => punto(i % Math.floor(width), Math.floor(i / Math.floor(width))));
  expect(puntos.map((rgb) => `rgb(${rgb.join(", ")})`)).toContain(COLOR);
});

it.each([
  ["--ig-secondary", COLOR],
  ["--ig-text-on-secondary", COLOR],
  ["--ig-success", COLOR],
  ["--ig-text-on-success", COLOR],
  ["--ig-warning", COLOR],
  ["--ig-bg-base", COLOR],
  ["--ig-bg-surface", COLOR],
  ["--ig-bg-muted", COLOR],
  ["--ig-border-default", COLOR],
  ["--ig-border-control", COLOR],
  ["--ig-text-body", COLOR],
  ["--ig-text-muted", COLOR],
  ["--ig-rounded-lg", "0px"],
  ["--ig-space-4", "40px"],
])("%s cambia lo mismo en el componente que en la página entera", (token, valor) => {
  const { tooltip: _, progress: Barra, ...conEstilo } = PIEZAS;
  // `Progress` usa los tonos de la paleta: los papeles de la página no le llegan.
  const piezas = [...Object.values(conEstilo), Pestañas, ...(token === "--ig-secondary" ? [] : [Barra!])];
  const todas = (props: Con) => (
    <>
      {piezas.map((Pieza, i) => (
        <Pieza key={i} {...props} />
      ))}
    </>
  );
  // El anillo del foco, la sombra y lo que se hereda son los de la página.
  const style = {
    ...{ color: "black", accentColor: "auto", caretColor: "auto" },
    ...{ "--ig-focus-ring": "none", "--ig-shadow-sm": "none" },
  } as CSSProperties;
  const sin = ver(todas({}), { style });
  const enCadaUno = ver(todas({ style: con(token, valor) }), { style });
  raiz.style.setProperty(token, valor);
  expect(diferencias(enCadaUno, ver(todas({}), { style }))).toEqual([]);
  expect(diferencias(enCadaUno, sin)).not.toEqual([]);
});

it.each([12, 18, 40])("una casilla de %i px se pulsa en toda ella, y en 24 px por lo menos", (lado) => {
  render(PIEZAS["check"]!({ style: con("--ig-check-size", `${String(lado)}px`) }));
  for (const campo of document.querySelectorAll("input")) {
    const [zona, marca] = [campo, campo.nextElementSibling!].map((el) => el.getBoundingClientRect());
    expect([marca!.width, marca!.height]).toEqual([lado, lado]);
    expect([zona!.width, zona!.height]).toEqual([Math.max(24, lado), Math.max(24, lado)]);
    expect([zona!.x + zona!.width / 2, zona!.y + zona!.height / 2]).toEqual([marca!.x + lado / 2, marca!.y + lado / 2]);
  }
});

/** Dónde se ve cada una. */
const DONDE: Record<string, () => string | Promise<string>> = {
  "--ig-link-color": () => estilo("enlace").color,
  "--ig-link-color-hover": async () => (await encima(), estilo("enlace").color),
  "--ig-link-glow": async () => (await encima(), estilo("enlace").textShadow),
  "--ig-selection-bg": () => estilo("texto", "::selection").backgroundColor,
  "--ig-selection-text": () => estilo("texto", "::selection").color,
  "--ig-scrollbar-w": () => estilo("caja", "::-webkit-scrollbar").width,
  "--ig-scrollbar-track": () => estilo("caja", "::-webkit-scrollbar-track").backgroundColor,
  "--ig-scrollbar-thumb": () => estilo("caja", "::-webkit-scrollbar-thumb").backgroundColor,
  "--ig-focus-ring": () => estilo("boton").boxShadow,
  "--ig-focus-ring-width": () => estilo("boton").boxShadow,
  "--ig-focus-ring-offset": () => estilo("boton").boxShadow,
};
const estilo = (id: string, parte?: string) => getComputedStyle(screen.getByTestId(id), parte);
const encima = () => userEvent.hover(screen.getByTestId("enlace"));
/** Lo que se ve de una variable, puesta en `:root` o en un trozo que tiene su propio tema. */
const seVe = async (variable: string, enRaiz: CSSProperties, enTrozo: CSSProperties = {}) => {
  for (const [nombre, valor] of Object.entries(enRaiz)) raiz.style.setProperty(nombre, String(valor));
  const { unmount } = render(
    <section data-theme="light" style={enTrozo}>
      <a href="#a" data-testid="enlace">
        Salas
      </a>
      <p data-testid="texto">Texto</p>
      <div data-testid="caja" style={{ overflow: "auto" }} />
      <Button data-testid="boton" ref={(el) => el?.focus()}>
        Reservar
      </Button>
    </section>,
  );
  const visto = await DONDE[variable]!();
  unmount();
  raiz.removeAttribute("style");
  return visto;
};

it("las que pinta el navegador se prueban todas, menos dos que no deja ver", () => {
  // Las reglas de esas dos las mira `styles.test.ts`.
  expect([...Object.keys(DONDE), "--ig-link-color-visited", "--ig-scrollbar-thumb-hover"].sort()).toEqual([...DEL_NAVEGADOR].sort());
});

it.each(Object.keys(DONDE).filter((variable) => !variable.startsWith("--ig-focus-ring")))("%s vale en un trozo de la página", async (variable) => {
  expect(await seVe(variable, {}, con(variable))).not.toBe(await seVe(variable, {}));
});

// Las que no dependen del tema llegan también a los trozos que tienen otro.
it.each(["--ig-link-color", "--ig-scrollbar-w", "--ig-focus-ring-width", "--ig-focus-ring-offset"])("%s vale en la página entera, también con otro tema dentro", async (variable) => {
  for (const value of ["no-preference", "more"]) {
    await cdp().send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-contrast", value }] });
    expect(await seVe(variable, con(variable)), value).not.toBe(await seVe(variable, {}));
  }
});

it("el anillo de foco se cambia entero", async () => {
  document.head.querySelector("style[data-prueba]")!.append(`:root, [data-theme] { --ig-focus-ring: 0 0 0 5px ${COLOR} }`);
  expect(await seVe("--ig-focus-ring", {})).toBe(`${COLOR} 0px 0px 0px 5px`);
});
