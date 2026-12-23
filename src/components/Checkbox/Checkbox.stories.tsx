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

export const PorDefecto: Story = {};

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
  render: () => (
    <div>
      <Checkbox required aria-invalid aria-describedby="terminos-error">
        Acepto los términos
      </Checkbox>
      <ErrorText id="terminos-error">Acéptalos para crear la cuenta.</ErrorText>
    </div>
  ),
};

export const MasterSelectAll: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Una casilla que marca o desmarca las demás. `indeterminate` sale de ellas: unas lo están y otras no.",
      },
    },
  },
  render: () => {
    type Items = { docs: boolean; tests: boolean; coverage: boolean };
    const Demo = () => {
      const [items, setItems] = useState<Items>({
        docs: true,
        tests: false,
        coverage: false,
      });
      const values = Object.values(items);
      const all = values.every(Boolean);
      const some = values.some(Boolean);
      const indeterminate = some && !all;

      const toggleAll = () => {
        const next = !all;
        setItems({ docs: next, tests: next, coverage: next });
      };

      const toggleOne = (k: keyof Items) => (e: React.ChangeEvent<HTMLInputElement>) => {
        setItems((prev) => ({ ...prev, [k]: e.target.checked }));
      };

      return (
        <div className="ig-story-stack ig-story-stack--md">
          <Checkbox
            checked={all}
            indeterminate={indeterminate}
            onChange={toggleAll}
          >
            <strong>Todos los checks</strong>
          </Checkbox>
          <div
            className="ig-story-stack ig-story-stack--sm"
            style={{ paddingInlineStart: "1.5rem" }}
          >
            <Checkbox checked={items.docs} onChange={toggleOne("docs")}>
              Docs
            </Checkbox>
            <Checkbox checked={items.tests} onChange={toggleOne("tests")}>
              Tests
            </Checkbox>
            <Checkbox checked={items.coverage} onChange={toggleOne("coverage")}>
              Coverage
            </Checkbox>
          </div>
        </div>
      );
    };
    return <Demo />;
  },
};

export const AllStates: Story = {
  parameters: {
    layout: "padded",
    docs: { disable: true },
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

