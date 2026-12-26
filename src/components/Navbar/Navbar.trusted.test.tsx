import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render, screen, waitFor } from "@testing-library/react";
import { Button } from "@/components/Button";
import { Dialog, DialogContent, DialogHeader, DialogTrigger } from "@/components/Dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { letraDelNavegador } from "@/test/letra";
import { conReset } from "@/test/reset";
import { Navbar, NavbarActions, NavbarLink, NavbarLogo, NavbarMenuButton, NavbarNav } from "./index";

afterEach(async () => {
  document.documentElement.style.fontSize = "";
  conReset(true);
  await letraDelNavegador(16);
  await page.viewport(1280, 800);
});

const enlaces = ["Inicio", "Productos", "Precios", "Contacto"].map((texto) => (
  <NavbarLink key={texto} href={`#${texto}`}>
    {texto}
  </NavbarLink>
));

it("con la letra al 200 % la barra crece y nada se sale de ella", () => {
  render(
    <Navbar>
      <style>{"* { transition: none !important }"}</style>
      <NavbarLogo href="#inicio">Acme</NavbarLogo>
      <NavbarNav>{enlaces}</NavbarNav>
      <NavbarActions>
        <Button>Entrar</Button>
      </NavbarActions>
    </Navbar>,
  );
  const barra = screen.getByRole("banner");
  expect(barra.offsetHeight).toBe(64);

  document.documentElement.style.fontSize = "200%";
  const caja = barra.getBoundingClientRect();
  for (const parte of barra.querySelectorAll("a, button")) {
    const { top, bottom } = parte.getBoundingClientRect();
    expect(top).toBeGreaterThanOrEqual(caja.top);
    expect(bottom).toBeLessThanOrEqual(caja.bottom);
  }
});

it.each([800, 1100])("a %i px, los enlaces que no caben bajan de línea y nada se sale", async (ancho) => {
  await page.viewport(ancho, 800);
  render(
    <Navbar>
      <NavbarLogo href="#inicio">Acme</NavbarLogo>
      <NavbarNav>
        {Array.from({ length: 12 }, (_, i) => (
          <NavbarLink key={i} href={`#${String(i)}`}>Documentación</NavbarLink>
        ))}
      </NavbarNav>
      <NavbarActions>
        <Button>Entrar</Button>
        <Button>Registrarse</Button>
      </NavbarActions>
    </Navbar>,
  );
  const barra = screen.getByRole("banner");
  expect(barra.scrollWidth).toBe(barra.clientWidth);
  const { top, bottom } = barra.getBoundingClientRect();
  for (const parte of barra.querySelectorAll("a, button")) {
    const caja = parte.getBoundingClientRect();
    expect(caja.top).toBeGreaterThan(top);
    expect(caja.bottom).toBeLessThan(bottom);
  }
  const [entrar, registrarse] = screen.getAllByRole("button").map((el) => el.getBoundingClientRect().top);
  expect(entrar).toBe(registrarse);
});

describe.each([true, false])("un logo cuatro veces más ancho que alto (con reset.css: %s)", (reset) => {
  const imagen = (
    <img
      src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='100'%3E%3Crect width='400' height='100'/%3E%3C/svg%3E"
      alt="Logo"
    />
  );

  describe.each([
    ["suelta", imagen],
    ["en un `<picture>`", <picture key="p">{imagen}</picture>],
    ["que es un `<svg>`", <svg key="s" role="img" aria-label="Logo" width="8rem" height="2rem" viewBox="0 0 400 100" />],
  ])("la imagen, %s", (_, logo) => {
    /** Dónde quedan la imagen y el nombre en una pantalla de ese ancho y con esa letra. */
    async function mide(ancho: number, letra: number, nombre: string, enlaces = 0) {
      conReset(reset);
      await letraDelNavegador(letra);
      await page.viewport(ancho, 800);
      render(
        <Navbar>
          <NavbarLogo href="#inicio">
            {logo}
            <span>{nombre}</span>
          </NavbarLogo>
          <NavbarNav>
            {Array.from({ length: enlaces }, (__, i) => (
              <NavbarLink key={i} href={`#${String(i)}`}>{`Sección ${String(i)}`}</NavbarLink>
            ))}
          </NavbarNav>
          <NavbarMenuButton />
        </Navbar>,
      );
      const img = screen.getByRole("img", { name: "Logo" });
      if (img instanceof HTMLImageElement) await img.decode();
      return {
        imagen: img.getBoundingClientRect(),
        nombre: screen.getByText(nombre).getBoundingClientRect(),
        barra: screen.getByRole("banner"),
      };
    }

    it("en un móvil va al lado del nombre, aunque sea largo", async () => {
      const { imagen: img, nombre, barra } = await mide(360, 16, "Cooperativa de la ribera del Duero");
      expect([img.width, img.height]).toEqual([128, 32]);
      expect(nombre.left).toBeGreaterThan(img.right);
      expect(barra.scrollWidth).toBe(barra.clientWidth);
    });

    it.each([320, 375])("a %i px y con la letra al doble, el nombre va debajo y nada se sale", async (ancho) => {
      const { imagen: img, nombre, barra } = await mide(ancho, 32, "Marca");
      expect(img.height).toBe(64);
      expect(nombre.top).toBeGreaterThanOrEqual(img.bottom);
      expect(barra.scrollWidth).toBe(barra.clientWidth);
    });

    it("en una tableta con la barra llena no se encoge ni pisa los enlaces", async () => {
      const { imagen: img, nombre } = await mide(800, 16, "Marca", 8);
      expect([img.width, img.height]).toEqual([128, 32]);
      expect(nombre.left).toBeGreaterThan(img.right);
      expect(screen.getByText("Sección 0").getBoundingClientRect().left).toBeGreaterThan(nombre.right);
    });
  });
});

