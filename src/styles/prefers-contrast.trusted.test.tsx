/**
 * Los componentes con `prefers-contrast: more`: el usuario pide más contraste y
 * los bordes engordan a 2 px. Ni las stories ni axe activan ese modo.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { Accordion, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Alert } from "@/components/Alert";
import { Badge } from "@/components/Badge";
import { Breadcrumb, BreadcrumbItem } from "@/components/Breadcrumb";
import { Button, IconButton } from "@/components/Button";
import { Card, CardDivider, CardFooter, CardHeader } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Dialog, DialogContent } from "@/components/Dialog";
import { Divider } from "@/components/Divider";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Input, InputAddon, InputGroup } from "@/components/Input";
import { Navbar } from "@/components/Navbar";
import { NativeSelect } from "@/components/NativeSelect";
import { Progress } from "@/components/Progress";
import { Radio } from "@/components/Radio";
import { Switch } from "@/components/Switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import { Textarea } from "@/components/Textarea";
import { Toast } from "@/components/Toast";
import { contrasteDentro, delSistema } from "@/test/colores";

/** Emula las preferencias del sistema; con `""` vuelven a ser las reales. */
const emular = (contraste: string, forcedColors: string) =>
  cdp().send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-contrast", value: contraste },
      { name: "forced-colors", value: forcedColors },
    ],
  });

const VARIANTES = ["brand", "secondary", "success", "warning", "danger", "info"] as const;

/** Se mira el estado final, no el camino. */
const sinTransiciones = <style>{"* { animation: none !important; transition: none !important }"}</style>;

const borde = (el: Element) => getComputedStyle(el).borderWidth;

/** El color de cada lado, en el orden de `border-width`. */
const colores = (el: Element) =>
  ["top", "right", "bottom", "left"].map((lado) => getComputedStyle(el).getPropertyValue(`border-${lado}-color`));

afterEach(async () => {
  delete document.documentElement.dataset["theme"];
  await emular("", "");
});

it.each(["dark", "light"])("tema %s: los bordes son de 2 px y se distinguen de lo que los rodea", async (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <>
      {sinTransiciones}
      {VARIANTES.map((variant) => (
        <div key={variant}>
          <Button variant={variant}>Relleno</Button>
          <Button variant={variant} appearance="ghost">
            Discreto
          </Button>
          <Button variant={variant} appearance="outline" data-propio="">
            Contorno
          </Button>
          <Card variant={variant} data-propio="" data-izquierdo="" />
          <Card variant={variant} appearance="soft" data-propio="" />
          <Alert variant={variant} data-propio="" data-izquierdo="" />
          <Toast variant={variant} data-propio="" data-izquierdo="" />
        </div>
      ))}
      <Button loading>Enviando</Button>
      <button type="button" className="ig-btn ig-btn-outline">
        Neutro
      </button>
      <Input aria-label="Nombre" />
      <Input aria-label="Correo" state="invalid" data-propio="" />
      <Input aria-label="Alias" state="valid" data-propio="" />
      <InputGroup>
        <Input aria-label="Precio" />
        <InputAddon>€</InputAddon>
      </InputGroup>
      <Textarea aria-label="Notas" />
      <Textarea aria-label="Motivo" state="invalid" data-propio="" />
      <NativeSelect aria-label="País" />
      <NativeSelect aria-label="Ciudad" state="valid" data-propio="" />
      <Card />
      <Card elevated />
      <Card glass />
      <Toast />
      <Checkbox aria-label="Acepto" />
      <Radio aria-label="Sí" />
      <Switch aria-label="Avisos" />
      <Menu defaultOpen>
        <MenuTrigger>Orden</MenuTrigger>
        <MenuContent>
          <MenuItem>Por fecha</MenuItem>
        </MenuContent>
      </Menu>
      {/* Lo que rodea al diálogo es su velo, que no es su padre. */}
      <div style={{ backgroundColor: "rgb(0 0 0 / 0.5)" }}>
        <Dialog defaultOpen>
          <DialogContent aria-label="Ajustes" />
        </Dialog>
      </div>
    </>,
  );
  // El borde que ya dice algo (el estado de un campo, la variante) no cambia de color.
  const propios = [...document.querySelectorAll("[data-propio]")];
  const izquierdos = propios.map((el) => colores(el)[3]);
  await emular("more", "none");
  expect(propios.map((el) => colores(el)[3])).toEqual(izquierdos);

  const conBorde = document.querySelectorAll(
    ".ig-btn, .ig-card, .ig-alert, .ig-toast, .ig-input, .ig-textarea, .ig-native-select, .ig-checkbox-mark, .ig-radio-mark, .ig-switch-track, .ig-menu-content, .ig-dialog",
  );
  expect(conBorde).toHaveLength(62);
  for (const el of conBorde) {
    const nombre = el.className;
    const conIzquierdo = el.matches("[data-izquierdo], .ig-toast");
    expect.soft(borde(el), nombre).toBe(conIzquierdo ? "2px 2px 2px 4px" : "2px");
    const contrastes = colores(el).map((color) => contrasteDentro(el.parentElement!, color));
    expect.soft(Math.min(...contrastes), nombre).toBeGreaterThanOrEqual(3);
  }
  // El borde de un campo sin estado toma el color de su texto.
  for (const el of document.querySelectorAll(
    ":is(.ig-input, .ig-textarea, .ig-native-select, .ig-checkbox-mark, .ig-radio-mark):not([data-propio])",
  )) {
    expect.soft(colores(el)[0], el.className).toBe(getComputedStyle(el).color);
  }
  // El prefijo o sufijo de un campo no lleva el lado que comparten.
  expect(borde(screen.getByText("€"))).toBe("2px 2px 2px 0px");
});

