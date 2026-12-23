import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { Stepper, Step } from "./index";
import { Button } from "@/components/Button";

const meta = {
  title: "Componentes/Stepper",
  component: Stepper,
  subcomponents: { Step },
  parameters: {
    docs: {
      description: {
        component:
          "Por qué paso va un proceso. Los anteriores a `active` salen completados. Si le pasas `onActiveChange`, o si no le pasas `active`, cada paso es un botón.",
      },
    },
  },
  argTypes: {
    active: { control: { type: "number", min: 0 } },
    "aria-label": { control: "text" },
    children: { control: false },
  },
  args: {
    active: 1,
    "aria-label": "Compra",
    children: ["Datos", "Envío", "Pago", "Confirmación"].map((texto) => <Step key={texto}>{texto}</Step>),
  },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const SinEtiquetas: Story = {
  name: "Sin etiquetas",
  args: {
    children: [1, 2, 3, 4].map((paso) => <Step key={paso} />),
  },
};

export const Asistente: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Con `active` y sin `onActiveChange`, solo informa: el paso lo cambian los botones. Al terminar, `active` es el número de pasos y salen todos completados.",
      },
    },
  },
  render: function Asistente(args) {
    const [active, setActive] = useState(0);
    return (
      <div className="ig-story-stack ig-story-stack--full">
        <Stepper {...args} active={active} />
        <div className="ig-story-row ig-story-row--gap-sm">
          <Button
            variant="secondary"
            size="sm"
            disabled={active === 0}
            onClick={() => {
              setActive((paso) => paso - 1);
            }}
          >
            Anterior
          </Button>
          <Button
            size="sm"
            disabled={active === 4}
            onClick={() => {
              setActive((paso) => paso + 1);
            }}
          >
            {active < 3 ? "Siguiente" : "Terminar"}
          </Button>
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img", { current: "step" })).toHaveAccessibleName("Paso 1");
    for (const boton of ["Siguiente", "Siguiente", "Siguiente", "Terminar"]) {
      await userEvent.click(canvas.getByRole("button", { name: boton }));
    }
    await expect(canvas.getAllByRole("img", { name: /completado/ })).toHaveLength(4);
    await userEvent.click(canvas.getByRole("button", { name: "Anterior" }));
    await expect(canvas.getByRole("img", { current: "step" })).toHaveAccessibleName("Paso 4");
  },
};

export const SePuedePulsar: Story = {
  name: "Se puede pulsar",
  parameters: {
    docs: {
      description: {
        story:
          "Sin `active`, el paso lo lleva el `Stepper`: empieza en `defaultActive` y cambia al pulsar. Con `active` y `onActiveChange` lo llevas tú, y puedes no dejar pasar a uno.",
      },
    },
  },
  render: ({ children }) => (
    <Stepper defaultActive={0} aria-label="Compra">
      {children}
    </Stepper>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Pago"));
    await expect(canvas.getByRole("button", { current: "step" })).toHaveAccessibleName("Paso 3 Pago");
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
  render: ({ children }) => (
    <div style={{ display: "grid", gap: "2rem" }}>
      {[0, 2, 4].map((active) => (
        <Stepper key={active} active={active} aria-label={`Con etiquetas, ${String(active)} de 4`}>
          {children}
        </Stepper>
      ))}
      {[0, 2, 4].map((active) => (
        <Stepper key={active} active={active} aria-label={`Sin etiquetas, ${String(active)} de 4`}>
          <Step />
          <Step />
          <Step />
          <Step />
        </Stepper>
      ))}
      <div style={{ width: "18rem" }}>
        <Stepper defaultActive={1} aria-label="Estrecho">
          {children}
        </Stepper>
      </div>
    </div>
  ),
};
