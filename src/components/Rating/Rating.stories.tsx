import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { ErrorText } from "@/components/Input";
import { Rating } from "./Rating";

const meta = {
  title: "Componentes/Rating",
  component: Rating,
  parameters: {
    docs: {
      description: {
        component:
          "Una nota con estrellas. Con el puntero encima se ven las que se elegirían; con el teclado es un grupo de opciones, como el de unos radios.",
      },
    },
  },
  argTypes: {
    value: { control: { type: "number", min: 0, max: 10 } },
    max: { control: { type: "number", min: 1, max: 10 } },
    readOnly: { control: "boolean" },
    disabled: { control: "boolean" },
    size: { control: "select", options: ["sm", "md", "lg", "xl"] },
    onValueChange: { action: "change" },
  },
  args: { value: 3, max: 5, size: "md", onValueChange: fn() },
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Tallas: Story = {
  render: () => (
    <div className="ig-story-stack ig-story-stack--full">
      <Rating size="sm" value={4} readOnly aria-label="Pequeño" />
      <Rating size="md" value={4} readOnly aria-label="Mediano" />
      <Rating size="lg" value={4} readOnly aria-label="Grande" />
      <Rating size="xl" value={4} readOnly aria-label="Extra grande" />
    </div>
  ),
};

export const SoloLectura: Story = {
  name: "Solo lectura",
  args: { readOnly: true, value: 4 },
};

export const Deshabilitado: Story = {
  args: { disabled: true },
};

export const ConError: Story = {
  name: "Con error",
  render: () => (
    <div>
      <Rating aria-label="Tu nota" aria-invalid aria-describedby="nota-error" />
      <ErrorText id="nota-error">Pon una nota para enviar la opinión.</ErrorText>
    </div>
  ),
};

export const Controlado: Story = {
  parameters: {
    docs: {
      description: {
        story: "Con `value`, la nota la lleva tu app: guarda lo que da `onValueChange`, o no cambia.",
      },
    },
  },
  render: () => {
    function Demo() {
      const [v, setV] = useState(0);
      return (
        <div>
          <Rating value={v} onValueChange={setV} />
          <p style={{ marginTop: 8, fontSize: 14 }}>
            Has elegido: <strong>{v}</strong>
          </p>
        </div>
      );
    }
    return <Demo />;
  },
};

// El anillo de foco sobre una estrella llena.
export const PruebaFoco: Story = {
  name: "Prueba: foco",
  tags: ["!autodocs"],
  parameters: {
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
      },
    },
  },
  args: { value: 4, max: 5 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const star = canvas.getByRole("radio", { name: "4 estrellas" });
    star.focus();
    await new Promise((r) => setTimeout(r, 50));
  },
};

// Con `defaultValue`, y no con el `value` de los args, para que al pulsar cambie.
export const PruebaPulsar: Story = {
  name: "Prueba: pulsar",
  tags: ["!autodocs"],
  render: ({ onValueChange }) => (
    <Rating aria-label="Pulsa para puntuar" onValueChange={onValueChange} />
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: "4 estrellas" }));
    await expect(args.onValueChange).toHaveBeenCalledWith(4);
  },
};

export const SinColor: Story = {
  name: "Sin color",
  parameters: {
    docs: {
      description: {
        story:
          "Sin color, las estrellas llenas se distinguen de las vacías por la forma: ★ y ☆ (WCAG 1.4.1).",
      },
    },
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
      },
    },
  },
  args: { value: 3, max: 5, readOnly: true },
  render: (args) => (
    <div style={{ filter: "grayscale(100%)" }}>
      <Rating {...args} aria-label="Nota en escala de grises" />
    </div>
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
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {(["sm", "md", "lg", "xl"] as const).map((size) => (
        <div key={size} style={{ display: "grid", gap: "0.5rem" }}>
          <strong>size: {size}</strong>
          <Rating size={size} aria-label={`Rating ${size} vacío`} value={0} readOnly />
          <Rating size={size} aria-label={`Rating ${size} parcial`} value={2} readOnly />
          <Rating size={size} aria-label={`Rating ${size} máximo`} value={5} readOnly />
          <Rating size={size} aria-label={`Rating ${size} deshabilitado`} value={3} disabled />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const groups = canvasElement.querySelectorAll('[role="radiogroup"]');
    await expect(groups.length).toBeGreaterThanOrEqual(16);
  },
};
