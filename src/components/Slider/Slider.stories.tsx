import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { Slider } from "./Slider";

const meta = {
  title: "Componentes/Slider",
  component: Slider,
  parameters: {
    docs: {
      description: {
        component:
          "Un `<input type=\"range\">` con el aspecto del sistema. `showValue` enseña el valor al lado y `formatValue` dice cómo se escribe: un porcentaje, un precio…",
      },
    },
  },
  argTypes: {
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    showValue: { control: "boolean" },
    disabled: { control: "boolean" },
    onValueChange: { action: "change" },
  },
  args: {
    "aria-label": "Volumen",
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 30,
    onValueChange: fn(),
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const ConValor: Story = {
  name: "Con valor",
  args: { showValue: true },
};

export const Porcentaje: Story = {
  args: {
    showValue: true,
    formatValue: (v) => `${String(v)}%`,
    defaultValue: 60,
  },
};

export const Pasos: Story = {
  args: { min: 0, max: 10, step: 0.5, showValue: true, defaultValue: 2.5 },
};

export const Deshabilitado: Story = {
  args: { disabled: true, showValue: true, defaultValue: 50 },
};

// Empieza en `defaultValue`. `formatValue` da también el `aria-valuetext`.
export const PruebaInicio: Story = {
  name: "Prueba: inicio",
  tags: ["!autodocs"],
  args: { showValue: true, defaultValue: 42, formatValue: (v) => `${String(v)}%` },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const slider = canvas.getByLabelText<HTMLInputElement>("Volumen");
    await expect(Number(slider.value)).toBe(42);
    await expect(slider).toHaveAttribute("aria-valuetext", "42%");
  },
};

export const Controlado: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "`onValueChange` da el número. No hay `onChange`. `formatValue` también es lo que oye un lector de pantalla: `50%` y no `50`.",
      },
    },
  },
  render: () => {
    function Demo() {
      const [value, setValue] = useState(60);
      return (
        <div className="ig-story-stack ig-story-stack--md">
          <Slider
            aria-label="Volumen"
            min={0}
            max={100}
            value={value}
            showValue
            formatValue={(v) => `${String(v)}%`}
            onValueChange={setValue}
          />
          <p style={{ fontSize: 14, margin: 0 }}>
            Valor numérico: <strong>{value}</strong>
          </p>
        </div>
      );
    }
    return <Demo />;
  },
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
    <div style={{ display: "grid", gap: "1rem", maxWidth: 400 }}>
      <Slider aria-label="Slider mínimo" defaultValue={0} />
      <Slider aria-label="Slider intermedio" defaultValue={50} />
      <Slider aria-label="Slider máximo" defaultValue={100} />
      <Slider
        aria-label="Slider con valor visible"
        defaultValue={60}
        showValue
      />
      <Slider
        aria-label="Slider porcentaje"
        defaultValue={75}
        showValue
        formatValue={(v) => `${String(v)}%`}
      />
      <Slider
        aria-label="Slider con pasos"
        defaultValue={40}
        min={0}
        max={100}
        step={20}
        showValue
      />
      <Slider aria-label="Slider deshabilitado" defaultValue={30} disabled />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const sliders = canvasElement.querySelectorAll('input[type="range"]');
    await expect(sliders.length).toBeGreaterThanOrEqual(7);
  },
};
