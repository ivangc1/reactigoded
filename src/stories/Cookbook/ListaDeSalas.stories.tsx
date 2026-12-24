import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { ListaDeSalas } from "./ListaDeSalas";
import codigo from "./ListaDeSalas.tsx?raw";

const meta = {
  title: "Cookbook/Clases con prefijo",
  component: ListaDeSalas,
  parameters: {
    docs: {
      description: {
        component:
          "Con un prefijo, una clase suelta solo hace efecto en su momento: `lg:` desde un ancho de pantalla, `@sm:` desde un ancho de la caja que la contiene y `group-hover:` con el puntero encima del enlace. Las escribe un plugin, `reactigoded/vite` o `reactigoded/postcss`, solo con las que usa tu código. En «Fundamentos/CSS API pública», en «Prefijos», está cómo ponerlo y la lista entera.",
      },
      source: { code: codigo.replace("@/index", "reactigoded"), language: "tsx" },
    },
  },
} satisfies Meta<typeof ListaDeSalas>;

export default meta;
type Story = StoryObj<typeof meta>;

const columnas = (lista: HTMLElement) => getComputedStyle(lista).gridTemplateColumns.split(" ").length;

export const EnUnaPantallaGrande: Story = {
  name: "En una pantalla grande",
  play: async ({ canvas }) => {
    await expect(columnas(canvas.getByRole("list"))).toBe(3);
  },
};

export const EnUnMovil: Story = {
  name: "En un móvil",
  globals: { viewport: { value: "mobile2" } },
  play: async ({ canvas }) => {
    await expect(columnas(canvas.getByRole("list"))).toBe(1);
  },
};