it("un NavbarLink sobre un botón abre un Menu, y está a la altura de los enlaces", async () => {
  render(
    <Navbar>
      <NavbarNav>
        <NavbarLink href="#precios">Precios</NavbarLink>
        <Menu>
          <MenuTrigger asChild>
            <NavbarLink asChild>
              <button type="button">Productos</button>
            </NavbarLink>
          </MenuTrigger>
          <MenuContent>
            <MenuItem href="#facturas">Facturas</MenuItem>
          </MenuContent>
        </Menu>
      </NavbarNav>
    </Navbar>,
  );
  const boton = screen.getByRole("button", { name: "Productos" });
  const [suyo, delEnlace] = [boton, screen.getByRole("link")].map((el) => el.getBoundingClientRect());
  expect([suyo?.top, suyo?.height]).toEqual([delEnlace?.top, delEnlace?.height]);

  boton.focus();
  await userEvent.keyboard("{Enter}");
  await waitFor(() => { expect(screen.getByRole("menuitem")).toHaveFocus(); });
  await userEvent.keyboard("{Escape}");
  await waitFor(() => { expect(boton).toHaveFocus(); });
});

it("con `fixed` queda por encima de lo que se queda pegado", () => {
  render(
    <>
      <Navbar position="fixed" />
      <div style={{ position: "sticky", top: 0, height: 64, zIndex: "var(--ig-z-sticky)" }} />
    </>,
  );
  expect(document.elementFromPoint(100, 10)).toBe(screen.getByRole("banner"));
});

function ConMenu({ position }: { position?: "sticky" | "fixed" | undefined }) {
  const [open, setOpen] = useState(false);
  return (
    <Navbar position={position}>
      <NavbarLogo href="#inicio">Acme</NavbarLogo>
      <NavbarMenuButton aria-expanded={open} aria-controls="menu" onClick={() => { setOpen(!open); }} />
      <NavbarNav id="menu">{enlaces}</NavbarNav>
    </Navbar>
  );
}

it.each([undefined, "sticky", "fixed"] as const)(
  "en una pantalla pequeña (%s), el botón saca los enlaces bajo la barra y los guarda",
  async (position) => {
    await page.viewport(375, 640);
    render(<ConMenu position={position} />);
    const boton = screen.getByRole("button", { name: "Menú", expanded: false });
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

    await userEvent.click(boton);
    const nav = screen.getByRole("navigation", { name: "Principal" }).getBoundingClientRect();
    const barra = screen.getByRole("banner").getBoundingClientRect();
    expect(nav.top).toBeCloseTo(barra.bottom, -1);
    expect(nav.width).toBe(barra.width);
    await userEvent.keyboard("{Tab}");
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveFocus();

    await userEvent.click(boton);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  },
);

it("sin botón de menú los enlaces siguen a la vista, y a 320 px nada se sale", async () => {
  await page.viewport(320, 640);
  render(
    <Navbar>
      <NavbarLogo href="#inicio">Acme</NavbarLogo>
      <NavbarNav>{enlaces}</NavbarNav>
      <NavbarActions>
        <Button>Entrar</Button>
        <Button>Crear una cuenta</Button>
      </NavbarActions>
    </Navbar>,
  );
  expect(screen.getAllByRole("link")).toHaveLength(5);
  const { scrollWidth, clientWidth } = screen.getByRole("banner");
  expect(scrollWidth).toBe(clientWidth);
  // El aire lo lleva la barra: el de los enlaces es para cuando van en fila con el logo.
  const [nav, inicio] = [screen.getByRole("navigation"), screen.getByRole("link", { name: "Inicio" })];
  expect(inicio.getBoundingClientRect().top).toBe(nav.getBoundingClientRect().top);
});

it("con `aria-haspopup={false}`, que es como no llevarlo, también los saca", async () => {
  await page.viewport(375, 640);
  render(
    <Navbar>
      <NavbarMenuButton aria-expanded aria-haspopup={false} />
      <NavbarNav>{enlaces}</NavbarNav>
    </Navbar>,
  );
  expect(screen.getByRole("navigation", { name: "Principal" })).toBeVisible();
});

it("dentro de un DialogTrigger dice si está abierto, y no saca los enlaces de la barra", async () => {
  await page.viewport(375, 640);
  render(
    <Navbar>
      <Dialog>
        <DialogTrigger asChild>
          <NavbarMenuButton />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>Secciones</DialogHeader>
        </DialogContent>
      </Dialog>
      <NavbarNav>{enlaces}</NavbarNav>
    </Navbar>,
  );
  const boton = screen.getByRole("button", { name: "Menú", expanded: false });
  await userEvent.click(boton);
  expect(boton).toHaveAttribute("aria-expanded", "true");
  expect(boton).toHaveAttribute("aria-controls", screen.getByRole("dialog").id);
  expect(document.querySelector(".ig-navbar-nav")).not.toBeVisible();
});
