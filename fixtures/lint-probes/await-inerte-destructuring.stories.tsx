// storybook(await-interactions) INERTE (documentado; no es el comportamiento deseado):
// `storybook/test` sí es el último import, pero `const [abierto] = useState(...)` es un
// VariableDeclarator con destructuring y apaga el flag de la regla para todo el fichero
// (ver await-dispara.stories.tsx). La guarda real es typescript(no-floating-promises).
// Si un bump del plugin lo corrige, esta sonda empieza a disparar: vuelve a sembrar.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { userEvent } from "storybook/test";

function Panel() {
  const [abierto] = useState(true);
  return <p>{abierto ? "sí" : "no"}</p>;
}

const meta = { title: "Sondas/AwaitInerteDestructuring", component: Panel } satisfies Meta<typeof Panel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InerteDestructuring: Story = {
  play: ({ canvasElement }) => {
    userEvent.click(canvasElement); // [S13n-destructuring] solo typescript(no-floating-promises)
  },
};
