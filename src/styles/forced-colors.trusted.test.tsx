/**
 * Los componentes con colores forzados (alto contraste de Windows). El navegador
 * cambia los colores por los del sistema, quita las sombras y pinta una placa
 * detrás de cada texto. axe no mide nada de eso, y las stories no lo activan. El
 * foco se comprueba en `focus-ring.trusted.test.tsx`.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { Avatar, AvatarGroup } from "@/components/Avatar";
import { Badge } from "@/components/Badge";
import { Breadcrumb, BreadcrumbItem } from "@/components/Breadcrumb";
import { Button } from "@/components/Button";
import { Card, CardDivider } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Divider } from "@/components/Divider";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Tooltip } from "@/components/floating/Tooltip";
import { HelperText, Input } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Navbar, NavbarLink, NavbarNav } from "@/components/Navbar";
import { Pagination } from "@/components/Pagination";
import { Progress } from "@/components/Progress";
import { Radio } from "@/components/Radio";
import { Rating } from "@/components/Rating";
import { Sidebar, SidebarItem, SidebarNav } from "@/components/Sidebar";
import { Slider } from "@/components/Slider";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import { Textarea } from "@/components/Textarea";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { Toast } from "@/components/Toast";
import { apilar, contraste, contrasteDelTexto, contrasteDentro, delSistema, fondo } from "@/test/colores";
import { fotografiar } from "@/test/foto";

/** Emula las preferencias del sistema; con `""` vuelven a ser las reales. */
const emular = (forcedColors: string, colorScheme: string) =>
  cdp().send("Emulation.setEmulatedMedia", {
    features: [
      { name: "forced-colors", value: forcedColors },
      { name: "prefers-color-scheme", value: colorScheme },
    ],
  });

/** Los elementos de la página con texto propio. */
const conTexto = () =>
  [...document.body.querySelectorAll("*:not(style, script)")].filter((el) =>
    [...el.childNodes].some((nodo) => nodo.nodeType === Node.TEXT_NODE && nodo.textContent?.trim()),
  );

afterEach(() => emular("", ""));

