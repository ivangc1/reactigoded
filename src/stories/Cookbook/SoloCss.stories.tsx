import type { Meta, StoryObj } from "@storybook/react-vite";
import design from "@/styles/igoded-design.css?inline";
import tokens from "@/styles/igoded-tokens.css?raw";
import utilities from "@/styles/igoded-utilities.css?raw";
import { createGenerator } from "@/tools/generator";
import { staticSheet } from "@/tools/staticSheets";
import pagina from "./solo-css.html?raw";

/**
 * Una página HTML, sin React ni build (`docs/decisions/H-07-state-css-and-future.md`): `solo-css.html`, con las hojas
 * del repo en el sitio de las publicadas.
 */
const generator = createGenerator({ tokens, utilities });
const demo = pagina
  .replaceAll(
    /<link rel="stylesheet" href="\S+\/dist\/styles\/(?:prefixes\/([\w-]+)|igoded-design)\.css" \/>/g,
    (_, prefix?: string) => `<style>${prefix ? staticSheet(generator, prefix) : design}</style>`,
  )
  // Lo mismo que en `.storybook/storybook.css`: aquí dentro no se pinta el hueco de la barra.
  .replace("</head>", "<style>html { scrollbar-gutter: auto; }</style></head>");

const meta = {
  title: "Cookbook/Solo con HTML y CSS",
  parameters: {
    docs: {
      description: {
        component:
          "Una página HTML con las clases del DS, sin React, sin Tailwind y sin build. Las que llevan prefijo (`hover:`, `md:`, `peer-checked:`…) salen de `reactigoded/styles/prefixes/*.css`, un fichero por cada uno. Con Node, `npx reactigoded prefixes pagina.html -o clases.css` hace un fichero solo con las que usa la página. En «Fundamentos/CSS API pública», en «Clases con prefijo», está la lista entera.",
      },
      source: { code: pagina, language: "html" },
    },
    layout: "padded",
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const PaginaDeEjemplo: Story = {
  name: "Página de ejemplo",
  render: () => (
    <iframe
      srcDoc={demo}
      style={{ width: "100%", height: 440, border: "1px solid var(--ig-border-default)", borderRadius: 8 }}
      title="Página de ejemplo hecha solo con HTML y CSS"
    />
  ),
};
