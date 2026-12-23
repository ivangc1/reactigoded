import { useId } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { Input } from "./Input";
import { Label } from "./Label";
import { HelperText } from "./HelperText";
import { ErrorText } from "./ErrorText";
import { InputGroup } from "./InputGroup";
import { InputAddon } from "./InputAddon";

const meta = {
  title: "Componentes/Input",
  component: Input,
  subcomponents: { Label, HelperText, ErrorText, InputGroup, InputAddon },
  parameters: {
    docs: {
      description: {
        component:
          "Un campo de una línea: el `<input>` del navegador, en tres tallas y, con `state`, con aspecto de correcto o de error. Lleva su `Label` y, si hacen falta, `HelperText` y `ErrorText`; con algo pegado, va en un `InputGroup`.",
      },
    },
  },
  argTypes: {
    size: { control: "select", options: ["sm", "md", "lg"] },
    state: { control: "select", options: ["default", "invalid", "valid"] },
    type: {
      control: "select",
      options: ["text", "email", "password", "number", "search", "tel", "url", "date", "file", "color"],
    },
    disabled: { control: "boolean" },
  },
  args: { placeholder: "Escribe aquí…", size: "md", state: "default" },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Tallas: Story = {
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      <Input size="sm" placeholder="Small" />
      <Input size="md" placeholder="Medium" />
      <Input size="lg" placeholder="Large" />
    </div>
  ),
};

export const Estados: Story = {
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      <Input placeholder="Default" />
      <Input state="valid" placeholder="Success" defaultValue="Email válido" />
      <Input state="invalid" placeholder="Error" defaultValue="usuario@malformado" />
    </div>
  ),
};

export const Deshabilitado: Story = {
  args: { disabled: true, defaultValue: "No editable" },
};

export const DeColor: Story = {
  name: "De color",
  args: { type: "color", "aria-label": "Color de fondo", defaultValue: "#ff8800" },
};

export const DeFichero: Story = {
  name: "De fichero",
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      <Input type="file" size="sm" aria-label="Foto pequeña" />
      <Input type="file" aria-label="Foto" />
      <Input type="file" size="lg" aria-label="Foto grande" />
      <Input type="file" aria-label="Foto deshabilitada" disabled />
    </div>
  ),
};

// Escribir en un campo sin `value` lo cambia y avisa con cada tecla.
export const PruebaEscribir: Story = {
  name: "Prueba: escribir",
  tags: ["!autodocs"],
  args: { placeholder: "Escribe algo" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByPlaceholderText<HTMLInputElement>("Escribe algo");
    await userEvent.type(input, "hola");
    await expect(input.value).toBe("hola");
  },
};

export const FormularioCompleto: Story = {
  name: "Formulario completo",
  render: () => (
    <div className="ig-grid ig-gap-3 ig-max-w-sm">
      <div>
        <Label htmlFor="email" required>
          Email
        </Label>
        <Input
          id="email"
          type="email"
          required
          placeholder="tu@email.com"
          aria-describedby="email-helper"
        />
        <HelperText id="email-helper">
          Nunca compartiremos tu email con nadie.
        </HelperText>
      </div>
      <div>
        <Label htmlFor="pwd" required>
          Contraseña
        </Label>
        <Input
          id="pwd"
          type="password"
          required
          state="invalid"
          aria-describedby="pwd-error"
        />
        <ErrorText id="pwd-error">Mínimo 8 caracteres.</ErrorText>
      </div>
    </div>
  ),
};

export const ConAyudaYError: Story = {
  name: "Con ayuda y error",
  parameters: {
    docs: {
      description: {
        story:
          "Con los `id` de la ayuda y del error en `aria-describedby`, separados por un espacio, un lector de pantalla los dice al llegar al campo.",
      },
    },
  },
  render: () => {
    function Demo() {
      const id = useId();
      return (
        <div className="ig-grid ig-gap-3 ig-max-w-sm">
          <div>
            <Label htmlFor={id} required>
              Email
            </Label>
            <Input
              id={id}
              type="email"
              required
              placeholder="tu@email.com"
              aria-describedby={`${id}-ayuda ${id}-error`}
              state="invalid"
              defaultValue="bad@email"
            />
            <HelperText id={`${id}-ayuda`}>
              Lo usaremos solo para enviarte verificación.
            </HelperText>
            <ErrorText id={`${id}-error`}>Email no válido.</ErrorText>
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

export const ConGrupo: Story = {
  name: "Con grupo",
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      <InputGroup>
        <InputAddon>$</InputAddon>
        <Input type="number" placeholder="0.00" />
        <InputAddon>USD</InputAddon>
      </InputGroup>
      <InputGroup>
        <InputAddon>https://</InputAddon>
        <Input placeholder="midominio.com" />
      </InputGroup>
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
  // Cada Input necesita label vinculado, aria-label o placeholder para
  // cumplir axe rule `label`. La fila de "con valor" no tenía
  // placeholder, así que usamos aria-label explícito.
  render: () => (
    <div style={{ display: "grid", gap: "1rem", maxWidth: 600 }}>
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} style={{ display: "grid", gap: "0.5rem" }}>
          <strong>size: {size}</strong>
          <Input
            size={size}
            placeholder="default"
            aria-label={`Input ${size} default`}
          />
          <Input
            size={size}
            state="invalid"
            placeholder="error state"
            aria-label={`Input ${size} error`}
          />
          <Input
            size={size}
            state="valid"
            placeholder="success state"
            aria-label={`Input ${size} success`}
          />
          <Input
            size={size}
            disabled
            placeholder="disabled"
            aria-label={`Input ${size} disabled`}
          />
          <Input
            size={size}
            defaultValue="con valor"
            aria-label={`Input ${size} con valor`}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvas.queryAllByRole("textbox");
    await expect(inputs.length).toBeGreaterThan(10);
  },
};
