import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: [
    // M-06 (beta.22): MDX de Foundations canónicamente en docs/. Un
    // componente con su propio MDX de docs usa la convención
    // `*.stories.mdx` (cubierta abajo) o lo pone en docs/. No hay `.mdx`
    // sueltos en src/, así que el glob `../src/**/*.mdx` se quitó: avisaba
    // "No story files found for the specified pattern: src/**/*.mdx" (#17).
    "../docs/**/*.mdx",
    "../src/**/*.stories.@(ts|tsx|mdx)",
  ],
  addons: [
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-themes",
    "@storybook/addon-vitest",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  // Sin `project.json` (metadatos de Storybook para telemetría; Chromatic
  // solo lo lee con `--storybook-build-dir`, que este repo no usa). Motivo:
  // en Windows, `storybook build` 11.0.7 con TypeScript 7.1 se cuelga de
  // forma intermitente cuando la caché de telemetría (dura 24 h) está fría.
  // Sin este ajuste y con la caché fría se colgaron 6 de 15 builds en una
  // medición y 3 de 14 en otra (Windows 11 ARM64); con él, ninguno de 23. El
  // worker de docgen lanza `tsc --api` (API nativa de TS 7.1, proceso vivo
  // todo el build) a la vez que el hilo principal lanza `git ls-files` para
  // `project.json`; Windows hereda las pipes de git en tsc.exe, git termina
  // pero su stdout nunca llega a EOF y el build no acaba. En Linux/macOS (CI)
  // no debería pasar, porque ahí los hijos no heredan esas pipes (no medido).
  // Quitar cuando Storybook no lance procesos desde el worker de docgen en
  // paralelo a los del hilo principal.
  core: { disableProjectJson: true },
  docs: {
    // ASCII evita unicode en URLs (`%C3%B3n`) que rompía bookmarks y SEO.
    // Las páginas MDX de Foundations sí están en español ("Fundamentos/...").
    defaultName: "Docs",
  },
  // staticDirs: copia `./.storybook/static/` a `storybook-static/static/`
  // durante el build. Necesario para que el script runtime externo
  // (manager-runtime.js, ver `managerHead` abajo) esté disponible vía
  // `<script src="/static/manager-runtime.js">`. Externalizar el script
  // permite CSP estricta (`script-src 'self'`) — antes era un bloque
  // inline que requería `'unsafe-inline'`.
  staticDirs: [{ from: "./static", to: "/static" }],
  // Script runtime del manager — referencia a archivo externo en
  // `.storybook/static/manager-runtime.js`. Comportamiento documentado
  // en el propio archivo (B-04 lang fix + dedupe + title rewrite).
  //
  // Las metas estáticas (title, description, OG, twitter, canonical,
  // theme-color) viven en `.storybook/manager-head.html` — único sitio.
  // NO duplicar aquí (era la causa raíz del bug B-05).
  managerHead: (head: string | undefined) => `
    ${head ?? ""}
    <script src="/static/manager-runtime.js" defer></script>
  `,
  // Docgen (Storybook 11): server-side docgen, que es el default
  // (`features.docgenServer`). Lee los tipos de props con el API nativo de
  // TypeScript 7.1 (`typescript/sync`) en el servidor y los sirve al
  // manager/Docs; en el preview ya no hay `component.__docgenInfo`.
  //
  // - NO hay bloque `typescript.reactDocgen*`: `reactDocgen`,
  //   `reactDocgenTypescriptOptions` y su `propFilter` solo los lee el
  //   builder docgen (react-docgen-typescript), deprecado en 11 y que se borra
  //   en 12. Con `docgenServer` activo eran config muerta, y
  //   react-docgen-typescript no funciona con TypeScript 7.x.
  // - El `propFilter` (ocultar HTMLAttributes/AriaAttributes/DOMAttributes)
  //   lo sustituye la heurística integrada `hideBulkProps`: oculta las props
  //   declaradas en node_modules o .d.ts cuando un archivo o una interfaz
  //   aporta más de 30. Comprobado sobre storybook-static: ninguna prop de
  //   @types/react aparece en las tablas.
  // - NO poner `typescript.docgenSpecifier`: solo hace falta si el paquete
  //   `typescript` del proyecto no sirve para docgen (5.9/6.x o 7.1+ sí
  //   sirven; 7.0 no). Aquí `typescript` es 7.1.x.
  // - Los tipos opcionales salen como `T | undefined` cuando `T` ya es una
  //   unión (`Ref<…>`, `string | string[]`). Es cosmético y no hay opción
  //   que lo quite sin perder información: un `docgenTsconfig` sin
  //   `strictNullChecks` lo elimina, pero también borra `| null` donde
  //   significa algo (`storageKey={null}` en ThemeToggle).
  // - Donde el control o la descripción inferidos empeoraban respecto a
  //   react-docgen-typescript (Chip `children`/`ref`, ThemeToggle `label`,
  //   Accordion, IconButton `ref`), la story declara argTypes explícitos.
  viteFinal: (config, { configType }) => {
    // SOLO en build. `viteFinal` corre en los TRES contextos (dev, test-browser y
    // build), así que mutar el config sin acotar cambia también el de
    // vitest-browser → Vite detecta "config changed" y RE-OPTIMIZA dependencias.
    // Si esa re-optimización cae a mitad de un run, invalida módulos en vuelo:
    // se ve como `Failed to fetch dynamically imported module` en una story y
    // `Cannot connect to the iframe` en otra — dos fallos que NO son de las
    // stories. Pasó al introducir esto en #17 (falso positivo, verde al re-correr
    // con caché caliente). El umbral solo importa al generar `storybook-static`,
    // que es artefacto de docs (dev tool, no shippeado): ahí los chunks grandes
    // son inherentes a los bundles de stories + docs blocks y no son
    // perf-críticos como en la lib publicada.
    if (configType !== "PRODUCTION") return config;
    config.build = { ...config.build, chunkSizeWarningLimit: 2000 };
    return config;
  },
};

export default config;
