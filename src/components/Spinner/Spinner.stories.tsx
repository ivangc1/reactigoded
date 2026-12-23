import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Spinner } from "./Spinner";
import { MatrixGrid, type Variant } from "@/stories/_matrix";

const meta = {
  title: "Componentes/Spinner",
  component: Spinner,
  parameters: {
    docs: {
      description: {
        component:
          "Un aro que gira mientras algo carga. Lleva dentro un texto que no se ve, para que un lector de pantalla lo anuncie: «Cargando…», o el que pongas en `aria-label`.",
      },
    },
  },
  argTypes: {
    variant: {
      description: "Color del spinner.",
      control: "select",
      options: ["brand", "secondary", "success", "warning", "danger", "info"],
      table: { defaultValue: { summary: "brand" } },
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      table: { defaultValue: { summary: "md" } },
    },
    "aria-label": {
      description: "El texto que se oye.",
      control: "text",
      table: { defaultValue: { summary: "Cargando…" } },
    },
  },
  args: {
    variant: "brand",
    size: "md",
  },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Variantes: Story = {
  render: () => (
    <div className="ig-flex ig-items-center ig-gap-4">
      <Spinner variant="brand" />
      <Spinner variant="secondary" />
      <Spinner variant="success" />
      <Spinner variant="warning" />
      <Spinner variant="danger" />
      <Spinner variant="info" />
    </div>
  ),
};

export const Tallas: Story = {
  render: () => (
    <div className="ig-flex ig-items-center ig-gap-4">
      <Spinner size="xs" />
      <Spinner size="sm" />
      <Spinner size="md" />
      <Spinner size="lg" />
      <Spinner size="xl" />
    </div>
  ),
};

export const ConTuTexto: Story = {
  name: "Con tu texto",
  args: { "aria-label": "Procesando pago, espera un momento…" },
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
    <MatrixGrid
      renderRow={(v) => (
        <>
          <Spinner variant={v as Variant} size="xs" />
          <Spinner variant={v as Variant} size="sm" />
          <Spinner variant={v as Variant} size="md" />
          <Spinner variant={v as Variant} size="lg" />
          <Spinner variant={v as Variant} size="xl" />
        </>
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const spinners = canvas.queryAllByRole("status");
    await expect(spinners.length).toBe(30);
    // Un `<span>` sin `display: inline-block` se queda en 0 × 0.
    for (const s of spinners) {
      const rect = s.getBoundingClientRect();
      await expect(rect.width).toBeGreaterThan(0);
      await expect(rect.height).toBeGreaterThan(0);
    }
  },
};
