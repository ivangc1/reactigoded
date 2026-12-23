import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { ThemeToggle, type ThemeToggleProps } from "./index";
import type { Theme } from "@/hooks/useTheme";

const meta = {
  title: "Componentes/ThemeToggle",
  component: ThemeToggle,
  parameters: {
    docs: {
      description: {
        component:
          "Toggle de tema light/dark construido sobre `Switch`. Aplica `data-theme=\"light|dark\"` al `<html>` y persiste en `localStorage` bajo `\"theme\"` por defecto. Sigue a `useTheme`, a otras pestañas y a cualquiera que cambie el atributo: manda el último cambio. SSR-safe (en el servidor y al hidratar pinta `defaultTheme`). Con `theme`, el tema lo llevas tú y el interruptor solo avisa con `onThemeChange`.",
      },
    },
  },
  argTypes: {
    defaultTheme: { control: "radio", options: [undefined, "light", "dark"] },
    storageKey: { control: "text" },
    // `label` es `ReactNode | (theme) => ReactNode`: el docgen de servidor
    // (Storybook 11) lo clasifica como función y no infiere control. Texto es
    // el caso editable (el JSON de antes rompía el render con `{}`).
    label: { control: "text" },
  },
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Con el tema en un estado suyo: ni cambia el de Storybook ni guarda nada. */
function Suelto({ theme: inicial = "light", ...props }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>(inicial);
  return <ThemeToggle {...props} theme={theme} onThemeChange={setTheme} />;
}

export const PorDefecto: Story = { args: {} };

export const Controlado: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Con `theme` y `onThemeChange`, el tema es tuyo o de otra librería: el interruptor no cambia la página ni guarda nada.",
      },
    },
  },
  render: (args) => <Suelto {...args} />,
  play: async ({ canvasElement }) => {
    const pagina = document.documentElement.dataset["theme"];
    const sw = within(canvasElement).getByRole("switch");
    await expect(sw).not.toBeChecked();
    await userEvent.click(sw);
    await expect(sw).toBeChecked();
    await expect(document.documentElement.dataset["theme"]).toBe(pagina);
  },
};

export const LabelCustom: Story = {
  args: {
    label: (theme) => (theme === "dark" ? "🌙 Modo oscuro" : "☀️ Modo claro"),
  },
  // El arg es una función: un control de texto no puede representarla.
  argTypes: { label: { control: false } },
  render: (args) => <Suelto {...args} />,
};

export const Variantes: Story = {
  render: () => (
    <div className="ig-story-stack ig-story-stack--full">
      <Suelto theme="dark" variant="brand" />
      <Suelto theme="dark" variant="success" />
      <Suelto theme="dark" variant="warning" />
      <Suelto theme="dark" variant="danger" />
    </div>
  ),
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
    <div style={{ display: "grid", gap: "1rem", maxWidth: 320 }}>
      <Suelto theme="dark" />
      <Suelto theme="light" />
      <Suelto theme="dark" disabled />
      <Suelto theme="light" disabled />
    </div>
  ),
};
