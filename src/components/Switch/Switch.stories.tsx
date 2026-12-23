import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { Switch } from "./Switch";
import { MatrixGrid, type Variant } from "@/stories/_matrix";

const meta = {
  title: "Componentes/Switch",
  component: Switch,
  parameters: {
    docs: {
      description: {
        component:
          "Un interruptor. Por dentro, `<input type=\"checkbox\" role=\"switch\">` dentro de su `<label>`.",
      },
    },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["brand", "secondary", "success", "warning", "danger", "info"],
    },
    disabled: { control: "boolean" },
    onChange: { action: "change" },
  },
  args: { children: "Notificaciones", variant: "brand", onChange: fn() },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Variantes: Story = {
  render: () => (
    <div className="ig-story-stack ig-story-stack--sm">
      {(
        ["brand", "secondary", "success", "warning", "danger", "info"] as const
      ).map((v) => (
        <Switch key={v} variant={v} defaultChecked>
          {v}
        </Switch>
      ))}
    </div>
  ),
};

export const Deshabilitado: Story = {
  args: { disabled: true, defaultChecked: true },
};

export const Controlado: Story = {
  render: () => {
    function Demo() {
      const [on, setOn] = useState(false);
      return (
        <Switch
          checked={on}
          onChange={(e) => {
            setOn(e.target.checked);
          }}
        >
          {on ? "Activado" : "Desactivado"}
        </Switch>
      );
    }
    return <Demo />;
  },
};

export const PruebaPulsar: Story = {
  name: "Prueba: pulsar",
  tags: ["!autodocs"],
  args: { children: "Habilitar" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("switch");
    await expect(input).not.toBeChecked();
    await userEvent.click(input);
    await expect(args.onChange).toHaveBeenCalled();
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
    <MatrixGrid
      renderRow={(v) => (
        <>
          <Switch variant={v as Variant}>off</Switch>
          <Switch variant={v as Variant} defaultChecked>
            on
          </Switch>
          <Switch variant={v as Variant} disabled>
            disabled
          </Switch>
        </>
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const switches = canvas.queryAllByRole("switch");
    await expect(switches.length).toBeGreaterThan(12);
  },
};
