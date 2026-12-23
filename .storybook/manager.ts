import { addons } from "storybook/manager-api";
import { dark } from "./themes";

// El menú, la barra y el panel van siempre en oscuro. El tema de los ejemplos y de las páginas
// se cambia en la barra de herramientas.
addons.setConfig({
  theme: dark,
  sidebar: {
    showRoots: true,
  },
});
