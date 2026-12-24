import type { Preview } from "@storybook/react-vite";
import { withThemeByDataAttribute } from "@storybook/addon-themes";

// Como lo monta quien usa la librería, con las dos hojas opcionales: el estilo del HTML nativo
// y las fuentes.
import "../src/styles/igoded-design.css";
import "../src/styles/igoded-reset.css";
import "../src/styles/igoded-fonts.css";
// Las clases `ig-story-*` y `ig-foundation-*`, que no se publican.
import "./storybook.css";

/** Los fondos que se eligen en la barra de herramientas. */
const backgrounds = Object.fromEntries(
  ["base", "surface", "elevated", "muted", "sunken"].map((name) => [
    name,
    { name, value: `var(--ig-bg-${name})` },
  ]),
);

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: { options: backgrounds },
    layout: "padded",
    a11y: {
      // Un fallo de accesibilidad hace fallar la prueba de su story.
      test: "error",
    },
    docs: {
      toc: true,
    },
  },
  initialGlobals: {
    a11y: {
      manual: false,
    },
  },
  tags: ["autodocs"],
  decorators: [
    // Cada ejemplo, sobre el fondo de la página o el elegido. Los que ocupan toda la
    // ventana (`layout: "fullscreen"`) no llevan caja.
    (Story, { globals, parameters }) => {
      if (parameters["layout"] === "fullscreen") return <Story />;
      const { value = "base" } = globals["backgrounds"] as { value?: string };
      return (
        <div className="ig-story-canvas" style={{ background: backgrounds[value]?.value }}>
          <Story />
        </div>
      );
    },
    withThemeByDataAttribute({
      themes: { light: "light", dark: "dark" },
      // Se cambia en la barra de herramientas.
      defaultTheme: "dark",
      attributeName: "data-theme",
      parentSelector: "html",
    }),
  ],
};

export default preview;
