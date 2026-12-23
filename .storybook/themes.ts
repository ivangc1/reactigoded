import { create } from "storybook/theming/create";

/**
 * Los colores de la web. Están copiados de igoded-tokens.css, porque aquí no valen las variables
 * de CSS; `npm run test:hex-drift` avisa si dejan de coincidir.
 */
const colores = {
  light: {
    base: "#faf9fc",
    text: "#243154",
    muted: "#5e5667",
    border: "#8870a0",
    brand: "#053a40",
    secondary: "#411271",
  },
  dark: {
    base: "#0c1515",
    text: "#c4cada",
    muted: "#7e9696",
    border: "#507878",
    brand: "#3ae2f7",
    secondary: "#d2bff7",
  },
};

const tema = (base: "light" | "dark") => {
  const color = colores[base];
  return create({
    base,

    brandTitle: "Igoded Design System",
    brandUrl: "https://igoded.es",
    brandTarget: "_self",

    colorPrimary: color.brand,
    colorSecondary: color.secondary,

    appBg: color.base,
    appContentBg: color.base,
    appPreviewBg: color.base,
    appBorderColor: color.border,
    appBorderRadius: 8,

    textColor: color.text,
    textInverseColor: color.base,
    textMutedColor: color.muted,

    barBg: color.base,
    barTextColor: color.text,
    barHoverColor: color.brand,
    barSelectedColor: color.brand,

    inputBg: color.base,
    inputBorder: color.border,
    inputTextColor: color.text,
    inputBorderRadius: 8,

    fontBase: '"Saira", system-ui, sans-serif',
    fontCode: '"JetBrains Mono", ui-monospace, monospace',
  });
};

export const light = tema("light");
export const dark = tema("dark");
