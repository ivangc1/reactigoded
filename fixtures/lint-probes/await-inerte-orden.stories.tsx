// storybook(await-interactions) INERTE (documentado; no es el comportamiento deseado):
// `storybook/test` NO es el último import, y la regla solo mira el último (ver
// await-dispara.stories.tsx). Es el caso de las 38 stories del repo: ninguna importa
// `storybook/test` en último lugar. La guarda real es typescript(no-floating-promises).
// Si un bump del plugin lo corrige, esta sonda empieza a disparar: revisa entonces
// `npm run lint` (las play functions del repo quedarían cubiertas) y vuelve a sembrar.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent } from "storybook/test";
import { createElement } from "react";

function Boton() {
  return createElement("button", { type: "button" }, "b");
}

const meta = { title: "Sondas/AwaitInerteOrden", component: Boton } satisfies Meta<typeof Boton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InerteOrden: Story = {
  play: ({ canvasElement }) => {
    userEvent.click(canvasElement); // [S13n-orden] solo typescript(no-floating-promises)
  },
};
