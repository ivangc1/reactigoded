// La override `.storybook/main.{js,cjs,mjs,ts}` de .oxlintrc.json, relativa a la fixture.
// La regla lee el package.json del directorio de trabajo: el check corre desde la raíz.
import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: [],
  addons: ["@storybook/addon-sonda-no-instalada"], // [S11] storybook(no-uninstalled-addons)
  framework: { name: "@storybook/react-vite", options: {} },
};

export default config;
