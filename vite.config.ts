import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import reactigoded from "./src/tools/postcss.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Para `npm run dev` y para Storybook, que lo lee solo. La librería se construye con `vite.lib.config.ts`.
export default defineConfig({
  plugins: [react()],
  // Las clases con prefijo de las historias, que entran con `@reactigoded prefixes;` en `.storybook/storybook.css`.
  css: { postcss: { plugins: [reactigoded({ content: ["src/components", "src/stories"] })] } },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  // Sin esto, la primera vez que corren las pruebas de Storybook Vite descubre `react-dom` a mitad, recarga la página y
  // se cae todo.
  optimizeDeps: {
    include: ["react-dom"],
  },
});
