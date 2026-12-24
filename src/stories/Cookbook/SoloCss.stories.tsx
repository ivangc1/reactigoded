import type { Meta, StoryObj } from "@storybook/react-vite";
import design from "@/styles/igoded-design.css?inline";
import disabled from "@/styles/state/disabled.css?inline";
import groupHover from "@/styles/state/group-hover.css?inline";
import hover from "@/styles/state/hover.css?inline";
import peerChecked from "@/styles/state/peer-checked.css?inline";
import peerInvalid from "@/styles/state/peer-invalid.css?inline";
import pagina from "./solo-css.html?raw";

/**
 * El caso de uso de `state.css` (`docs/decisions/H-07-state-css-and-future.md`): una
 * página HTML, sin React ni build. Es `solo-css.html`, con las hojas del repo en el
 * sitio de las publicadas.
 */
const hojas: Record<string, string> = {
  "igoded-design": design,
  "state/disabled": disabled,
  "state/group-hover": groupHover,
  "state/hover": hover,
  "state/peer-checked": peerChecked,
  "state/peer-invalid": peerInvalid,
};
const demo = pagina
  .replaceAll(
    /<link rel="stylesheet" href="\S+\/dist\/styles\/([\w/-]+)\.css" \/>/g,
    (_, hoja: string) => `<style>${hojas[hoja] ?? ""}</style>`,
  )
  // Lo mismo que en `.storybook/storybook.css`: aquí dentro no se pinta el hueco de la barra.
  .replace("</head>", "<style>html { scrollbar-gutter: auto; }</style></head>");

const meta = {
  title: "Cookbook/Solo con HTML y CSS",
  parameters: {
    docs: {
      description: {
        component:
          "Una página HTML con las clases del DS, sin React, sin Tailwind y sin build. Los estados (`hover:`, `group-hover:`, `peer-checked:`…) salen de `reactigoded/styles/state/*.css`, un fichero por cada uno. En una app de React no hacen falta: los componentes ya llevan los suyos. La lista entera está en «Fundamentos/CSS API pública», en «Estados».",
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