it.each(["dark", "light"])("paleta %s: se leen los textos y se distinguen los estados", async (paleta) => {
  await emular("active", paleta);
  render(
    <>
      {/* Se mira el estado final, no el camino. */}
      <style>{"* { transition: none !important }"}</style>
      <Badge variant="brand">Nuevo</Badge>
      <Badge variant="success">Hecho</Badge>
      <Tooltip content="Envía el formulario">
        <Button>Enviar</Button>
      </Tooltip>
      <Button disabled>Borrar</Button>
      <Chip selectable selected variant="brand" onRemove={() => {}}>
        Filtro
      </Chip>
      <Pagination page={2} totalPages={3} onPageChange={() => {}} />
      <Stepper active={1}>
        <Step />
        <Step />
        <Step />
      </Stepper>
      <Tabs defaultValue="ficha" appearance="pills">
        <TabsList aria-label="Vistas">
          <TabsTrigger value="ficha">Ficha</TabsTrigger>
          <TabsTrigger value="tabla">Tabla</TabsTrigger>
        </TabsList>
      </Tabs>
      <Menu defaultOpen>
        <MenuTrigger>Orden</MenuTrigger>
        <MenuContent>
          <MenuItem checked>Por fecha</MenuItem>
          <MenuItem checked={false}>Por nombre</MenuItem>
        </MenuContent>
      </Menu>
      <Navbar>
        <NavbarNav>
          <NavbarLink href="#portada" active>
            Portada
          </NavbarLink>
          <a className="ig-navbar-link" href="#precios" aria-current="page">
            Precios
          </a>
        </NavbarNav>
      </Navbar>
      <Sidebar>
        <SidebarNav>
          <SidebarItem href="#inicio" active>
            Inicio
          </SidebarItem>
          <a className="ig-sidebar-item" href="#ajustes" aria-current="page">
            Ajustes
          </a>
        </SidebarNav>
      </Sidebar>
      <Progress value={40} variant="success" aria-label="Carga" />
      <Checkbox defaultChecked variant="success" aria-label="Acepto" />
      <Switch aria-label="Avisos" />
      <Switch defaultChecked aria-label="Sonido" />
      <Slider aria-label="Volumen" />
      <Avatar initials="AR" status="offline" />
      <AvatarGroup>
        <Avatar initials="LG" />
      </AvatarGroup>
      <Card elevated />
    </>,
  );
  await userEvent.hover(screen.getByRole("button", { name: "Enviar" }));
  await screen.findByText("Envía el formulario", { selector: ".ig-tooltip *" });

  const textos = conTexto();
  const ilegibles = textos.filter((el) => contrasteDelTexto(el) < 4.5);
  expect(textos.length).toBeGreaterThan(20);
  expect(ilegibles.map((el) => `${el.className}: ${el.textContent}`)).toEqual([]);

  // Lo elegido o actual va con el relleno que el sistema usa para eso.
  const elegidos = document.querySelectorAll(
    '[aria-current="page"], [aria-current="step"], [aria-selected="true"], [aria-pressed="true"], [role="menuitemradio"][aria-checked="true"]',
  );
  expect(elegidos).toHaveLength(9);
  for (const el of elegidos) {
    expect.soft(fondo(el), el.className).toEqual(apilar([delSistema("Highlight")]));
  }

  // Lo que se dibuja con un fondo se distingue del que tiene debajo.
  const barra = document.querySelector(".ig-progress-bar")!;
  expect.soft(contraste(fondo(barra), fondo(barra.parentElement!)), "barra").toBeGreaterThan(3);
  const marca = document.querySelector(".ig-checkbox-mark")!;
  const visto = getComputedStyle(marca, "::after").borderBottomColor;
  expect.soft(contrasteDentro(marca, visto), "casilla marcada").toBeGreaterThan(3);
  for (const pista of document.querySelectorAll(".ig-switch-track")) {
    const boton = getComputedStyle(pista, "::after").backgroundColor;
    expect.soft(contrasteDentro(pista, boton), "interruptor").toBeGreaterThan(3);
  }

  // Lo que solo se separaba del fondo por su color o su sombra lleva un borde.
  const conBorde = document.querySelectorAll(
    ".ig-avatar, .ig-avatar-status-offline, .ig-card-elevated",
  );
  expect(conBorde).toHaveLength(4);
  for (const el of conBorde) {
    const { borderTopColor, borderTopStyle } = getComputedStyle(el);
    expect.soft([borderTopStyle, borderTopColor], el.className).toEqual(["solid", delSistema("CanvasText")]);
  }
});

it("un campo con error lleva una línea más, y con el foco solo su anillo", async () => {
  await emular("active", "light");
  const campos = (conError?: true) => (
    <>
      <style>{"* { transition: none !important }"}</style>
      <Input aria-label="Nombre" aria-invalid={conError} />
      <Textarea aria-label="Notas" aria-invalid={conError} />
      <NativeSelect aria-label="País" aria-invalid={conError} />
      <Checkbox aria-label="Acepto" aria-invalid={conError} />
      <Switch aria-label="Avisos" aria-invalid={conError} />
      <div role="radiogroup" aria-label="Plan" aria-invalid={conError}>
        <Radio aria-label="Gratis" />
      </div>
      <Rating aria-label="Nota" aria-invalid={conError} />
    </>
  );
  const lineas = () =>
    [
      ...document.querySelectorAll(
        ".ig-input, .ig-textarea, .ig-native-select, .ig-checkbox-mark, .ig-switch-track, .ig-radio-mark, .ig-rating",
      ),
    ].map((el) => getComputedStyle(el).outlineStyle);
  const { rerender } = render(campos());
  expect(lineas()).toEqual(Array<string>(7).fill("none"));
  rerender(campos(true));
  expect(lineas()).toEqual(Array<string>(7).fill("solid"));

  const nombre = screen.getByRole("textbox", { name: "Nombre" });
  await userEvent.click(nombre);
  expect(getComputedStyle(nombre).outlineWidth).toBe("3px");
});

it("los separadores se ven, también en una tarjeta de cristal o de color", async () => {
  await emular("active", "dark");
  render(
    <>
      <Divider />
      <Card glass><Divider /></Card>
      <Card variant="brand" appearance="soft"><CardDivider /></Card>
    </>,
  );
  // Los dos primeros son un borde; el de la tarjeta, un fondo.
  const [suelto, enCristal, deTarjeta] = screen.getAllByRole("separator").map((el) => getComputedStyle(el));
  expect([suelto?.borderTopColor, enCristal?.borderTopColor, deTarjeta?.backgroundColor]).toEqual(
    Array(3).fill(delSistema("CanvasText")),
  );
});

