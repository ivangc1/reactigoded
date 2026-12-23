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
          "`<nav>` paginador con botones Anterior/Siguiente y elipsis automáticas. La página activa lleva `aria-current=\"page\"`. En los extremos, si Anterior o Siguiente se deshabilita con el foco puesto, el foco pasa a la página actual.",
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

export const PorDefecto: Story = {};

export const Small: Story = {
  args: { page: 2, totalPages: 5 },
};

export const Larga: Story = {
  args: { page: 12, totalPages: 25 },
};

export const Brand: Story = {
  args: { variant: "brand", page: 4, totalPages: 10 },
};

export const ConFlechas: Story = {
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

export const Interactiva: Story = {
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

export const Uncontrolled: Story = {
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

export const PageClickInteraction: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Pulsar una página la elige y llama a `onPageChange`. Con `page` y sin actualizarla en el padre no se movería: ver `Interactiva`.",
      },
    },
  },
  // Uncontrolled: defaultPage (no page) para que los clicks se queden.
  // Render explícito para no heredar `page: 3` del meta args. El spread
  // condicional de onPageChange satisface exactOptionalPropertyTypes
  // (el tipo inferido de args.onPageChange es `Mock | undefined`).
  render: (args) => (
    <Pagination
      defaultPage={3}
      totalPages={10}
      siblingCount={1}
      {...(args.onPageChange ? { onPageChange: args.onPageChange } : {})}
    />
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // La página activa inicial lleva aria-current="page".
    const active = canvas.getByRole("button", { current: "page" });
    await expect(active).toHaveAccessibleName(/3/);
    // Click en página 4 (sibling visible con page=3 y siblingCount=1).
    await userEvent.click(canvas.getByRole("button", { name: /página 4/i }));
    await expect(args.onPageChange).toHaveBeenCalledWith(4);
    // Tras el click, la página activa pasa a 4 (uncontrolled persiste).
    await expect(
      canvas.getByRole("button", { current: "page" }),
    ).toHaveAccessibleName(/4/);
    // Click en "Siguiente" (avanza a 5).
    await userEvent.click(canvas.getByRole("button", { name: /siguiente/i }));
    await expect(args.onPageChange).toHaveBeenCalledWith(5);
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
