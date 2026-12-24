import { useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import {
  Navbar,
  NavbarLogo,
  NavbarNav,
  NavbarLink,
  NavbarActions,
  NavbarMenuButton,
} from "./index";
import { Button } from "@/components/Button";

const meta = {
  title: "Componentes/Navbar",
  component: Navbar,
  subcomponents: { NavbarLogo, NavbarMenuButton, NavbarNav, NavbarLink, NavbarActions },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "La barra de arriba de la página (`<header>`), con `NavbarLogo`, `NavbarNav`, `NavbarLink` (`active` es donde estás), `NavbarActions` y `NavbarMenuButton`, que en una pantalla pequeña abre los enlaces.",
      },
    },
  },
  argTypes: {
    position: {
      control: { type: "inline-radio" },
      options: [undefined, "sticky", "fixed"],
    },
    glass: { control: "boolean" },
  },
} satisfies Meta<typeof Navbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "Por defecto",
  render: (args) => (
    <Navbar {...args}>
      <NavbarLogo href="#">
        <span style={{ fontWeight: 600 }}>reactigoded</span>
      </NavbarLogo>
      <NavbarNav>
        <NavbarLink href="#" active>
          Inicio
        </NavbarLink>
        <NavbarLink href="#">Componentes</NavbarLink>
        <NavbarLink href="#">Guías</NavbarLink>
      </NavbarNav>
      <NavbarActions>
        <Button appearance="ghost">Entrar</Button>
        <Button variant="brand">Crear cuenta</Button>
      </NavbarActions>
    </Navbar>
  ),
};

/** Hace aquí de `Link` de un router. */
const Link = ({ children, ...props }: ComponentProps<"a">) => <a {...props}>{children}</a>;

export const ConTuRouter: Story = {
  name: "Con tu router",
  parameters: {
    docs: {
      description: {
        story:
          "Con `asChild`, `NavbarLogo` y `NavbarLink` no pintan un enlace: visten el que llevan dentro. Así navega tu router, sin recargar la página.",
      },
    },
  },
  render: () => (
    <Navbar>
      <NavbarLogo asChild>
        <Link href="#">Acme</Link>
      </NavbarLogo>
      <NavbarNav>
        <NavbarLink asChild active>
          <Link href="#">Inicio</Link>
        </NavbarLink>
        <NavbarLink asChild>
          <Link href="#">Precios</Link>
        </NavbarLink>
      </NavbarNav>
    </Navbar>
  ),
};

export const Sticky: Story = {
  args: { position: "sticky" },
  render: (args) => (
    <div style={{ minHeight: "200vh" }}>
      <Navbar {...args}>
        <NavbarLogo>reactigoded</NavbarLogo>
        <NavbarNav>
          <NavbarLink href="#" active>
            Inicio
          </NavbarLink>
          <NavbarLink href="#">Productos</NavbarLink>
        </NavbarNav>
        <NavbarActions>
          <Button variant="brand">Sign Up</Button>
        </NavbarActions>
      </Navbar>
      <div style={{ padding: "2rem" }}>
        <p>Baja por la página: la barra se queda arriba.</p>
      </div>
    </div>
  ),
};

export const Glass: Story = {
  args: { glass: true, position: "sticky" },
  render: (args) => (
    <div
      // Un fondo con color, para que se vea el cristal.
      style={{
        minHeight: "100vh",
        backgroundImage:
          "radial-gradient(circle at 18% 14%, color-mix(in srgb, var(--ig-brand) 35%, transparent) 0%, transparent 36rem)," +
          "radial-gradient(circle at 82% 18%, color-mix(in srgb, var(--ig-secondary) 32%, transparent) 0%, transparent 38rem)," +
          "linear-gradient(180deg, var(--ig-bg-base), var(--ig-bg-sunken))",
      }}
    >
      <Navbar {...args}>
        <NavbarLogo>Brand</NavbarLogo>
        <NavbarNav>
          <NavbarLink href="#" active>
            Inicio
          </NavbarLink>
          <NavbarLink href="#">Sobre</NavbarLink>
        </NavbarNav>
        <NavbarActions>
          <Button appearance="ghost">Login</Button>
        </NavbarActions>
      </Navbar>
    </div>
  ),
};

export const EnUnaPantallaPequena: Story = {
  name: "En una pantalla pequeña",
  globals: { viewport: { value: "mobile2" } },
  parameters: {
    docs: {
      description: {
        story:
          "Por debajo de 48rem de ancho (768 px), `NavbarMenuButton` se ve y guarda los enlaces de `NavbarNav`, que salen bajo la barra mientras lleve `aria-expanded={true}`. Va justo delante de `NavbarNav`, para que el tabulador pase del botón a los enlaces.",
      },
    },
  },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <Navbar>
        <NavbarLogo href="#">Acme</NavbarLogo>
        <NavbarMenuButton
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => { setOpen(!open); }}
        />
        <NavbarNav id="menu" onClick={() => { setOpen(false); }}>
          <NavbarLink href="#" active>
            Inicio
          </NavbarLink>
          <NavbarLink href="#">Productos</NavbarLink>
          <NavbarLink href="#">Precios</NavbarLink>
        </NavbarNav>
        <NavbarActions>
          <Button size="sm">Entrar</Button>
        </NavbarActions>
      </Navbar>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Menú" }));
    await expect(canvas.getByRole("link", { name: "Precios" })).toBeVisible();
  },
};

export const AllStates: Story = {
  name: "Todos los estados",
  tags: ["!autodocs"],
  parameters: {
    layout: "fullscreen",
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
      },
    },
  },
  // Cada <Navbar> es <header> = landmark `banner`. Axe regla
  // landmark-no-duplicate-banner solo permite UN banner top-level por
  // documento. Para mostrar varios en el grid AllStates envolvemos
  // todos los Navbar en <section aria-label="..."> que los despromueve
  // a region landmark — patrón estándar para galerías de landmarks.
  render: () => (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <section aria-label="Demo Navbar default">
        <Navbar aria-label="Navbar default">
          <NavbarLogo href="#">
            <span style={{ fontWeight: 600 }}>Default</span>
          </NavbarLogo>
          <NavbarNav aria-label="Navegación default">
            <NavbarLink href="#" active>
              Inicio
            </NavbarLink>
            <NavbarLink href="#">Componentes</NavbarLink>
            <NavbarLink href="#">Docs</NavbarLink>
          </NavbarNav>
          <NavbarActions>
            <Button appearance="ghost">Login</Button>
            <Button variant="brand">Sign Up</Button>
          </NavbarActions>
        </Navbar>
      </section>
      <section aria-label="Demo Navbar sticky">
        <Navbar aria-label="Navbar sticky" position="sticky">
          <NavbarLogo href="#">
            <span style={{ fontWeight: 600 }}>Sticky</span>
          </NavbarLogo>
          <NavbarNav aria-label="Navegación sticky">
            <NavbarLink href="#" active>
              Inicio
            </NavbarLink>
            <NavbarLink href="#">Pricing</NavbarLink>
          </NavbarNav>
        </Navbar>
      </section>
      <section aria-label="Demo Navbar glass">
        <Navbar aria-label="Navbar glass + sticky" glass position="sticky">
          <NavbarLogo>
            <span style={{ fontWeight: 600 }}>Glass</span>
          </NavbarLogo>
          <NavbarNav aria-label="Navegación glass">
            <NavbarLink href="#">Solo brand</NavbarLink>
          </NavbarNav>
        </Navbar>
      </section>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const navbars = canvasElement.querySelectorAll(".ig-navbar");
    await expect(navbars.length).toBe(3);
  },
};