it("todos los bordes salen de `--ig-border-width`, y lo que va en fila sigue midiendo lo mismo", async () => {
  render(
    <>
      {sinTransiciones}
      <InputGroup>
        <Input aria-label="Precio" />
        <InputAddon>€</InputAddon>
        <Button>Pagar</Button>
        <IconButton aria-label="Vaciar">×</IconButton>
      </InputGroup>
      <Card elevated>
        <CardHeader>Pedido</CardHeader>
        <CardDivider />
        <CardFooter>Total</CardFooter>
      </Card>
      <Accordion><AccordionItem value="uno"><AccordionTrigger>Uno</AccordionTrigger></AccordionItem></Accordion>
      <Chip>Uno</Chip>
      <Divider />
      <Navbar />
      <p className="ig-border">Con una clase suelta</p>
    </>,
  );
  const grosor = (selector: string, lado: string) => getComputedStyle(document.querySelector(selector)!).getPropertyValue(lado);
  const grosores = () => [
    grosor(".ig-input", "border-top-width"),
    grosor(".ig-btn", "border-top-width"),
    grosor(".ig-card-header", "border-bottom-width"),
    grosor(".ig-card-divider", "height"),
    grosor(".ig-accordion", "border-top-width"),
    grosor(".ig-chip", "border-top-width"),
    grosor(".ig-divider", "border-top-width"),
    grosor(".ig-navbar", "border-bottom-width"),
    grosor("p.ig-border", "border-top-width"),
  ];
  const altos = () => new Set([...document.querySelector(".ig-input-group")!.children].map((el) => el.getBoundingClientRect().height));
  expect(grosores()).toEqual(Array(9).fill("1px"));
  expect(altos()).toEqual(new Set([39]));
  // La sombra ya separa la tarjeta.
  expect(grosor(".ig-card", "border-top-width")).toBe("0px");
  await emular("more", "none");
  expect(grosores()).toEqual(Array(9).fill("2px"));
  expect(altos()).toEqual(new Set([41]));
  expect(grosor(".ig-card", "border-top-width")).toBe("2px");
  document.documentElement.style.setProperty("--ig-border-width", "3px");
  expect(grosores()).toEqual(Array(9).fill("3px"));
  expect(altos()).toEqual(new Set([43]));
  document.documentElement.removeAttribute("style");
});

it("el borde de un botón neutro no se apaga con el puntero encima", async () => {
  await emular("more", "none");
  render(
    <>
      {sinTransiciones}
      <button type="button" className="ig-btn ig-btn-outline">
        Neutro
      </button>
    </>,
  );
  const neutro = screen.getByRole("button");
  await userEvent.hover(neutro);
  expect(neutro.matches(":hover")).toBe(true);
  expect(contrasteDentro(neutro.parentElement!, colores(neutro)[0]!)).toBeGreaterThanOrEqual(3);
});

it("lo que no se distingue por un borde también se marca más", async () => {
  await emular("more", "none");
  render(
    <>
      {sinTransiciones}
      <a href="#ayuda">Ayuda</a>
      <Button appearance="link">Deshacer</Button>
      {(["horizontal", "vertical"] as const).map((orientation) => (
        <Tabs key={orientation} defaultValue="ficha" orientation={orientation}>
          <TabsList aria-label={orientation}>
            <TabsTrigger value="ficha">Ficha</TabsTrigger>
          </TabsList>
        </Tabs>
      ))}
      <Badge>Nuevo</Badge>
      <Progress value={40} aria-label="Carga" />
    </>,
  );
  expect(getComputedStyle(screen.getByRole("link")).textDecorationLine).toBe("underline");
  const enlace = screen.getByRole("button", { name: "Deshacer" });
  expect(getComputedStyle(enlace).textDecorationLine).toBe("underline");
  expect(borde(enlace)).toBe("0px");
  expect(screen.getAllByRole("tab").map((tab) => getComputedStyle(tab).borderWidth)).toEqual(["0px 0px 3px", "0px 3px 0px 0px"]);
  expect(borde(screen.getByText("Nuevo"))).toBe("2px");
  const barra = getComputedStyle(screen.getByRole("progressbar"));
  expect([barra.outlineWidth, barra.outlineColor]).toEqual(["2px", barra.color]);
});

