// Sondas del plugin JS eslint-plugin-storybook (flat/recommended) y de jest-dom en stories.
// No las carga Storybook: su glob de stories es ../src/**.
import type { Meta, StoryObj } from "@storybook/react"; // [S01] storybook(no-renderer-packages)
import { useState } from "react";
import { expect } from "vitest";
import { within } from "@testing-library/dom"; // [S02] storybook(use-storybook-testing-library)

function Boton() {
  return <button type="button">b</button>;
}

const meta = {
  title: "Sondas/Storybook",
  component: Boton,
} satisfies Meta<typeof Boton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  name: "Primary", // [S04] storybook(no-redundant-story-name) — warn
  play: ({ canvasElement }) => {
    const lienzo = within(canvasElement);
    expect(lienzo.getByRole("button").getAttribute("type")).toBe("button"); // [S06] storybook(use-storybook-expect) + [S07] jest-dom(prefer-to-have-attribute)
  },
};

export const Encadenada: Story = {
  play: async (ctx) => {
    const copia = { ...ctx };
    await Primary.play?.(copia); // [S09] storybook(context-in-play-function) — no recibe `ctx` ni `{ ...ctx }`
  },
};

export const ConHooks: Story = {
  render: () => {
    const [v] = useState(0); // [NEG V34n] react(rules-of-hooks) apagada en stories
    return <p>{v}</p>;
  },
};
