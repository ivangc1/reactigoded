import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { Button, type ButtonVariant } from "./Button";
import { MatrixGrid, VARIANTS_LIST } from "@/stories/_matrix";

const meta = {
  title: "Componentes/Button",
  component: Button,
  parameters: {
    docs: {
      description: {
        component:
          "`variant` le da el color y `appearance`, el aspecto. Con `asChild` el aspecto se lo lleva tu elemento, por ejemplo un enlace.",
      },
    },
  },
  argTypes: {
    asChild: { control: false },
    variant: {
      description: "Color. `neutral` va sin color, para lo que no tiene que destacar.",
      control: "select",
      options: ["brand", "secondary", "success", "warning", "danger", "info", "neutral"],
      table: { defaultValue: { summary: "brand" } },
    },
    appearance: {
      description:
        "Apariencia visual. `solid` (fondo color), `outline` (borde + transparente), `ghost` (sin borde), `link` (aspecto de enlace).",
      control: "select",
      options: ["solid", "outline", "ghost", "link"],
      table: { defaultValue: { summary: "solid" } },
    },
    size: {
      description: "Tamaño. `md` no añade clase modificadora.",
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      table: { defaultValue: { summary: "md" } },
    },
    loading: {
      description: "Cambia el contenido por un indicador de carga y no deja pulsarlo. Conserva el foco.",
      control: "boolean",
    },
    block: {
      description: "Ocupa el ancho del contenedor.",
      control: "boolean",
    },
    disabled: { control: "boolean" },
    onClick: { action: "click" },
  },
  args: {
    children: "Botón",
    variant: "brand",
    size: "md",
    onClick: fn(),
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Variantes: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-3">
      <Button variant="brand">Brand</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="success">Success</Button>
      <Button variant="warning">Warning</Button>
      <Button variant="danger">Danger</Button>
      <Button variant="info">Info</Button>
      <Button variant="neutral">Neutral</Button>
    </div>
  ),
};

/** Lo que no tiene que destacar va en `neutral`. */
export const Neutral: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-3">
      <Button>Guardar</Button>
      <Button variant="neutral">Cancelar</Button>
      <Button variant="neutral" appearance="outline">
        Exportar
      </Button>
      <Button variant="neutral" appearance="ghost">
        Más opciones
      </Button>
      <Button variant="neutral" disabled>
        Deshacer
      </Button>
    </div>
  ),
};

export const Tallas: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
      <Button size="xs">Extra small</Button>
      <Button size="sm">Small</Button>
      <Button size="md">Medium (default)</Button>
      <Button size="lg">Large</Button>
      <Button size="xl">Extra large</Button>
    </div>
  ),
};

export const Estados: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-3">
      <Button>Normal</Button>
      <Button disabled>Deshabilitado</Button>
      <Button loading>Guardando…</Button>
    </div>
  ),
};

/** Un enlace que parece un botón: vale también el `Link` de tu router. */
export const ComoEnlace: Story = {
  name: "Como enlace",
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-3">
      <Button asChild>
        <a href="#alta">Crear cuenta</a>
      </Button>
      <Button asChild appearance="outline" variant="secondary">
        <a href="#precios">Ver precios</a>
      </Button>
      <Button asChild disabled>
        <a href="#pago">Pagar</a>
      </Button>
    </div>
  ),
};

export const BloqueCompleto: Story = {
  name: "A todo el ancho",
  args: { block: true, children: "Botón a ancho completo" },
};

export const Outline: Story = {
  args: { children: undefined },
  parameters: {
    docs: {
      description: {
        story: "El borde y el texto del color, sin relleno. Se rellena al pasar por encima.",
      },
    },
  },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-3">
      <Button variant="brand" appearance="outline">Brand</Button>
      <Button variant="secondary" appearance="outline">Secondary</Button>
      <Button variant="success" appearance="outline">Success</Button>
      <Button variant="warning" appearance="outline">Warning</Button>
      <Button variant="danger" appearance="outline">Danger</Button>
      <Button variant="info" appearance="outline">Info</Button>
      <Button variant="neutral" appearance="outline">Neutral</Button>
    </div>
  ),
};

export const Ghost: Story = {
  args: { children: undefined },
  parameters: {
    docs: {
      description: {
        story: "El texto del color, sin borde ni relleno. Al pasar por encima sale un fondo suave.",
      },
    },
  },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-3">
      <Button variant="brand" appearance="ghost">Brand</Button>
      <Button variant="secondary" appearance="ghost">Secondary</Button>
      <Button variant="success" appearance="ghost">Success</Button>
      <Button variant="warning" appearance="ghost">Warning</Button>
      <Button variant="danger" appearance="ghost">Danger</Button>
      <Button variant="info" appearance="ghost">Info</Button>
      <Button variant="neutral" appearance="ghost">Neutral</Button>
    </div>
  ),
};

export const Link: Story = {
  args: { children: undefined },
  parameters: {
    docs: {
      description: {
        story:
          "Como un enlace de texto: sin relleno en ninguna talla, para que se alinee con lo que tiene al lado. Con `variant=\"brand\"`, el de por defecto, es del color de los enlaces del DS.",
      },
    },
  },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-3">
      <Button appearance="link">Saber más</Button>
      <Button appearance="link" variant="danger">
        Eliminar la cuenta
      </Button>
      <Button appearance="link" variant="neutral">
        Ahora no
      </Button>
      <Button appearance="link" disabled>
        Deshabilitado
      </Button>
    </div>
  ),
};

/** Mientras carga conserva el foco y no se puede pulsar. */
export const PruebaCargando: Story = {
  name: "Prueba: cargando",
  tags: ["!autodocs"],
  args: { loading: true, children: "Guardando…" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const btn = canvas.getByRole("button", { name: /guardando/i });
    await expect(btn).toHaveAttribute("aria-disabled", "true");
    // El puntero no lo toca: lo para el CSS.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(btn);
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

export const PruebaPulsar: Story = {
  name: "Prueba: pulsar",
  tags: ["!autodocs"],
  args: { children: "Pulsa" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Pulsa" }));
    await expect(args.onClick).toHaveBeenCalledOnce();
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
    <div style={{ display: "grid", gap: "2rem" }}>
      <MatrixGrid
        variants={[...VARIANTS_LIST, "neutral"]}
        renderRow={(v) => (
          <>
            <Button variant={v as ButtonVariant}>solid</Button>
            <Button variant={v as ButtonVariant} appearance="outline">
              outline
            </Button>
            <Button variant={v as ButtonVariant} appearance="ghost">
              ghost
            </Button>
            <Button variant={v as ButtonVariant} disabled>
              disabled
            </Button>
            <Button variant={v as ButtonVariant} loading>
              loading
            </Button>
          </>
        )}
      />
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <span style={{ minWidth: 80 }}>sizes</span>
        <Button size="xs">xs</Button>
        <Button size="sm">sm</Button>
        <Button size="md">md</Button>
        <Button size="lg">lg</Button>
        <Button size="xl">xl</Button>
      </div>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <span style={{ minWidth: 80 }}>link</span>
        {[...VARIANTS_LIST, "neutral" as const].map((v) => (
          <Button key={v} variant={v} appearance="link">
            {v}
          </Button>
        ))}
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.queryAllByRole("button");
    await expect(buttons.length).toBeGreaterThan(35);
  },
};
