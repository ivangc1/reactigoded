/**
 * Los componentes con colores forzados (alto contraste de Windows). El navegador
 * cambia los colores por los del sistema, quita las sombras y pinta una placa
 * detrás de cada texto. axe no mide nada de eso, y las stories no lo activan. El
 * foco se comprueba en `focus-ring.trusted.test.tsx`.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Tooltip } from "@/components/floating/Tooltip";
import { Navbar, NavbarLink, NavbarNav } from "@/components/Navbar";
import { Pagination } from "@/components/Pagination";
import { Progress } from "@/components/Progress";
import { Sidebar, SidebarItem, SidebarNav } from "@/components/Sidebar";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import { contraste, contrasteDelTexto, contrasteDentro, delSistema, fondo } from "@/test/colores";

/** Emula las preferencias del sistema; con `""` vuelven a ser las reales. */
const emular = (forcedColors: string, colorScheme: string) =>
  cdp().send("Emulation.setEmulatedMedia", {
    features: [
      { name: "forced-colors", value: forcedColors },
      { name: "prefers-color-scheme", value: colorScheme },
    ],
  });

afterEach(() => emular("", ""));

it.each(["dark", "light"])("paleta %s: se leen los textos y se distinguen los estados", async (paleta) => {
  await emular("active", paleta);
  render(
    <>
      {/* Se mira el estado final, no el camino. */}
      <style>{"* { transition: none !important }"}</style>
      <Badge variant="brand">Nuevo</Badge>
      <Badge variant="success">Hecho</Badge>
      <Tooltip text="Envía el formulario">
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
      <Tabs defaultValue="ficha" pills>
        <TabsList aria-label="Vistas">
          <TabsTrigger value="ficha">Ficha</TabsTrigger>
          <TabsTrigger value="tabla">Tabla</TabsTrigger>
        </TabsList>
      </Tabs>
      <Menu defaultOpen>
        <MenuTrigger>Orden</MenuTrigger>
        <MenuContent>
          <MenuItem active>Por fecha</MenuItem>
          <MenuItem active={false}>Por nombre</MenuItem>
        </MenuContent>
      </Menu>
      <Navbar>
        <NavbarNav>
          <NavbarLink href="#portada" active>
            Portada
          </NavbarLink>
        </NavbarNav>
      </Navbar>
      <Sidebar>
        <SidebarNav>
          <SidebarItem href="#inicio" active>
            Inicio
          </SidebarItem>
        </SidebarNav>
      </Sidebar>
      <Progress value={40} variant="success" aria-label="Carga" />
      <Checkbox defaultChecked variant="success" aria-label="Acepto" />
      <Switch aria-label="Avisos" />
      <Switch defaultChecked aria-label="Sonido" />
    </>,
  );
  await userEvent.hover(screen.getByRole("button", { name: "Enviar" }));
  await screen.findByText("Envía el formulario", { selector: ".ig-tooltip *" });

  const conTexto = [...document.body.querySelectorAll("*:not(style, script)")].filter((el) =>
    [...el.childNodes].some((nodo) => nodo.nodeType === Node.TEXT_NODE && nodo.textContent?.trim()),
  );
  const ilegibles = conTexto.filter((el) => contrasteDelTexto(el) < 4.5);
  expect(conTexto.length).toBeGreaterThan(20);
  expect(ilegibles.map((el) => `${el.className}: ${el.textContent}`)).toEqual([]);

  // Lo elegido o actual va con el relleno que el sistema usa para eso.
  const elegidos = document.querySelectorAll(
    '[aria-current="page"], [aria-current="step"], [aria-selected="true"], [aria-pressed="true"], [role="menuitemradio"][aria-checked="true"]',
  );
  expect(elegidos).toHaveLength(7);
  for (const el of elegidos) {
    expect.soft(getComputedStyle(el).backgroundColor, el.className).toBe(delSistema("Highlight"));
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
});
