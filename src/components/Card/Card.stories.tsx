import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  CardImage,
  CardDivider,
} from "./index";
import { Button } from "@/components/Button";

// Imagen de demo embebida (data URI SVG, gradiente Vitreus→Axis con un patrón
// ligero). Sin placehold.co — sin dependencias externas en el catálogo.
const demoImage =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300">` +
      `<defs>` +
        `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
          `<stop offset="0%" stop-color="#3ae2f7"/>` +
          `<stop offset="100%" stop-color="#d2bff7"/>` +
        `</linearGradient>` +
        `<pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse">` +
          `<circle cx="20" cy="20" r="1.2" fill="#0c1515" opacity="0.18"/>` +
        `</pattern>` +
      `</defs>` +
      `<rect width="600" height="300" fill="url(#g)"/>` +
      `<rect width="600" height="300" fill="url(#p)"/>` +
    `</svg>`,
  );

const meta = {
  title: "Componentes/Card",
  component: Card,
  subcomponents: { CardHeader, CardBody, CardFooter, CardImage, CardDivider },
  parameters: {
    docs: {
      description: {
        component:
          "Una caja para agrupar contenido, con `CardHeader`, `CardBody`, `CardFooter`, `CardImage` y `CardDivider` dentro. Con `asChild` la card es tu elemento: un `<article>`, un enlace o un `<button>`.",
      },
    },
  },
  argTypes: {
    asChild: { control: false },
    variant: {
      control: "select",
      options: ["brand", "secondary", "success", "warning", "danger", "info", "neutral"],
      table: { defaultValue: { summary: "neutral" } },
    },
    appearance: {
      control: "select",
      options: ["outline", "soft"],
      table: { defaultValue: { summary: "outline" } },
    },
    elevated: { control: "boolean" },
    glass: { control: "boolean" },
    interactive: { control: "boolean" },
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "Por defecto",
  render: (args) => (
    <Card {...args} className="ig-story-card-md">
      <CardBody>Contenido simple de la card.</CardBody>
    </Card>
  ),
};

export const Compuesta: Story = {
  render: () => (
    <Card className="ig-story-card-lg" elevated>
      <CardHeader>
        <strong>Título de la card</strong>
      </CardHeader>
      <CardBody>
        Aquí va el contenido. Puede tener varios párrafos, listas, etc.
      </CardBody>
      <CardDivider />
      <CardBody>
        Otra parte, separada de la primera.
      </CardBody>
      <CardFooter>
        <Button size="sm">Acción</Button>
      </CardFooter>
    </Card>
  ),
};

export const Variantes: Story = {
  render: () => (
    <div className="ig-story-stack ig-story-stack--md">
      <Card variant="brand">
        <CardBody>brand (outline)</CardBody>
      </Card>
      <Card variant="success" appearance="soft">
        <CardBody>success soft</CardBody>
      </Card>
      <Card variant="danger" elevated>
        <CardBody>danger, elevated</CardBody>
      </Card>
      <Card variant="info" glass>
        <CardBody>info, glass</CardBody>
      </Card>
    </div>
  ),
};

export const ConImagen: Story = {
  name: "Con imagen",
  render: () => (
    <Card className="ig-story-card-md" elevated>
      <CardImage src={demoImage} alt="" />
      <CardBody>
        <strong>Card con imagen</strong>
        <p>Va la primera, y sigue la curva de las esquinas.</p>
      </CardBody>
    </Card>
  ),
};

export const Interactiva: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Una card que se pulsa entera: con `asChild` es un `<button>` o un enlace, y `interactive` la levanta al pasar el puntero. Su nombre es el texto de dentro; si le pones `aria-label`, tiene que contener ese texto.",
      },
    },
  },
  render: () => (
    <div className="ig-story-stack ig-story-stack--md">
      <Card asChild interactive elevated>
        <button type="button">
          <CardBody>Plan básico</CardBody>
        </button>
      </Card>
      <Card asChild interactive variant="brand">
        <a href="#curso">
          <CardBody>Curso de React</CardBody>
        </a>
      </Card>
    </div>
  ),
};

export const EnlaceYBoton: Story = {
  name: "Enlace y botón",
  parameters: {
    docs: {
      description: {
        story:
          "Un enlace dentro de un botón, o un botón dentro de un enlace, no funciona. Si la card lleva las dos cosas, el enlace la ocupa entera con un `::after` (`content: \"\"; position: absolute; inset: 0`) y el botón se queda por encima con `ig-relative`.",
      },
    },
  },
  render: () => (
    <Card interactive className="ig-story-card-md">
      <CardBody>
        <h3>
          <a href="#curso" className="ig-story-card-link">Curso de React</a>
        </h3>
        <p>Doce lecciones, unas tres horas.</p>
        <Button size="sm" appearance="outline" className="ig-relative">
          Guardar
        </Button>
      </CardBody>
    </Card>
  ),
};

/** Con `asChild` la card es tu elemento: aquí, un `<article>`. */
export const ComoArticulo: Story = {
  name: "Como artículo",
  render: () => (
    <Card asChild elevated className="ig-story-card-md">
      <article>
        <CardHeader>Tortilla de patatas</CardHeader>
        <CardBody>Seis huevos, medio kilo de patatas y una cebolla.</CardBody>
      </article>
    </Card>
  ),
};

// El anillo de foco sobre una card con fondo de color.
export const PruebaFoco: Story = {
  name: "Prueba: foco",
  tags: ["!autodocs"],
  parameters: {
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
      },
    },
  },
  render: () => (
    <div style={{ display: "grid", gap: "1rem", maxWidth: 320 }}>
      <Card asChild interactive variant="brand" appearance="soft">
        <button type="button" data-testid="card-focus-target">
          <CardBody>Foco con Tab para ver el ring</CardBody>
        </button>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector<HTMLElement>(
      '[data-testid="card-focus-target"]',
    );
    el?.focus();
    // Pequeño delay para que el browser pinte el focus ring antes de
    // que axe lo evalúe.
    await new Promise((r) => setTimeout(r, 50));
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
    <div
      style={{
        display: "grid",
        gap: "1rem",
        gridTemplateColumns: "repeat(2, 1fr)",
      }}
    >
      {(
        ["brand", "secondary", "success", "warning", "danger", "info"] as const
      ).map((v) => (
        <div key={v} style={{ display: "grid", gap: "0.5rem" }}>
          <Card variant={v}>
            <CardBody>{v} default</CardBody>
          </Card>
          <Card variant={v} appearance="soft">
            <CardBody>{v} soft</CardBody>
          </Card>
          <Card variant={v} elevated>
            <CardBody>{v} elevated</CardBody>
          </Card>
          <Card variant={v} glass>
            <CardBody>{v} glass</CardBody>
          </Card>
          <Card variant={v} appearance="soft" glass>
            <CardBody>{v} soft, glass</CardBody>
          </Card>
        </div>
      ))}
      <Card asChild interactive>
        <button type="button">
          <CardBody>interactive</CardBody>
        </button>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const cards = canvasElement.querySelectorAll(".ig-card");
    await expect(cards.length).toBeGreaterThan(20);
  },
};
