import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { PaginaConBarra } from "./PaginaConBarra";
import codigo from "./PaginaConBarra.tsx?raw";

const meta = {
  title: "Cookbook/Página con barra lateral",
  component: PaginaConBarra,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Una `Navbar` pegada arriba y una `Sidebar` debajo, que se queda en la pantalla al bajar. En una pantalla pequeña la barra empieza plegada, para no quitarle el sitio al contenido.",
      },
      source: { code: codigo.replace("@/index", "reactigoded"), language: "tsx" },
    },
  },
} satisfies Meta<typeof PaginaConBarra>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EnUnaPantallaPequena: Story = {
  name: "En una pantalla pequeña",
  globals: { viewport: { value: "mobile2" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { expanded: false })).toBeVisible();
  },
};
