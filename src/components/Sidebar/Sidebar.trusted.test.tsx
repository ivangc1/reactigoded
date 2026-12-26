import { afterEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { CSSProperties } from "react";
import { render, screen } from "@testing-library/react";
import { arbolDe } from "@/test/accesibilidad";
import { letraDelNavegador } from "@/test/letra";
import { conReset } from "@/test/reset";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "./Sidebar";
import { SidebarDivider } from "./SidebarDivider";
import { SidebarFooter } from "./SidebarFooter";
import { SidebarHeader } from "./SidebarHeader";
import { SidebarItem } from "./SidebarItem";
import { SidebarNav } from "./SidebarNav";
import { SidebarToggle } from "./SidebarToggle";

afterEach(async () => {
  conReset(true);
  await letraDelNavegador(16);
  await page.viewport(1280, 800);
});

const Nuevos = ({ cuantos }: { cuantos: number }) => <b>{cuantos}</b>;

it("plegada, cada item se oye con todo lo que lleva dentro, aunque no se vea", async () => {
  render(
    <Sidebar defaultCollapsed>
      <SidebarNav>
        <SidebarItem href="#inicio" icon="⌂">Inicio</SidebarItem>
        <SidebarItem href="#pedidos" icon="P">Pedidos {12}</SidebarItem>
        <SidebarItem href="#clientes" icon="C">
          Clientes <Nuevos cuantos={3} />
        </SidebarItem>
        <SidebarItem asChild icon="F">
          <a href="#facturas">Facturas</a>
        </SidebarItem>
        <SidebarItem icon="S">
          Salir <span>ya</span>
        </SidebarItem>
      </SidebarNav>
    </Sidebar>,
  );
  const barra = screen.getByRole("complementary");
  const items = (await arbolDe(barra)).flatMap((nodo) => /^(link|button) "[^"]*"/.exec(nodo)?.[0] ?? []);
  expect(items).toEqual([
    'link "Inicio"',
    'link "Pedidos 12"',
    'link "Clientes 3"',
    'link "Facturas"',
    'button "Salir ya"',
  ]);

  for (const texto of barra.querySelectorAll(".ig-sidebar-text")) {
    const { width, height } = texto.getBoundingClientRect();
    expect([width, height]).toEqual([1, 1]);
  }
  expect(barra.scrollWidth).toBe(barra.clientWidth);
});

it("plegada, la cabecera enseña su icono, sea lo que sea, y nada más", () => {
  render(
    <Sidebar defaultCollapsed>
      <SidebarHeader icon={<span>◆</span>}>
        <a href="#inicio">Mi App</a>
      </SidebarHeader>
    </Sidebar>,
  );
  expect(screen.getByText("◆")).toBeVisible();
  // Escondido solo a la vista, este enlace recibiría el foco sin que se viera.
  expect(screen.getByText("Mi App")).not.toBeVisible();
});

it.each([
  ["abierta", "96px"],
  ["plegada", "31px"],
])("%s, un logo ancho cabe en la cabecera, también con un título largo", (estado, ancho) => {
  render(
    <Sidebar defaultCollapsed={estado === "plegada"}>
      <SidebarHeader icon={<svg data-testid="logo" width={96} height={24} viewBox="0 0 96 24" aria-hidden />}>
        Panel de administración de los pedidos
      </SidebarHeader>
    </Sidebar>,
  );
  expect(getComputedStyle(screen.getByTestId("logo")).width).toBe(ancho);
});

it.each([16, 24, 32])("plegada, el botón que la despliega cabe en ella, con la letra a %i px", async (letra) => {
  await letraDelNavegador(letra);
  render(
    <Sidebar defaultCollapsed>
      <SidebarFooter>
        <SidebarToggle />
      </SidebarFooter>
    </Sidebar>,
  );
  const barra = screen.getByRole("complementary").getBoundingClientRect();
  const boton = screen.getByRole("button");
  const { left, right, height } = boton.getBoundingClientRect();
  expect(boton.scrollWidth).toBeLessThanOrEqual(boton.clientWidth);
  expect([left - barra.left, barra.right - right]).toEqual([letra, letra + 1]);
  expect(height).toBeGreaterThan(2.3 * letra);
});

it("con la letra muy grande, en una ventana estrecha no mide más que su sitio", async () => {
  await letraDelNavegador(32);
  await page.viewport(400, 700);
  render(
    <div style={{ display: "flex" }}>
      <Sidebar />
      <main>Texto</main>
    </div>,
  );
  const barra = screen.getByRole("complementary");
  expect(barra.offsetWidth).toBe(barra.parentElement!.offsetWidth);
});

it.each([false, true])(
  "llena la ventana, y ni sube con la página ni se encoge (con una Navbar pegada: %s)",
  (conNavbar) => {
    render(
      <div style={(conNavbar ? { "--ig-sidebar-top": "var(--ig-navbar-h)" } : {}) as CSSProperties}>
        {conNavbar && <Navbar position="sticky" />}
        <div style={{ display: "flex" }}>
          <Sidebar />
          <main>
            <div style={{ width: 3000, height: 3000 }} />
          </main>
        </div>
      </div>,
    );
    window.scrollTo(0, 1500);
    const { top, bottom, width } = screen.getByRole("complementary").getBoundingClientRect();
    expect({ top, bottom, width }).toEqual({
      top: conNavbar ? 64 : 0,
      bottom: window.innerHeight,
      width: 280,
    });
  },
);

it("un item deshabilitado se ve igual y no se alcanza, sea botón o enlace", async () => {
  render(
    <Sidebar>
      <SidebarItem disabled>Informes</SidebarItem>
      <SidebarItem asChild disabled>
        <a href="#avisos">Avisos</a>
      </SidebarItem>
      <SidebarItem href="#ajustes">Ajustes</SidebarItem>
    </Sidebar>,
  );
  const [boton, enlace] = [screen.getByRole("button"), screen.getByRole("link", { name: "Avisos" })].map((item) => {
    const { opacity, color, cursor, pointerEvents } = getComputedStyle(item);
    return { opacity, color, cursor, pointerEvents };
  });
  expect(boton).toMatchObject({ opacity: "0.65", pointerEvents: "none" });
  expect(enlace).toEqual(boton);
  await userEvent.keyboard("{Tab}");
  expect(screen.getByRole("link", { name: "Ajustes" })).toHaveFocus();
});

it("la línea de SidebarDivider es la misma en un <hr>, con reset.css y sin él", () => {
  render(
    <>
      <SidebarDivider data-testid="linea" />
      <hr className="ig-sidebar-divider" data-testid="linea" />
    </>,
  );
  const lineas = () =>
    screen.getAllByTestId("linea").map((el) => {
      const { margin, borderTop } = getComputedStyle(el);
      return [el.offsetHeight, margin, borderTop];
    });
  const [linea] = lineas();
  expect(lineas()).toEqual([linea, linea]);
  conReset(false);
  expect(lineas()).toEqual([linea, linea]);
});

it("`--ig-secondary` es el color del item en el que estás", () => {
  render(
    <Sidebar style={{ "--ig-secondary": "rgb(1 2 3)" } as CSSProperties}>
      <SidebarItem href="#inicio" active>Inicio</SidebarItem>
      <SidebarItem href="#ventas">Ventas</SidebarItem>
    </Sidebar>,
  );
  const [inicio, ventas] = screen.getAllByRole("link").map((el) => getComputedStyle(el));
  expect(inicio?.color).toBe("rgb(1, 2, 3)");
  expect(inicio?.backgroundColor).toMatch(/0\.15\)$/);
  expect(ventas?.color).not.toBe("rgb(1, 2, 3)");
});
