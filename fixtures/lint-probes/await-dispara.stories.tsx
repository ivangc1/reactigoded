// storybook(await-interactions) dispara aquí con eslint-plugin-storybook 11.0.7. La regla guarda
// un flag por fichero que (1) cada ImportDeclaration reasigna —gana el ÚLTIMO import— y (2)
// cualquier VariableDeclarator con destructuring (o llamado `userEvent`) apaga. Este fichero
// cumple las dos: `storybook/test` es el último import y no hay destructuring en declaraciones
// (`{ canvasElement }` es un parámetro). Con 10.6.11 no dispara: no reconoce `storybook/test`.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent } from "storybook/test";

function Boton() {
  return <button type="button">b</button>;
}

const meta = { title: "Sondas/AwaitDispara", component: Boton } satisfies Meta<typeof Boton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Dispara: Story = {
  play: ({ canvasElement }) => {
    userEvent.click(canvasElement); // [S13] storybook(await-interactions) desde 11.0.7 + typescript(no-floating-promises)
  },
};
