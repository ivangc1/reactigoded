import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Divider } from "./Divider";

const meta = {
  title: "Componentes/Divider",
  component: Divider,
  parameters: {
    docs: {
      description: {
        component:
          "Línea que separa: horizontal (`<hr>`) o vertical (`<span role=\"separator\">`). Con `children`, lleva un texto en medio.",
      },
    },
  },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    dashed: { control: "boolean" },
    variant: {
      control: "select",
      options: [
        "neutral",
        "brand",
        "secondary",
        "success",
        "warning",
        "danger",
        "info",
      ],
    },
  },
  args: { variant: "neutral", dashed: false },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Variantes: Story = {
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      {(
        ["neutral", "brand", "secondary", "success", "warning", "danger", "info"] as const
      ).map((v) => (
        <div key={v}>
          <span className="ig-text-xs ig-font-semibold ig-tracking-wider ig-uppercase ig-text-muted">{v}</span>
          <Divider variant={v} />
        </div>
      ))}
    </div>
  ),
};

export const Discontinuo: Story = {
  args: { dashed: true },
};

export const Vertical: Story = {
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3" style={{ height: "3.75rem" }}>
      <span>Izquierda</span>
      <Divider orientation="vertical" />
      <span>Centro</span>
      <Divider orientation="vertical" dashed />
      <span>Derecha</span>
    </div>
  ),
};

export const ConTexto: Story = {
  name: "Con texto",
  args: { children: "ó" },
};

export const ConTextoVariante: Story = {
  name: "Con texto y color",
  args: { children: "Sección importante", variant: "brand" },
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
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <div>
        <strong>horizontal solid</strong>
        <Divider />
        <Divider variant="brand" />
        <Divider variant="success" />
        <Divider variant="danger" />
      </div>
      <div>
        <strong>horizontal dashed</strong>
        <Divider dashed />
        <Divider variant="brand" dashed />
      </div>
      <div>
        <strong>con texto</strong>
        <Divider>OR</Divider>
        <Divider variant="brand">SECTION</Divider>
        <Divider variant="success">SAVED</Divider>
        <Divider dashed>OR</Divider>
      </div>
      <div
        style={{
          display: "flex",
          height: 32,
          alignItems: "center",
          gap: "1rem",
        }}
      >
        <strong>vertical</strong>
        <span>A</span>
        <Divider orientation="vertical" />
        <span>B</span>
        <Divider orientation="vertical" variant="brand" />
        <span>C</span>
        <Divider orientation="vertical" dashed />
        <span>D</span>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const seps = canvasElement.querySelectorAll('[role="separator"], hr');
    await expect(seps.length).toBeGreaterThanOrEqual(8);
  },
};
