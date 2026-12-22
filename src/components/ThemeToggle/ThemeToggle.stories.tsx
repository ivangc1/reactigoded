import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { ThemeToggle } from "./index";
import type { Theme } from "@/hooks/useTheme";

const meta = {
  title: "Componentes/ThemeToggle",
  component: ThemeToggle,
  parameters: {
    docs: {
      description: {
        component:
          "Toggle de tema light/dark construido sobre `Switch`. Aplica `data-theme=\"light|dark\"` al `<html>` y persiste en `localStorage` bajo `\"theme\"` por defecto. Sigue a `useTheme`, a otras pestañas y a cualquiera que cambie el atributo: manda el último cambio. SSR-safe (en el servidor y al hidratar pinta `defaultTheme`). Soporta modo controlado (`theme`+`onThemeChange`) o uncontrolled (`defaultTheme`).",
      },
    },
  },
  argTypes: {
    defaultTheme: { control: "radio", options: [undefined, "light", "dark"] },
    storageKey: { control: "text" },
    attribute: { control: "text" },
    // `label` es `ReactNode | (theme) => ReactNode`: el docgen de servidor
    // (Storybook 11) lo clasifica como función y no infiere control. Texto es
    // el caso editable (el JSON de antes rompía el render con `{}`).
    label: { control: "text" },
  },
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { args: {} };

export const SinPersistencia: Story = {
  args: {
    storageKey: null,
    attribute: null,
  },
  parameters: {
    docs: {
      description: {
        story:
          "`storageKey={null}` y `attribute={null}` desactivan el efecto sobre el DOM y localStorage; útil para previews aislados.",
      },
    },
  },
  render: (args) => <ThemeToggle {...args} />,
};

export const Controlado: Story = {
  parameters: {
    docs: {
      description: {
        story: "Modo controlado con `theme` y `onThemeChange`.",
      },
    },
  },
  render: () => {
    const ControlledExample = () => {
      const [theme, setTheme] = useState<Theme>("light");
      return (
        <div className="ig-story-stack ig-story-stack--full">
          <ThemeToggle
            theme={theme}
            onThemeChange={setTheme}
            storageKey={null}
            attribute={null}
          />
          <p>
            Tema actual: <strong>{theme}</strong>
          </p>
          <button
            type="button"
            onClick={() => {
              setTheme("light");
            }}
          >
            Forzar light
          </button>
          <button
            type="button"
            onClick={() => {
              setTheme("dark");
            }}
          >
            Forzar dark
          </button>
        </div>
      );
    };
    return <ControlledExample />;
  },
};

export const LabelCustom: Story = {
  args: {
    storageKey: null,
    attribute: null,
    label: (theme) => (theme === "dark" ? "🌙 Modo oscuro" : "☀️ Modo claro"),
  },
  // El arg es una función: un control de texto no puede representarla.
  argTypes: { label: { control: false } },
};

export const Variantes: Story = {
  render: () => (
    <div className="ig-story-stack ig-story-stack--full">
      <ThemeToggle storageKey={null} attribute={null} variant="brand" />
      <ThemeToggle storageKey={null} attribute={null} variant="success" />
      <ThemeToggle storageKey={null} attribute={null} variant="warning" />
      <ThemeToggle storageKey={null} attribute={null} variant="danger" />
    </div>
  ),
};

export const ToggleInteraction: Story = {
  args: { storageKey: null, attribute: null, defaultTheme: "light" },
  parameters: {
    docs: {
      description: {
        story:
          "Click alterna `aria-checked` entre `false` y `true` (light → dark).",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sw = canvas.getByRole("switch");
    await expect(sw).not.toBeChecked();
    await userEvent.click(sw);
    await expect(sw).toBeChecked();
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
    <div style={{ display: "grid", gap: "1rem", maxWidth: 320 }}>
      <ThemeToggle
        defaultTheme="dark"
        storageKey={null}
        aria-label="ThemeToggle dark default"
      />
      <ThemeToggle
        defaultTheme="light"
        storageKey={null}
        aria-label="ThemeToggle light default"
      />
      <ThemeToggle
        defaultTheme="dark"
        storageKey={null}
        label={(t) => (t === "dark" ? "🌙 Oscuro" : "☀️ Claro")}
        aria-label="ThemeToggle label función"
      />
      <ThemeToggle
        defaultTheme="dark"
        storageKey={null}
        attribute={null}
        aria-label="ThemeToggle sin attribute DOM"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const switches = canvasElement.querySelectorAll('[role="switch"]');
    await expect(switches.length).toBe(4);
  },
};
