import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { NativeSelect } from "./NativeSelect";

const meta = {
  title: "Componentes/NativeSelect",
  component: NativeSelect,
  parameters: {
    docs: {
      description: {
        component:
          "Un `<select>` con el aspecto de los demás campos. La lista que se abre la pinta el navegador.",
      },
    },
  },
  argTypes: {
    size: { control: "select", options: ["sm", "md", "lg"] },
    state: { control: "select", options: ["default", "invalid", "valid"] },
    disabled: { control: "boolean" },
    onChange: { action: "change" },
  },
  args: {
    state: "default",
    "aria-label": "Plan",
    onChange: fn(),
    children: (
      <>
        <option value="">Elige uno…</option>
        <option value="free">Gratis</option>
        <option value="pro">Pro</option>
        <option value="enterprise">Empresa</option>
      </>
    ),
  },
} satisfies Meta<typeof NativeSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Tallas: Story = {
  render: () => (
    <div className="ig-grid ig-gap-3 ig-max-w-sm">
      {(["sm", "md", "lg"] as const).map((size) => (
        <NativeSelect key={size} size={size} aria-label={`Plan, ${size}`}>
          <option>Gratis</option>
          <option>De pago</option>
        </NativeSelect>
      ))}
    </div>
  ),
};

export const Multiple: Story = {
  args: { multiple: true, defaultValue: ["pro"] },
};

export const ConError: Story = { name: "Con error", args: { state: "invalid" } };

export const Correcto: Story = { args: { state: "valid", defaultValue: "pro" } };

export const Deshabilitado: Story = { args: { disabled: true } };

// Elegir otra opción llama a `onChange` con su `value`.
export const PruebaElegir: Story = {
  name: "Prueba: elegir",
  tags: ["!autodocs"],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByLabelText<HTMLSelectElement>("Plan");
    await userEvent.selectOptions(select, "pro");
    await expect(select.value).toBe("pro");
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
  // Cada NativeSelect con aria-label único (axe rule label).
  render: () => (
    <div style={{ display: "grid", gap: "1rem", maxWidth: 320 }}>
      <NativeSelect aria-label="NativeSelect default">
        <option value="">Selecciona…</option>
        <option value="a">Opción A</option>
        <option value="b">Opción B</option>
      </NativeSelect>
      <NativeSelect aria-label="NativeSelect preselect" defaultValue="b">
        <option value="a">A</option>
        <option value="b">B preselect</option>
        <option value="c">C</option>
      </NativeSelect>
      <NativeSelect aria-label="NativeSelect error" state="invalid">
        <option value="">Error state</option>
        <option value="a">A</option>
      </NativeSelect>
      <NativeSelect aria-label="NativeSelect success" state="valid" defaultValue="ok">
        <option value="ok">Success</option>
      </NativeSelect>
      <NativeSelect aria-label="NativeSelect disabled" disabled>
        <option value="">Disabled</option>
      </NativeSelect>
      <NativeSelect aria-label="NativeSelect opciones largas">
        <option value="">— seleccione —</option>
        <option value="x">
          Opción larga que puede desbordar visualmente el contenedor
        </option>
        <option value="y">Opción corta</option>
      </NativeSelect>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const selects = canvasElement.querySelectorAll("select");
    await expect(selects.length).toBe(6);
  },
};
