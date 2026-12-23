import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { ErrorText } from "@/components/Input";
import { Radio } from "./Radio";
import { MatrixGrid, type Variant } from "@/stories/_matrix";

const meta = {
  title: "Componentes/Radio",
  component: Radio,
  parameters: {
    docs: {
      description: {
        component:
          "`<input type=\"radio\">` dentro de su `<label>`. Los del mismo `name` forman un grupo.",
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
  args: {
    children: "Opción A",
    variant: "brand",
    name: "demo",
    value: "a",
    onChange: fn(),
  },
} satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Grupo: Story = {
  render: () => {
    const planes = ["Gratis", "Pro", "Empresa"];
    const Demo = () => {
      const [elegido, setElegido] = useState("Gratis");
      return (
        <fieldset className="ig-grid ig-gap-4 ig-m-0 ig-p-0 ig-border-0">
          <legend className="ig-label">Plan</legend>
          {planes.map((plan) => (
            <Radio
              key={plan}
              name="plan"
              checked={plan === elegido}
              onChange={() => {
                setElegido(plan);
              }}
            >
              {plan}
            </Radio>
          ))}
        </fieldset>
      );
    };
    return <Demo />;
  },
};

export const ConError: Story = {
  name: "Con error",
  render: () => (
    <fieldset
      role="radiogroup"
      aria-invalid
      aria-describedby="pago-error"
      className="ig-m-0 ig-p-0 ig-border-0"
    >
      <legend className="ig-label ig-label-required">Forma de pago</legend>
      <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
        <Radio name="pago" required>
          Tarjeta
        </Radio>
        <Radio name="pago" required>
          Transferencia
        </Radio>
      </div>
      <ErrorText id="pago-error">Elige cómo pagar.</ErrorText>
    </fieldset>
  ),
};

export const Variantes: Story = {
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-xs">
      {(
        ["brand", "secondary", "success", "warning", "danger", "info"] as const
      ).map((v) => (
        <Radio key={v} name={`v-${v}`} variant={v} defaultChecked>
          {v}
        </Radio>
      ))}
    </div>
  ),
};

export const Deshabilitado: Story = {
  args: { disabled: true, defaultChecked: true },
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
          <Radio name={`row-${v}-unchecked`} variant={v as Variant}>
            unchecked
          </Radio>
          <Radio name={`row-${v}-checked`} variant={v as Variant} defaultChecked>
            checked
          </Radio>
          <Radio name={`row-${v}-disabled`} variant={v as Variant} disabled>
            disabled
          </Radio>
          <Radio
            name={`row-${v}-checked-disabled`}
            variant={v as Variant}
            defaultChecked
            disabled
          >
            checked disabled
          </Radio>
        </>
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const radios = canvasElement.querySelectorAll('input[type="radio"]');
    await expect(radios.length).toBeGreaterThanOrEqual(20);
  },
};

