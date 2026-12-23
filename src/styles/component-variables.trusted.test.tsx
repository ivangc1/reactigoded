/** «Un solo componente» (docs/DesignTokens.mdx): lo que se cambia hace efecto donde se ponga. */
import type { CSSProperties, ReactElement } from "react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Alert } from "@/components/Alert";
import { Avatar } from "@/components/Avatar";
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
import { fotografiar } from "@/test/foto";
import doc from "../../docs/DesignTokens.mdx?raw";

const seccion = doc.slice(doc.indexOf("### Un solo componente"), doc.indexOf("## Fondos y textos"));
const [, receta = ""] = /```css\n([^`]+)```/.exec(seccion) ?? [];
/** La primera columna de la tabla. */
const VARIABLES = [...seccion.matchAll(/^\| (`--ig-[^|]+) \|/gm)].flatMap(([, celda = ""]) => celda.match(/--ig-[\w-]+/g) ?? []);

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

/** Lo que se calcula de cada elemento de `pieza`, con sus pseudoelementos. */
const aspecto = (pieza: ReactElement, trozo?: CSSProperties) => {
  const { container, unmount } = render(<div style={trozo}>{pieza}</div>);
  const estilos = [...container.firstElementChild!.querySelectorAll("*")].flatMap((el) =>
    [null, "::before", "::after"].map((parte) => {
      const estilo = getComputedStyle(el, parte);
      const propiedades = [...estilo].filter((nombre) => !nombre.startsWith("--"));
      return `${el.className}${parte ?? ""} ${propiedades.map((nombre) => `${nombre}: ${estilo.getPropertyValue(nombre)}`).join("; ")}`;
    }),
  );
  unmount();
  return estilos;
};

const COLOR = "rgb(200, 0, 200)";
const valorPara = (variable: string) => {
  if (variable.endsWith("-ring")) return `0 0 0 5px ${COLOR}`;
  return /-(?:size|h|w|collapsed|top|padding)$/.test(variable) ? "37px" : COLOR;
};
const con = (variable: string, valor = valorPara(variable)) => ({ [variable]: valor }) as CSSProperties;

const raiz = document.documentElement;
beforeEach(() => {
  const quieto = document.head.appendChild(document.createElement("style"));
  quieto.dataset["prueba"] = "";
  quieto.textContent = "* { animation: none !important; transition: none !important }";
});
afterEach(() => {
  document.querySelector("style[data-prueba]")?.remove();
  raiz.removeAttribute("style");
});

it.each(VARIABLES.filter((variable) => !EN_FOTO.includes(variable)))("%s cambia un componente, un trozo de la página o la página entera", (variable) => {
  const Pieza = PIEZAS[/^--ig-([a-z]+)/.exec(variable)?.[1] ?? ""]!;
  const sin = aspecto(<Pieza />);
  expect.soft(aspecto(<Pieza style={con(variable)} />), "un componente").not.toEqual(sin);
  expect.soft(aspecto(<Pieza />, con(variable)), "un trozo").not.toEqual(sin);
  raiz.style.setProperty(variable, valorPara(variable));
  expect.soft(aspecto(<Pieza />), "la página").not.toEqual(sin);
});

it.each([
  ["la talla de Avatar", <Avatar key="a" initials="AR" size="lg" style={con("--ig-avatar-size")} />, "width", "37px"],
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
  const { tooltip: _, ...conEstilo } = PIEZAS;
  const todas = (props: Con) => (
    <>
      {[...Object.values(conEstilo), Pestañas].map((Pieza, i) => (
        <Pieza key={i} {...props} />
      ))}
    </>
  );
  // El anillo del foco, la sombra y lo que se hereda son los de la página.
  const suelta = {
    ...{ color: "black", accentColor: "auto", caretColor: "auto" },
    ...{ "--ig-focus-ring": "none", "--ig-shadow-sm": "none" },
  } as CSSProperties;
  const sin = aspecto(todas({}), suelta);
  const enCadaUno = aspecto(todas({ style: con(token, valor) }), suelta);
  raiz.style.setProperty(token, valor);
  expect(enCadaUno).toEqual(aspecto(todas({}), suelta));
  expect(enCadaUno).not.toEqual(sin);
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

it("la receta de la documentación llega a las partes de dentro", () => {
  render(
    <>
      <style>{receta}</style>
      <Stepper className="mis-pasos">
        <Step>Datos</Step>
        <Step>Pago</Step>
      </Stepper>
    </>,
  );
  const { backgroundColor, color } = getComputedStyle(screen.getAllByRole("img")[0]!);
  expect([backgroundColor, color]).toEqual(["rgb(253, 224, 71)", "rgb(0, 0, 0)"]);
});
