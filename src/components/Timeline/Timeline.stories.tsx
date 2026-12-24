import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Button } from "@/components/Button";
import { Timeline, TimelineItem } from "./index";

const meta = {
  title: "Componentes/Timeline",
  component: Timeline,
  subcomponents: { TimelineItem },
  parameters: {
    docs: {
      description: {
        component:
          "Lista de eventos en orden: `Timeline` es una `<ol>` y `TimelineItem`, un `<li>`. Cada evento lleva `date`, `title` y `description`, y debajo sus `children`. El punto es de color `secondary`, o del que diga `dotVariant`.",
      },
    },
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "Por defecto",
  args: { "aria-label": "Historial de proyecto" },
  render: (args) => (
    <Timeline {...args}>
      <TimelineItem
        date="15 Nov 2024"
        title="Inicio del proyecto"
        description="Se aprueba el alcance y se planifica el primer sprint."
      />
      <TimelineItem
        date="01 Dic 2024"
        title="MVP en producción"
        description="Despliegue inicial detrás de feature flag."
        dotVariant="success"
      />
      <TimelineItem
        date="22 Dic 2024"
        title="Incidente de latencia"
        description="Mitigación con rollback parcial."
        dotVariant="warning"
      />
      <TimelineItem
        date="14 Ene 2025"
        title="Rollout completo"
        description="Activación al 100% de tráfico."
        dotVariant="brand"
      />
    </Timeline>
  ),
};

export const ConIconosEnElPunto: Story = {
  name: "Con iconos en el punto",
  render: () => (
    <Timeline aria-label="Pasos">
      <TimelineItem
        date="Paso 1"
        title="Configurar entorno"
        description="Instalar dependencias y variables."
        dotContent="1"
        dotVariant="brand"
      />
      <TimelineItem
        date="Paso 2"
        title="Ejecutar migraciones"
        description="Prisma + datos iniciales."
        dotContent="2"
        dotVariant="brand"
      />
      <TimelineItem
        date="Paso 3"
        title="Verificar"
        description="Healthcheck y smoke tests."
        dotContent="✓"
        dotVariant="success"
      />
    </Timeline>
  ),
};

export const ConContenidoDebajo: Story = {
  name: "Con contenido debajo",
  render: () => (
    <Timeline aria-label="Versiones">
      <TimelineItem date="v1.2.0 — 20 Ene 2025" title="Soporte multi-idioma" dotVariant="brand">
        <ul>
          <li>EN, ES, FR</li>
          <li>Detección automática</li>
        </ul>
      </TimelineItem>
      <TimelineItem
        date="v1.1.0 — 02 Ene 2025"
        title="Mejoras de rendimiento"
        description="Las listas largas cargan en la mitad de tiempo."
        dotVariant="secondary"
      >
        <Button size="sm">Ver las medidas</Button>
      </TimelineItem>
    </Timeline>
  ),
};

export const Variantes: Story = {
  render: () => (
    <Timeline aria-label="Variantes">
      <TimelineItem date="sin dotVariant" title="Como secondary" />
      <TimelineItem date="brand" title="Brand" dotVariant="brand" />
      <TimelineItem date="secondary" title="Secondary" dotVariant="secondary" />
      <TimelineItem date="success" title="Success" dotVariant="success" />
      <TimelineItem date="warning" title="Warning" dotVariant="warning" />
      <TimelineItem date="danger" title="Danger" dotVariant="danger" />
      <TimelineItem date="info" title="Info" dotVariant="info" />
    </Timeline>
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
    <div style={{ display: "grid", gap: "2rem" }}>
      <div>
        <strong>Variantes</strong>
        <Timeline aria-label="Timeline variantes">
          <TimelineItem
            date="sin dotVariant"
            title="Como secondary"
            description="Sin dotVariant"
          />
          <TimelineItem
            date="brand"
            title="Brand"
            description="Variante brand"
            dotVariant="brand"
          />
          <TimelineItem
            date="secondary"
            title="Secondary"
            description="Variante secondary"
            dotVariant="secondary"
          />
          <TimelineItem
            date="success"
            title="Success"
            description="Variante success"
            dotVariant="success"
          />
          <TimelineItem
            date="warning"
            title="Warning"
            description="Variante warning"
            dotVariant="warning"
          />
          <TimelineItem
            date="danger"
            title="Danger"
            description="Variante danger"
            dotVariant="danger"
          />
          <TimelineItem
            date="info"
            title="Info"
            description="Variante info"
            dotVariant="info"
          />
        </Timeline>
      </div>
      <div>
        <strong>Con un número en el punto y algo debajo</strong>
        <Timeline aria-label="Timeline con números">
          <TimelineItem date="v1.0.0" title="Release inicial" dotContent="1" dotVariant="brand" />
          <TimelineItem date="v1.1.0" title="Mejoras" dotContent="2" dotVariant="success">
            <Button size="sm">Ver los cambios</Button>
          </TimelineItem>
        </Timeline>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const items = canvasElement.querySelectorAll(".ig-timeline-item");
    await expect(items.length).toBeGreaterThanOrEqual(9);
  },
};
