import { addons } from "storybook/manager-api";
import { create } from "storybook/theming/create";

// El marco de la web (menú, barra y panel), con los colores del tema oscuro. Van copiados de
// igoded-tokens.css porque aquí no valen las variables de CSS; `npm run test:hex-drift` avisa
// si dejan de coincidir. El tema de los ejemplos se cambia en la barra de herramientas.
const igodedTheme = create({
  base: "dark",

  brandTitle: "Igoded Design System",
  brandUrl: "https://igoded.es",
  brandTarget: "_self",

  colorPrimary: "#3ae2f7",
  colorSecondary: "#d2bff7",

  appBg: "#0c1515",
  appContentBg: "#101b1b",
  appPreviewBg: "#0c1515",
  appBorderColor: "rgba(196, 202, 218, 0.18)",
  appBorderRadius: 14,

  textColor: "#c4cada",
  textInverseColor: "#0c1515",
  textMutedColor: "rgba(196, 202, 218, 0.7)",

  barBg: "#101b1b",
  barTextColor: "#c4cada",
  barHoverColor: "#3ae2f7",
  barSelectedColor: "#3ae2f7",

  inputBg: "#101b1b",
  inputBorder: "rgba(196, 202, 218, 0.2)",
  inputTextColor: "#c4cada",
  inputBorderRadius: 10,

  fontBase:
    '"Saira", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  fontCode: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
});

addons.setConfig({
  theme: igodedTheme,
  sidebar: {
    showRoots: true,
  },
});
