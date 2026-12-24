/**
 * La muesca y la barra de gestos de un móvil: lo que llega al borde de la ventana
 * no deja nada debajo. Chrome dibuja en Android la página hasta el borde de abajo,
 * también la que no lo pide.
 */
import { afterEach, beforeEach, expect, it } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { cdp, page } from "vitest/browser";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/Dialog";
import { Navbar, NavbarLink, NavbarLogo, NavbarMenuButton, NavbarNav } from "@/components/Navbar";
import { Sidebar, SidebarFooter, SidebarItem, SidebarNav } from "@/components/Sidebar";
import { ToastProvider, useToast } from "@/components/Toast";

/** Lo que tapa el móvil por cada lado. Sin nada, vuelve a lo del equipo. */
const tapa = (insets: { top?: number; right?: number; bottom?: number; left?: number } = {}) =>
  cdp().send("Emulation.setSafeAreaInsetsOverride", { insets });

/** Los lados por los que se mete en lo que tapa el móvil. */
const tapados = (el: Element) => {
  const { top, right, bottom, left } = el.getBoundingClientRect();
  return Object.entries({
    top: top < 47,
    right: right > innerWidth - 44,
    bottom: bottom > innerHeight - 34,
    left: left < 59,
  }).flatMap(([lado, tapado]) => (tapado ? [lado] : []));
};

beforeEach(async () => {
  await page.viewport(844, 600);
  await tapa({ top: 47, right: 44, bottom: 34, left: 59 });
});

afterEach(async () => {
  await tapa();
  await page.viewport(1280, 800);
});

function Lanzador({ cuantos }: { cuantos: number }) {
  const { toast } = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        for (let i = 0; i < cuantos; i++) toast({ title: "Guardado" });
      }}
    >
      Lanzar
    </button>
  );
}

it.each(["top-right", "top-left", "top-center", "bottom-right", "bottom-left", "bottom-center"] as const)(
  "los toasts en %s, también si no caben todos",
  async (position) => {
    render(
      <ToastProvider position={position} defaultDuration={0}>
        <Lanzador cuantos={20} />
      </ToastProvider>,
    );
    act(() => {
      screen.getByRole("button", { name: "Lanzar" }).click();
    });
    await waitFor(() => {
      expect(document.querySelectorAll(".ig-toast")).toHaveLength(20);
    });
    const contenedor = document.querySelector(".ig-toast-container")!;
    expect(contenedor.scrollHeight).toBeGreaterThan(contenedor.clientHeight);
    expect(tapados(contenedor)).toEqual([]);
  },
);

it("un Dialog a pantalla completa: su fondo llega al borde, y lo que lleva dentro no", () => {
  render(
    <Dialog defaultOpen>
      <DialogContent size="full">
        <DialogHeader>
          <h2>Factura</h2>
        </DialogHeader>
        <DialogBody>Contenido</DialogBody>
        <DialogFooter>
          <button type="button">Guardar</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>,
  );
  const dialogo = screen.getByRole("dialog");
  const { top, bottom } = dialogo.getBoundingClientRect();
  expect([top, bottom]).toEqual([0, innerHeight]);
  expect([...dialogo.children].map(tapados).flat()).toEqual([]);
});

it("el pie de una Sidebar", () => {
  render(
    <Sidebar aria-label="Secciones">
      <SidebarNav>
        <SidebarItem href="#">Inicio</SidebarItem>
      </SidebarNav>
      <SidebarFooter>Ana Gil</SidebarFooter>
    </Sidebar>,
  );
  expect(screen.getByRole("complementary").getBoundingClientRect().bottom).toBe(innerHeight);
  expect(tapados(screen.getByText("Ana Gil"))).not.toContain("bottom");
});

it("los enlaces de una Navbar, abiertos en un móvil", async () => {
  await page.viewport(390, 600);
  render(
    <Navbar>
      <NavbarLogo>Acme</NavbarLogo>
      <NavbarMenuButton aria-expanded aria-controls="enlaces" />
      <NavbarNav id="enlaces" aria-label="Principal">
        {Array.from({ length: 30 }, (_, i) => (
          <NavbarLink key={i} href="#">
            {`Enlace ${String(i + 1)}`}
          </NavbarLink>
        ))}
      </NavbarNav>
    </Navbar>,
  );
  const enlaces = screen.getByRole("navigation");
  expect(enlaces.scrollHeight).toBeGreaterThan(enlaces.clientHeight);
  expect(tapados(enlaces)).not.toContain("bottom");
});
