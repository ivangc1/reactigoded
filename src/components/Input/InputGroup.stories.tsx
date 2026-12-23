import { useId } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Button } from "@/components/Button";
import { NativeSelect } from "@/components/NativeSelect";
import { Input } from "./Input";
import { Label } from "./Label";
import { HelperText } from "./HelperText";
import { ErrorText } from "./ErrorText";
import { InputGroup } from "./InputGroup";
import { InputAddon } from "./InputAddon";

const meta = {
  title: "Componentes/InputGroup",
  component: InputGroup,
  subcomponents: { InputAddon },
  parameters: {
    docs: {
      description: {
        component:
          "Un campo con algo pegado, en una sola línea: un texto o un icono en `InputAddon`, un `NativeSelect` o un `Button`.",
      },
    },
  },
} satisfies Meta<typeof InputGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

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
  render: () => {
    // Cada Input tiene Label asociado vía htmlFor (resuelto con useId)
    // o aria-label como fallback. Cumple axe rule label.
    const id1 = useId();
    const help1 = useId();
    const id2 = useId();
    const err2 = useId();
    const id3 = useId();
    const id4 = useId();
    return (
      <div style={{ display: "grid", gap: "1.5rem", maxWidth: 500 }}>
        <div>
          <Label htmlFor={id1}>Email</Label>
          <Input
            id={id1}
            type="email"
            placeholder="tu@email.com"
            aria-describedby={help1}
          />
          <HelperText id={help1}>Nunca compartiremos tu email.</HelperText>
        </div>
        <div>
          <Label htmlFor={id2} required>
            Contraseña
          </Label>
          <Input
            id={id2}
            type="password"
            required
            state="invalid"
            aria-describedby={err2}
          />
          <ErrorText id={err2}>
            La contraseña debe tener al menos 8 caracteres.
          </ErrorText>
        </div>
        <div>
          <Label htmlFor={id3}>Sitio web</Label>
          <InputGroup>
            <InputAddon>https://</InputAddon>
            <Input id={id3} placeholder="midominio.com" />
            <InputAddon>.es</InputAddon>
          </InputGroup>
        </div>
        <div>
          <Label htmlFor={id4}>Búsqueda</Label>
          <InputGroup>
            <InputAddon>🔍</InputAddon>
            <Input id={id4} placeholder="Buscar productos…" />
          </InputGroup>
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const inputs = canvasElement.querySelectorAll("input");
    await expect(inputs.length).toBeGreaterThanOrEqual(4);
  },
};

export const ConDesplegableYBoton: Story = {
  name: "Con desplegable y botón",
  render: () => (
    <div className="ig-grid ig-gap-3 ig-max-w-sm">
      {(["sm", "md", "lg"] as const).map((size) => (
        <InputGroup key={size}>
          <NativeSelect size={size} aria-label={`Prefijo, ${size}`}>
            <option>+34</option>
            <option>+351</option>
          </NativeSelect>
          <Input size={size} type="tel" aria-label={`Teléfono, ${size}`} />
          <Button size={size}>Llamar</Button>
        </InputGroup>
      ))}
    </div>
  ),
};
