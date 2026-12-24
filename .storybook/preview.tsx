import { withThemeByDataAttribute } from "@storybook/addon-themes";
import type { Preview } from "@storybook/react-vite";
import { lazy } from "react";

// Como lo monta quien usa la librería, con las dos hojas opcionales: el estilo del HTML nativo
// y las fuentes.
import "../src/styles/igoded-design.css";
import "../src/styles/igoded-reset.css";
import "../src/styles/igoded-fonts.css";
// Las clases con prefijo de los ejemplos, y los retoques a Storybook.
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
      // axe la trae apagada: lo que se pulsa mide 24 × 24 px, o está lejos de lo demás.
      config: { rules: [{ id: "target-size", enabled: true }] },
    },
    docs: {
      lang: "es",
      toc: { title: "En esta página", headingSelector: "h2, h3" },
      // Aparte, para que un ejemplo suelto no cargue lo de las páginas.
      container: lazy(() => import("./DocsPage")),
      components: {
        Stories: lazy(async () => ({ default: (await import("./DocsPage")).Ejemplos })),
      },
    },
  },
  initialGlobals: {
    a11y: {
      manual: false,
    },
  },
  tags: ["autodocs"],
  decorators: [
    // Un ejemplo suelto, sobre el fondo de la página o el elegido. No llevan caja los que ocupan
    // toda la ventana (`layout: "fullscreen"`) ni los de una página de documentación, que ya
    // les pone la suya.
    (Story, { globals, parameters, viewMode }) => {
      if (parameters["layout"] === "fullscreen" || viewMode === "docs") return <Story />;
      const { value = "base" } = globals["backgrounds"] as { value?: string };
      return (
        <div
          className="ig-rounded-md ig-p-6 ig-text-body"
          // Storybook deja 1rem alrededor.
          style={{ minHeight: "calc(100vh - 2rem)", background: backgrounds[value]?.value }}
        >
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
