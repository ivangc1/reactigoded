import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Button } from "./Button";
import { IconButton } from "./IconButton";

const meta = {
  title: "Componentes/IconButton",
  component: IconButton,
  parameters: {
    docs: {
      description: {
        component:
          "Un botón con solo un icono: cuadrado, y del alto que tiene un `Button` de su talla. Lleva las mismas props, y `aria-label` es obligatorio: sin él, quien usa un lector de pantalla no sabe qué hace.",
      },
    },
  },
  argTypes: {
    asChild: { control: false },
    variant: {
      control: "select",
      options: ["brand", "secondary", "success", "warning", "danger", "info", "neutral"],
    },
    appearance: {
      control: "select",
      options: ["solid", "outline", "ghost", "link"],
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
    },
    loading: { control: "boolean" },
    disabled: { control: "boolean" },
  },
  args: {
    "aria-label": "Favorito",
    children: "★",
    variant: "brand",
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Variantes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
      <IconButton aria-label="Brand" variant="brand">★</IconButton>
      <IconButton aria-label="Secondary" variant="secondary">★</IconButton>
      <IconButton aria-label="Success" variant="success">✓</IconButton>
      <IconButton aria-label="Warning" variant="warning">!</IconButton>
      <IconButton aria-label="Danger" variant="danger">×</IconButton>
      <IconButton aria-label="Info" variant="info">i</IconButton>
      <IconButton aria-label="Neutral" variant="neutral">★</IconButton>
    </div>
  ),
};

export const Apariencias: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
      <IconButton aria-label="Solid" appearance="solid" variant="brand">
        ★
      </IconButton>
      <IconButton aria-label="Outline" appearance="outline" variant="brand">
        ★
      </IconButton>
      <IconButton aria-label="Ghost" appearance="ghost" variant="brand">
        ★
      </IconButton>
    </div>
  ),
};

/** Cada talla mide lo mismo que el `Button` de al lado. */
export const Tallas: Story = {
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
      {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <div key={size} style={{ display: "flex", gap: "0.25rem" }}>
          <IconButton aria-label={`Favorito, talla ${size}`} size={size}>★</IconButton>
          <Button size={size} appearance="outline">
            {size}
          </Button>
        </div>
      ))}
    </div>
  ),
};

export const Loading: Story = {
  args: { loading: true, "aria-label": "Guardando" },
};

export const Deshabilitado: Story = {
  args: { disabled: true, "aria-label": "Deshabilitado" },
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
    <div style={{ display: "grid", gap: "0.75rem", gridAutoFlow: "column" }}>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <IconButton aria-label="Brand solid" variant="brand">★</IconButton>
        <IconButton aria-label="Secondary solid" variant="secondary">★</IconButton>
        <IconButton aria-label="Success solid" variant="success">✓</IconButton>
        <IconButton aria-label="Warning solid" variant="warning">!</IconButton>
        <IconButton aria-label="Danger solid" variant="danger">×</IconButton>
        <IconButton aria-label="Info solid" variant="info">i</IconButton>
      </div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <IconButton aria-label="Brand outline" appearance="outline" variant="brand">
          ★
        </IconButton>
        <IconButton aria-label="Brand ghost" appearance="ghost" variant="brand">
          ★
        </IconButton>
        <IconButton aria-label="Loading state" loading variant="brand">
          ★
        </IconButton>
        <IconButton aria-label="Disabled state" disabled variant="brand">
          ★
        </IconButton>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll(".ig-btn-icon");
    await expect(buttons.length).toBeGreaterThanOrEqual(10);
  },
};
