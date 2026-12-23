import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import { ErrorText } from "@/components/Input";
import { Checkbox } from "./Checkbox";
import { MatrixGrid, type Variant } from "@/stories/_matrix";

const meta = {
  title: "Componentes/Checkbox",
  component: Checkbox,
  parameters: {
    docs: {
      description: {
        component:
          "`<input type=\"checkbox\">` dentro de su `<label>`: se marca también pulsando el texto.",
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
  args: { children: "Acepto los términos", variant: "brand", onChange: fn() },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Marcado: Story = {
  args: { defaultChecked: true },
};

export const Variantes: Story = {
  render: () => (
    <div className="ig-story-stack ig-story-stack--sm">
      {(
        ["brand", "secondary", "success", "warning", "danger", "info"] as const
      ).map((v) => (
        <Checkbox key={v} variant={v} defaultChecked>
          {v}
        </Checkbox>
      ))}
    </div>
  ),
};

export const Deshabilitado: Story = {
  args: { disabled: true, defaultChecked: true },
};

export const ConError: Story = {
  name: "Con error",
  render: () => (
    <div>
      <Checkbox required aria-invalid aria-describedby="terminos-error">
        Acepto los términos
      </Checkbox>
      <ErrorText id="terminos-error">Acéptalos para crear la cuenta.</ErrorText>
    </div>
  ),
};

export const MarcarTodas: Story = {
  name: "Marcar todas",
  parameters: {
    docs: {
      description: {
        story:
          "Una casilla que marca o desmarca las demás. `indeterminate` sale de ellas: unas lo están y otras no.",
      },
    },
  },
  render: () => {
    const opciones = ["Comentarios", "Menciones", "Novedades"];
    const Demo = () => {
      const [marcadas, setMarcadas] = useState(["Comentarios"]);
      const todas = marcadas.length === opciones.length;
      return (
        <div className="ig-story-stack ig-story-stack--md">
          <Checkbox
            checked={todas}
            indeterminate={!todas && marcadas.length > 0}
            onChange={() => {
              setMarcadas(todas ? [] : opciones);
            }}
          >
            Avisarme de todo
          </Checkbox>
          <div className="ig-story-stack ig-story-stack--sm" style={{ paddingInlineStart: "1.5rem" }}>
            {opciones.map((opcion) => (
              <Checkbox
                key={opcion}
                checked={marcadas.includes(opcion)}
                onChange={(e) => {
                  setMarcadas(e.target.checked ? [...marcadas, opcion] : marcadas.filter((o) => o !== opcion));
                }}
              >
                {opcion}
              </Checkbox>
            ))}
          </div>
        </div>
      );
    };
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
    <MatrixGrid
      renderRow={(v) => (
        <>
          <Checkbox variant={v as Variant}>unchecked</Checkbox>
          <Checkbox variant={v as Variant} defaultChecked>
            checked
          </Checkbox>
          <Checkbox variant={v as Variant} indeterminate>
            indeterminate
          </Checkbox>
          <Checkbox variant={v as Variant} disabled>
            disabled
          </Checkbox>
          <Checkbox variant={v as Variant} indeterminate disabled>
            ind+dis
          </Checkbox>
        </>
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const checkboxes = canvasElement.querySelectorAll('input[type="checkbox"]');
    await expect(checkboxes.length).toBeGreaterThan(15);
  },
};

