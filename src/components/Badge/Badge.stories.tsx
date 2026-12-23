import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Badge } from "./Badge";
import { MatrixGrid, VARIANTS_LIST, type Variant } from "@/stories/_matrix";

const meta = {
  title: "Componentes/Badge",
  component: Badge,
  parameters: {
    docs: {
      description: {
        component:
          "Un estado, una categoría o un contador. No se pulsa. Seis colores o ninguno, con fondo o solo con borde, tres tallas y, con `pill`, los extremos redondos.",
      },
    },
  },
  argTypes: {
    variant: {
      description: "Color de la badge.",
      control: "select",
      options: ["neutral", "brand", "secondary", "success", "warning", "danger", "info"],
      table: { defaultValue: { summary: "brand" } },
    },
    appearance: {
      description: "Con fondo o solo con borde.",
      control: "select",
      options: ["solid", "outline"],
      table: { defaultValue: { summary: "solid" } },
    },
    size: {
      control: "select",
      options: ["sm", "md", "lg"],
      table: { defaultValue: { summary: "md" } },
    },
    pill: {
      description: "Bordes totalmente redondeados.",
      control: "boolean",
    },
  },
  args: {
    children: "Badge",
    variant: "brand",
    size: "md",
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Variantes: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-2">
      <Badge variant="brand">Brand</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="success">Success</Badge>
      <Badge variant="warning">Warning</Badge>
      <Badge variant="danger">Danger</Badge>
      <Badge variant="info">Info</Badge>
      <Badge variant="neutral">Neutral</Badge>
    </div>
  ),
};

export const Tallas: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-items-center ig-gap-2">
      <Badge size="sm">Small</Badge>
      <Badge size="md">Medium</Badge>
      <Badge size="lg">Large</Badge>
    </div>
  ),
};

export const Pill: Story = {
  args: { children: undefined },
  parameters: {
    docs: {
      description: {
        story: "Las de `Variantes`, con los extremos redondos.",
      },
    },
  },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-2">
      <Badge pill variant="brand">Brand</Badge>
      <Badge pill variant="secondary">Secondary</Badge>
      <Badge pill variant="success">Success</Badge>
      <Badge pill variant="warning">Warning</Badge>
      <Badge pill variant="danger">Danger</Badge>
      <Badge pill variant="info">Info</Badge>
    </div>
  ),
};

export const Outline: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-gap-2">
      <Badge appearance="outline" variant="brand">
        Brand
      </Badge>
      <Badge appearance="outline" variant="success">
        Success
      </Badge>
      <Badge appearance="outline" variant="warning">
        Warning
      </Badge>
      <Badge appearance="outline" variant="danger">
        Danger
      </Badge>
      <Badge appearance="outline" variant="neutral">
        Neutral
      </Badge>
    </div>
  ),
};

export const Dot: Story = {
  args: { children: undefined },
  parameters: {
    docs: {
      description: {
        story:
          "Con `dot` se ve un punto, en tres tallas. Lo que indica lo dicen los hijos, que se leen pero no se ven.",
      },
    },
  },
  render: () => (
    <div className="ig-flex ig-items-center ig-gap-3">
      <span>
        Ana Gil <Badge dot variant="success">Conectada</Badge>
      </span>
      <span>
        Luis Paz <Badge dot variant="warning">Ausente</Badge>
      </span>
      <span>
        Eva Ruiz <Badge dot variant="secondary">Desconectada</Badge>
      </span>
      <span>
        Buzón{" "}
        <Badge dot size="lg" variant="danger">
          {3} mensajes nuevos
        </Badge>
      </span>
    </div>
  ),
};

export const ConContador: Story = {
  name: "Con contador",
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-items-center ig-gap-3">
      <span>
        Mensajes <Badge pill>12</Badge>
      </span>
      <span>
        Errores{" "}
        <Badge pill variant="danger">
          3
        </Badge>
      </span>
      <span>
        Pendientes{" "}
        <Badge pill variant="warning">
          7
        </Badge>
      </span>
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
  render: () => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <MatrixGrid
        variants={["neutral", ...VARIANTS_LIST]}
        renderRow={(v) => (
          <>
            <Badge variant={v as Variant}>solid</Badge>
            <Badge variant={v as Variant} appearance="outline">
              outline
            </Badge>
            <Badge variant={v as Variant} pill>
              pill
            </Badge>
            <Badge variant={v as Variant} dot>
              {v}
            </Badge>
            <Badge variant={v as Variant} size="sm">
              sm
            </Badge>
            <Badge variant={v as Variant} size="lg">
              lg
            </Badge>
          </>
        )}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const badges = canvasElement.querySelectorAll(".ig-badge");
    await expect(badges.length).toBeGreaterThan(30);
  },
};
