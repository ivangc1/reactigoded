import type { ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Breadcrumb } from "./Breadcrumb";
import { BreadcrumbItem } from "./BreadcrumbItem";

const meta = {
  title: "Componentes/Breadcrumb",
  component: Breadcrumb,
  subcomponents: { BreadcrumbItem },
  parameters: {
    docs: {
      description: {
        component:
          "La ruta hasta la página en la que estás: un `<nav>` con la lista de los `BreadcrumbItem` que recibe. El separador lo pone él. El de la página en la que estás lleva `active` (`aria-current=\"page\"`), con `href` o sin él.",
      },
    },
  },
  argTypes: {
    separator: { control: "text" },
    "aria-label": { control: "text" },
  },
  args: { separator: "/", "aria-label": "Migas de pan" },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "Por defecto",
  render: (args) => (
    <Breadcrumb {...args}>
      <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
      <BreadcrumbItem href="/cat">Categoría</BreadcrumbItem>
      <BreadcrumbItem active>Página actual</BreadcrumbItem>
    </Breadcrumb>
  ),
};

export const SeparatorIcono: Story = {
  name: "Con otro separador",
  args: { separator: "›" },
  render: (args) => (
    <Breadcrumb {...args}>
      <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
      <BreadcrumbItem href="/blog">Blog</BreadcrumbItem>
      <BreadcrumbItem href="/blog/2026">2026</BreadcrumbItem>
      <BreadcrumbItem active>Mi artículo</BreadcrumbItem>
    </Breadcrumb>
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
          "Con `asChild`, `BreadcrumbItem` no pinta un enlace: viste el que lleva dentro. Así navega tu router, sin recargar la página.",
      },
    },
  },
  render: () => (
    <Breadcrumb>
      <BreadcrumbItem asChild>
        <Link href="/">Inicio</Link>
      </BreadcrumbItem>
      <BreadcrumbItem asChild active>
        <Link href="/facturas">Facturas</Link>
      </BreadcrumbItem>
    </Breadcrumb>
  ),
};

export const Corto: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
      <BreadcrumbItem active>Página</BreadcrumbItem>
    </Breadcrumb>
  ),
};

export const AllStates: Story = {
  name: "Todos los estados",
  tags: ["!autodocs"],
  parameters: {
    layout: "padded",
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
      },
    },
  },
  render: () => (
    // aria-label distinto por instancia para cumplir axe `landmark-unique`:
    // varios <nav> con el mismo aria-label (default "Migas de pan") los
    // marcaría como ambiguos para SR.
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <Breadcrumb aria-label="Migas: ruta corta">
        <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
        <BreadcrumbItem active>Actual</BreadcrumbItem>
      </Breadcrumb>
      <Breadcrumb aria-label="Migas: ruta media">
        <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
        <BreadcrumbItem href="/cat">Categoría</BreadcrumbItem>
        <BreadcrumbItem href="/cat/sub">Subcategoría</BreadcrumbItem>
        <BreadcrumbItem active>Producto</BreadcrumbItem>
      </Breadcrumb>
      <Breadcrumb aria-label="Migas: ruta larga" separator="›">
        <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
        <BreadcrumbItem href="/a">A</BreadcrumbItem>
        <BreadcrumbItem href="/a/b">B</BreadcrumbItem>
        <BreadcrumbItem href="/a/b/c">C</BreadcrumbItem>
        <BreadcrumbItem href="/a/b/c/d">D</BreadcrumbItem>
        <BreadcrumbItem active>Final</BreadcrumbItem>
      </Breadcrumb>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const navs = canvas.queryAllByRole("navigation");
    await expect(navs.length).toBe(3);
  },
};
