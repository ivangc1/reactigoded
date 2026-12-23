import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Progress } from "./Progress";
import { MatrixGrid, type Variant } from "@/stories/_matrix";

const meta = {
  title: "Componentes/Progress",
  component: Progress,
  parameters: {
    docs: {
      description: {
        component:
          "Una barra que enseña cuánto se lleva de algo (`value` de `max`) o, con `indeterminate`, que está en marcha. Di qué mide en `aria-label`; el porcentaje lo dice ya el lector de pantalla y, si no es un porcentaje, `formatValue`.",
      },
    },
  },
  argTypes: {
    value: { control: { type: "range", min: 0, max: 100, step: 1 } },
    max: { control: "number" },
    variant: {
      control: "select",
      options: [
        undefined,
        "brand",
        "secondary",
        "success",
        "warning",
        "danger",
        "info",
      ],
    },
    size: { control: "select", options: ["sm", "md", "lg"] },
    indeterminate: { control: "boolean" },
  },
  args: { value: 40, max: 100, size: "md" },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "Por defecto",
  decorators: [
    (Story) => (
      <div className="ig-grid ig-gap-4 ig-max-w-sm">
        <Story />
      </div>
    ),
  ],
};

export const Variantes: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Los 6 colores, los mismos en los dos temas. Aquí en `size=\"lg\"`, para que se distingan mejor.",
      },
    },
  },
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      {(
        ["brand", "secondary", "success", "warning", "danger", "info"] as const
      ).map((v, i) => (
        <div key={v} className="ig-grid ig-gap-4 ig-max-w-xs">
          <span className="ig-text-xs ig-font-semibold ig-tracking-wider ig-uppercase ig-text-muted">{v}</span>
          <Progress
            value={20 + i * 12}
            size="lg"
            variant={v}
            aria-label={`${v} ejemplo`}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    // Regresión: cada variant debe resolver a un background-color computado
    // distinto. Si alguien rompe la cascada (un token huérfano, una regla que
    // pise la de `.ig-progress-bar`…) este test cae.
    const canvas = within(canvasElement);
    const bars = canvas
      .getAllByRole("progressbar")
      .map((el) => el.querySelector(".ig-progress-bar") as HTMLElement);
    await expect(bars).toHaveLength(6);
    const colors = bars.map((b) => getComputedStyle(b).backgroundColor);
    const unique = new Set(colors);
    await expect(unique.size).toBe(6);
  },
};

export const Tallas: Story = {
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      <Progress value={50} size="sm" variant="brand" />
      <Progress value={50} size="md" variant="brand" />
      <Progress value={50} size="lg" variant="brand" />
    </div>
  ),
};

export const Indeterminate: Story = {
  args: { indeterminate: true, variant: "brand" },
  decorators: [
    (Story) => (
      <div className="ig-grid ig-gap-4 ig-max-w-sm">
        <Story />
      </div>
    ),
  ],
};

export const ConFormato: Story = {
  name: "Con formato",
  args: {
    value: 7,
    max: 12,
    "aria-label": "Correos enviados",
    formatValue: (value, max) => `${String(value)} de ${String(max)}`,
  },
  decorators: [
    (Story) => (
      <div className="ig-grid ig-gap-4 ig-max-w-sm">
        <Story />
      </div>
    ),
  ],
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
    <div style={{ display: "grid", gap: "2rem" }}>
      <MatrixGrid
        renderRow={(v) => (
          <div style={{ display: "grid", gap: "0.25rem", flex: 1 }}>
            <Progress variant={v as Variant} value={0} />
            <Progress variant={v as Variant} value={50} />
            <Progress variant={v as Variant} value={100} />
            <Progress variant={v as Variant} indeterminate />
          </div>
        )}
      />
      <div style={{ display: "grid", gap: "0.25rem" }}>
        <strong>sizes</strong>
        <Progress size="sm" value={50} />
        <Progress size="md" value={50} />
        <Progress size="lg" value={50} />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bars = canvas.queryAllByRole("progressbar");
    await expect(bars.length).toBeGreaterThan(20);
  },
};