it("el gris del sistema queda para lo deshabilitado y los textos de ejemplo", async () => {
  await emular("active", "dark");
  render(
    <>
      <HelperText>Tal como sale en el DNI</HelperText>
      <Breadcrumb>
        <BreadcrumbItem href="#inicio">Inicio</BreadcrumbItem>
        <BreadcrumbItem active>Alta</BreadcrumbItem>
      </Breadcrumb>
      <Tabs defaultValue="ficha">
        <TabsList aria-label="Vistas">
          <TabsTrigger value="ficha">Ficha</TabsTrigger>
          <TabsTrigger value="tabla">Tabla</TabsTrigger>
        </TabsList>
      </Tabs>
      <Timeline>
        <TimelineItem date="15 nov" title="Alta" />
      </Timeline>
      <Toast title="Guardado" onDismiss={() => {}}>
        Ya está
      </Toast>
      <Input aria-label="Nombre" placeholder="Ana" />
      <Input aria-label="Apellido" defaultValue="Ruiz" disabled />
      <div className="deshabilitados">
        <Button asChild disabled><a href="#pago">Pagar</a></Button>
        <Chip selectable disabled>Filtro</Chip>
        <Chip selectable disabled onRemove={() => {}}>Etiqueta</Chip>
        <button className="ig-pagination-item" disabled>2</button>
        <button className="ig-btn ig-btn-outline" disabled>Plegar</button>
        <Checkbox aria-label="Acepto" disabled />
        <Radio aria-label="Sí" disabled />
        <Switch aria-label="Avisos" disabled />
        <Slider aria-label="Volumen" disabled />
      </div>
    </>,
  );
  const gris = delSistema("GrayText");
  // La barra que separa las migas es un adorno.
  const textos = conTexto().filter((el) => el.ariaHidden !== "true" && !el.closest(".deshabilitados"));
  expect(textos.length).toBeGreaterThan(8);
  expect(textos.filter((el) => getComputedStyle(el).color === gris).map((el) => el.className)).toEqual([]);
  const [libre, deshabilitado] = [screen.getByLabelText("Nombre"), screen.getByLabelText("Apellido")];
  expect(getComputedStyle(libre, "::placeholder").color).toBe(gris);
  expect(getComputedStyle(libre).borderTopColor).toBe(delSistema("CanvasText"));
  expect(getComputedStyle(deshabilitado).color).toBe(gris);
  expect(getComputedStyle(deshabilitado).borderTopColor).toBe(gris);

  const controles = document.querySelectorAll(
    ".deshabilitados :is(a, button, .ig-chip, .ig-checkbox-mark, .ig-radio-mark, .ig-switch-track)",
  );
  expect([...controles].map((el) => getComputedStyle(el).borderTopColor)).toEqual(Array(10).fill(gris));
  for (const el of document.querySelectorAll(".deshabilitados :is(a, button)")) {
    expect.soft(getComputedStyle(el).color, el.className).toBe(gris);
  }
  const tirador = getComputedStyle(document.querySelector(".ig-switch-track")!, "::after");
  expect(tirador.backgroundColor).toBe(gris);
});

it.each([
  ["CanvasText", "LinkText", false],
  ["GrayText", "GrayText", true],
])("Slider: el borde de la barra en `%s` y el tirador en `%s` (disabled: %s)", async (borde, tirador, disabled) => {
  await emular("active", "light");
  render(<Slider aria-label="Volumen" defaultValue={0} disabled={disabled} />);
  const slider = screen.getByRole("slider");
  const { width, height } = slider.getBoundingClientRect();
  const color = await fotografiar(slider);
  const filas = (x: number, nombre: string) => {
    const buscado = apilar([delSistema(nombre)]).join();
    return Array.from({ length: height }, (_, y) => y).filter((y) => color(x, y).join() === buscado);
  };
  expect(filas(Math.round(width * 0.75), borde)).toEqual([9, 14]);
  // Centrado: 18 px, con 2 de borde del color del fondo.
  expect(filas(9, tirador)).toEqual(expect.arrayContaining([6, 11, 12, 17]));
  expect(filas(9, "Canvas")).toEqual(expect.arrayContaining([3, 4, 19, 20]));
});
