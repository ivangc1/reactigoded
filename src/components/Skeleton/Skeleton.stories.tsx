import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Skeleton, SkeletonContainer } from "./Skeleton";

const meta = {
  title: "Componentes/Skeleton",
  component: Skeleton,
  subcomponents: { SkeletonContainer },
  parameters: {
    docs: {
      description: {
        component:
          "El hueco de algo que está cargando, con la forma de lo que va a salir en su sitio. Los huecos entre uno y otro los pone la caja en la que van; para otras medidas, `style`.",
      },
    },
  },
  argTypes: {
    shape: {
      control: "select",
      options: ["text", "title", "avatar", "card", "image", "button"],
    },
    size: {
      description: "Con `shape=\"avatar\"`, el del `Avatar` que va a salir en su sitio.",
      control: "select",
      options: [undefined, "xs", "sm", "md", "lg", "xl", "2xl"],
    },
  },
  args: { shape: "text" },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Formas: Story = {
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      <Skeleton shape="title" />
      <Skeleton />
      <Skeleton style={{ width: "80%" }} />
      <Skeleton style={{ width: "60%" }} />
      <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
        <Skeleton shape="avatar" />
        <div className="ig-flex ig-flex-col ig-gap-2 ig-flex-1">
          <Skeleton />
          <Skeleton style={{ width: "70%" }} />
        </div>
      </div>
      <Skeleton shape="image" style={{ height: 140 }} />
      <Skeleton shape="button" />
    </div>
  ),
};

export const Tallas: Story = {
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
      <Skeleton shape="avatar" size="xs" />
      <Skeleton shape="avatar" size="sm" />
      <Skeleton shape="avatar" />
      <Skeleton shape="avatar" size="lg" />
      <Skeleton shape="avatar" size="xl" />
      <Skeleton shape="avatar" size="2xl" />
    </div>
  ),
};

export const Card: Story = {
  args: { shape: "card", style: { width: 280, height: 180 } },
};

export const EnGrupo: Story = {
  name: "En grupo",
  parameters: {
    docs: {
      description: {
        story:
          "`SkeletonContainer` dice una vez que el grupo está cargando, con el texto de `aria-label`. No añade ninguna caja.",
      },
    },
  },
  render: () => (
    <SkeletonContainer aria-label="Cargando perfil de usuario">
      <div className="ig-grid ig-gap-4 ig-max-w-sm">
        <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
          <Skeleton shape="avatar" />
          <div className="ig-flex ig-flex-col ig-gap-2 ig-flex-1">
            <Skeleton shape="title" />
            <Skeleton style={{ width: "60%" }} />
          </div>
        </div>
        <Skeleton />
        <Skeleton style={{ width: "80%" }} />
      </div>
    </SkeletonContainer>
  ),
  play: async ({ canvasElement }) => {
    // Un solo aviso, y ninguno de los bloques se oye.
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(
      "Cargando perfil de usuario",
    );
  },
};

export const VariosGrupos: Story = {
  name: "Varios grupos",
  parameters: {
    docs: {
      description: {
        story:
          "Si cada parte de la página carga por su cuenta, cada una con su `SkeletonContainer`: se oyen por turno.",
      },
    },
  },
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      <SkeletonContainer aria-label="Cargando las noticias">
        <Skeleton shape="title" />
        <Skeleton />
      </SkeletonContainer>
      <SkeletonContainer aria-label="Cargando los avisos">
        <Skeleton shape="avatar" />
        <Skeleton />
      </SkeletonContainer>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const zonas = within(canvasElement).getAllByRole("status");
    await expect(zonas.map((zona) => zona.textContent)).toEqual([
      "Cargando las noticias",
      "Cargando los avisos",
    ]);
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
    <div style={{ display: "grid", gap: "1rem", maxWidth: 400 }}>
      <Skeleton shape="title" />
      <Skeleton />
      <Skeleton style={{ width: "80%" }} />
      <Skeleton style={{ width: "60%" }} />
      <Skeleton shape="avatar" />
      <Skeleton shape="avatar" size="xl" />
      <Skeleton shape="image" style={{ height: 120 }} />
      <Skeleton shape="card" style={{ height: 160 }} />
      <Skeleton shape="button" />
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <Skeleton shape="avatar" />
        <div style={{ flex: 1, display: "grid", gap: "0.25rem" }}>
          <Skeleton style={{ width: "60%" }} />
          <Skeleton style={{ width: "40%" }} />
        </div>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const skeletons = canvasElement.querySelectorAll(".ig-skeleton");
    await expect(skeletons.length).toBeGreaterThan(8);
  },
};