it("subraya los enlaces del DS, y los de la página los decide la página", async () => {
  await emular("more", "none");
  render(
    <>
      {sinTransiciones}
      <style>{".mio { text-decoration: none }"}</style>
      <a href="#mio" className="mio">
        Mío
      </a>
      <Breadcrumb>
        <BreadcrumbItem href="#inicio">Inicio</BreadcrumbItem>
      </Breadcrumb>
      <Card asChild>
        <a href="#ficha">Ficha</a>
      </Card>
    </>,
  );
  const subrayado = (name: string) => getComputedStyle(screen.getByRole("link", { name })).textDecorationLine;
  expect(["Mío", "Inicio", "Ficha"].map(subrayado)).toEqual(["none", "underline", "none"]);
});

/** Lo que recibe el foco del teclado, con el anillo por fuera y por dentro. */
const enfocables = (
  <>
    {sinTransiciones}
    <Button>Enviar</Button>
    <Input aria-label="Nombre" />
    <Input aria-label="Correo" state="invalid" />
    <Input aria-label="Alias" state="valid" />
    <Textarea aria-label="Motivo" state="invalid" />
    <NativeSelect aria-label="Ciudad" state="valid" />
    <Accordion>
      <AccordionItem value="envio">
        <AccordionTrigger>Envío</AccordionTrigger>
      </AccordionItem>
    </Accordion>
  </>
);

it("el anillo de foco pasa de 2 a 3 px", async () => {
  await emular("more", "none");
  render(enfocables);
  const anillos = [];
  for (let i = 0; i < 7; i++) {
    await userEvent.tab();
    const { boxShadow, outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(document.activeElement!);
    // Por fuera, dos sombras: la separación (2 px) y el tono.
    const extensiones = [...boxShadow.matchAll(/(\d+)px(?=,|$)/g)].map((m) => Number(m[1]));
    anillos.push([...extensiones, ...(outlineStyle === "none" ? [] : [`${outlineWidth} ${outlineOffset}`])]);
  }
  expect(anillos).toEqual([
    [2, 5, "3px 2px"], // Button, que lleva también el contorno
    ...Array.from({ length: 5 }, () => [2, 5]), // los campos
    ["3px -3px"], // la cabecera de Accordion, por dentro
  ]);
});

it("las sombras pasan a ser una línea, también en una zona con otro tema", async () => {
  await emular("more", "none");
  document.documentElement.dataset["theme"] = "dark";
  render(
    <>
      {sinTransiciones}
      <Card elevated data-sombra="" />
      <Toast data-sombra="" />
      <div data-theme="light">
        <Card elevated data-sombra="" />
      </div>
      <Menu defaultOpen>
        <MenuTrigger>Orden</MenuTrigger>
        <MenuContent data-sombra="">
          <MenuItem>Por fecha</MenuItem>
        </MenuContent>
      </Menu>
      <Dialog defaultOpen>
        <DialogContent aria-label="Ajustes" data-sombra="">
          <Button>Guardar</Button>
        </DialogContent>
      </Dialog>
    </>,
  );
  const sombras = [...document.querySelectorAll("[data-sombra]")].map((el) => getComputedStyle(el).boxShadow);
  expect(sombras).toHaveLength(5);
  // Color, desplazamiento, difuminado y extensión.
  for (const sombra of sombras) expect(sombra).toMatch(/^rgb\([^)]*\) 0px [1-9]px 0px 0px$/);
});

it("con colores forzados a la vez (el alto contraste de Windows) mandan los forzados", async () => {
  await emular("more", "active");
  render(
    <>
      {enfocables}
      <Button disabled>Borrar</Button>
      <Card elevated data-testid="elevada" />
      <CardDivider />
    </>,
  );
  await userEvent.tab();
  expect(getComputedStyle(document.activeElement!).outline).toBe(`3px solid ${delSistema("Highlight")}`);
  expect(colores(screen.getByRole("button", { name: "Borrar" }))[0]).toBe(delSistema("GrayText"));
  // Sin sombras, la card elevada se separa con su borde.
  expect(colores(screen.getByTestId("elevada"))).toEqual(Array(4).fill(delSistema("CanvasText")));
  // Las líneas que se dibujan con un fondo se siguen viendo.
  const separador = screen.getByRole("separator");
  expect(contrasteDentro(separador.parentElement!, getComputedStyle(separador).backgroundColor)).toBeGreaterThan(3);
});
