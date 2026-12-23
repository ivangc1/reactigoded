import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { arbolDe } from "@/test/accesibilidad";
import { Sidebar } from "./Sidebar";
import { SidebarHeader } from "./SidebarHeader";
import { SidebarItem } from "./SidebarItem";
import { SidebarNav } from "./SidebarNav";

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
