import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { useState } from "react";
import { Pagination } from "./Pagination";

const meta = {
  title: "Componentes/Pagination",
  component: Pagination,
  parameters: {
    docs: {
      description: {
        component:
          "Para ir de una página a otra: «Anterior», «Siguiente» y los números, con «…» donde no caben todos. La página en la que estás lleva `aria-current=\"page\"`. Si «Anterior» o «Siguiente» se apaga con el foco puesto, el foco pasa a esa página.",
      },
    },
  },
  argTypes: {
    page: { control: "number" },
    totalPages: { control: "number" },
    siblingCount: { control: "number" },
    variant: {
      control: "select",
      options: [
        undefined,
        "brand",
        "secondary",
        "success",
        "warning",
        "danger",
        "info",
      ],
    },
  },
  args: {
    page: 3,
    totalPages: 10,
    siblingCount: 1,
    onPageChange: fn(),
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Corta: Story = {
  args: { page: 2, totalPages: 5 },
};

export const Larga: Story = {
  args: { page: 12, totalPages: 25 },
};

export const Brand: Story = {
  args: { variant: "brand", page: 4, totalPages: 10 },
};

export const ConFlechas: Story = {
  name: "Con flechas",
  args: { page: 4, prevIcon: "‹", nextIcon: "›" },
  parameters: {
    docs: {
      description: {
        story: "Se ven las flechas; un lector de pantalla sigue oyendo «Anterior» y «Siguiente».",
      },
    },
  },
};

export const ConEnlaces: Story = {
  name: "Con enlaces",
  args: { page: 1, getPageHref: (page) => `#pagina-${String(page)}` },
  parameters: {
    docs: {
      description: {
        story:
          "Con `getPageHref`, las páginas son enlaces: se abren en otra pestaña, se copian y los sigue un buscador. Con `onPageChange`, un clic normal lo llama en vez de ir a la dirección.",
      },
    },
  },
};

export const Controlada: Story = {
  parameters: {
    docs: {
      description: {
        story: "Con `page`, la página la lleva tu app: guárdala en `onPageChange`, o no se mueve.",
      },
    },
  },
  render: () => {
    function Demo() {
      const [page, setPage] = useState(1);
      return (
        <Pagination
          page={page}
          totalPages={15}
          onPageChange={setPage}
          variant="brand"
        />
      );
    }
    return <Demo />;
  },
};

export const SeLlevaSola: Story = {
  name: "Se lleva sola",
  parameters: {
    docs: {
      description: {
        story:
          "Con `defaultPage`, la página la lleva el componente. `onPageChange` es opcional: sirve para enterarte.",
      },
    },
  },
  // Sin la `page` de los args.
  render: () => (
    <Pagination defaultPage={1} totalPages={15} variant="brand" />
  ),
};

// Con `defaultPage`, y no con la `page` de los args, para que al pulsar se mueva.
export const PruebaPulsar: Story = {
  name: "Prueba: pulsar",
  tags: ["!autodocs"],
  render: (args) => (
    <Pagination
      defaultPage={3}
      totalPages={10}
      siblingCount={1}
      onPageChange={args.onPageChange}
    />
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const active = canvas.getByRole("button", { current: "page" });
    await expect(active).toHaveAccessibleName(/3/);
    await userEvent.click(canvas.getByRole("button", { name: /página 4/i }));
    await expect(args.onPageChange).toHaveBeenCalledWith(4);
    await expect(
      canvas.getByRole("button", { current: "page" }),
    ).toHaveAccessibleName(/4/);
    await userEvent.click(canvas.getByRole("button", { name: /siguiente/i }));
    await expect(args.onPageChange).toHaveBeenCalledWith(5);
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
    // aria-label único por instancia (axe rule landmark-unique).
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <Pagination
        aria-label="Paginación corta"
        page={1}
        totalPages={3}
        onPageChange={() => {}}
      />
      <Pagination
        aria-label="Paginación larga con ellipsis"
        page={6}
        totalPages={20}
        onPageChange={() => {}}
      />
      <Pagination
        aria-label="Paginación primera página"
        page={1}
        totalPages={10}
        onPageChange={() => {}}
      />
      <Pagination
        aria-label="Paginación última página"
        page={10}
        totalPages={10}
        onPageChange={() => {}}
      />
      <Pagination
        aria-label="Paginación brand"
        variant="brand"
        page={3}
        totalPages={7}
        onPageChange={() => {}}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const navs = canvasElement.querySelectorAll('nav[aria-label^="Paginación"]');
    await expect(navs.length).toBe(5);
  },
};
