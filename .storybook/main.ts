import type { StorybookConfig } from "@storybook/react-vite";
import remarkGfm from "remark-gfm";

const config: StorybookConfig = {
  stories: [
    // Las páginas sin componente van en docs/. Un glob de `.mdx` en src/, donde no hay
    // ninguna, haría avisar a Storybook en cada arranque.
    "../docs/**/*.mdx",
    "../src/**/*.stories.@(ts|tsx|mdx)",
  ],
  addons: [
    {
      name: "@storybook/addon-docs",
      // Las tablas de las páginas de docs/: sin esto salen como texto, con sus barras.
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
    "@storybook/addon-a11y",
    "@storybook/addon-themes",
    "@storybook/addon-vitest",
  ],
  // Sin esto salen por carpetas, y `Menu` y `Tooltip`, que están en `floating/`, los últimos.
  storySorts: [
    {
      method: "alphabetical",
      order: [
        "Introducción",
        "Fundamentos",
        ["Design Tokens", "Paleta", "Contraste", "Espaciado", "Variantes", "CSS API pública"],
        "Componentes",
        "Cookbook",
      ],
    },
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  // Sin `project.json`, los metadatos que Storybook recoge para su telemetría. En Windows,
  // `storybook build` 11.0.7 con TypeScript 7.1 se cuelga a veces al generarlo: 9 de 29
  // builds con la caché de telemetría fría; sin él, ninguno de 23. El docgen lanza `tsc --api`
  // a la vez que Storybook lanza `git ls-files`, Windows le pasa a tsc.exe las tuberías de
  // git, y la salida de git no llega nunca a su fin. Se puede quitar cuando Storybook no
  // lance procesos a la vez que el docgen.
  core: { disableProjectJson: true },
  docs: {
    // Acaba en la dirección de cada página, así que sin acentos.
    defaultName: "Docs",
  },
  // El guion que pone el nombre de la web en la pestaña. Las metas van en manager-head.html.
  staticDirs: [{ from: "./static", to: "/static" }],
  managerHead: (head: string | undefined) => `
    ${head ?? ""}
    <script src="/static/manager-runtime.js" defer></script>
  `,
  // Las tablas de props las saca Storybook de los tipos, con TypeScript 7.1. Sin ajustes:
  // las opciones `typescript.reactDocgen*` son de otro docgen, que no funciona con esa
  // versión. Donde lo que saca no sirve, la story declara sus `argTypes` (`Accordion`,
  // `Chip`). Un tipo opcional sale como `T | undefined` si ya era una unión.
  viteFinal: (config, { configType }) => {
    // Solo al construir la web, donde no importa que haya trozos grandes: en las pruebas, otra
    // configuración hace que Vite prepare de nuevo las dependencias a mitad de la ejecución.
    if (configType !== "PRODUCTION") return config;
    config.build = { ...config.build, chunkSizeWarningLimit: 2000 };
    return config;
  },
};

export default config;
