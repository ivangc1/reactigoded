/**
 * La construcción de la librería (`npm run build`): el JS y el CSS de `dist/`. Para `npm run dev` y Storybook está
 * `vite.config.ts`.
 *
 * Los tipos los escribe después `tsc`, en el mismo script. Después, porque `emptyOutDir` vacía
 * `dist/` al empezar y se los llevaría sin avisar.
 */
import { defineConfig, type PluginOption } from "vite";
import react from "@vitejs/plugin-react";
import { transform as esbuildTransform } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createGenerator } from "./src/tools/generator.ts";
import { STATIC_PREFIXES, staticSheet } from "./src/tools/staticSheets.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Escribe en `dist/styles/` el CSS que se publica, minificado: las hojas de `src/styles`, las de `prefixes/` y los tipos
 * de todas.
 */
function copyDesignSystemStyles(): PluginOption {
  return {
    name: "copy-design-system-styles",
    apply: "build",
    async closeBundle() {
      const outDir = resolve(__dirname, "dist/styles");
      mkdirSync(resolve(outDir, "prefixes"), { recursive: true });
      const lee = (hoja: string) => readFileSync(resolve(__dirname, "src/styles", `igoded-${hoja}.css`), "utf8");
      const escribe = async (fichero: string, css: string) => {
        const { code } = await esbuildTransform(css, { loader: "css", minify: true });
        writeFileSync(resolve(outDir, fichero), code);
      };
      for (const hoja of ["tokens", "base", "components", "utilities", "design", "fonts", "reset"]) {
        await escribe(`igoded-${hoja}.css`, lee(hoja));
      }
      const generator = createGenerator({ utilities: lee("utilities"), tokens: lee("tokens") });
      for (const prefix of STATIC_PREFIXES) await escribe(`prefixes/${prefix}.css`, staticSheet(generator, prefix));
      // Los tipos de todas las hojas, vacíos. Sin ellos, desde TypeScript 6, `import "reactigoded/styles/design.css"`
      // da TS2882 en un proyecto que no declare `*.css` (Vite y Next lo declaran).
      writeFileSync(
        resolve(outDir, "css-side-effect.d.ts"),
        "// Hojas de estilo globales de reactigoded: import de efecto, sin bindings.\nexport {};\n",
      );
    },
  };
}

export default defineConfig({
  // En `src` los avisos de desarrollo van detrás de `import.meta.env.DEV`. Al
  // construir la librería eso vale `false` y se perderían todos: se publica la
  // condición que entiende cualquier bundler, y decide el de quien la instala.
  define: {
    "import.meta.env.DEV": 'process.env.NODE_ENV !== "production"',
  },
  plugins: [
    react(),
    copyDesignSystemStyles(),
  ],
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  build: {
    // Sin minificar: lo hace el bundler de quien usa la librería. Así, en sus
    // DevTools y en sus trazas de error, los componentes salen con su nombre.
    minify: false,
    lib: {
      entry: {
        index: resolve(__dirname, "src/index.ts"),
        // Se ejecutan en Node: los plugins (`reactigoded/vite` y `reactigoded/postcss`) y la orden `reactigoded`.
        "tools/vite": resolve(__dirname, "src/tools/vite.ts"),
        "tools/postcss": resolve(__dirname, "src/tools/postcss.ts"),
        "tools/cli": resolve(__dirname, "src/tools/cli.ts"),
      },
      // Solo ESM: desde CommonJS, `require()` de un módulo ES funciona
      // en el Node mínimo que pide el paquete.
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rolldownOptions: {
      // No van dentro: las instala npm (`dependencies`) o las pone la app (React).
      // Una app que ya las usa las cargaría dos veces.
      external: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "@floating-ui/react",
        "clsx",
        /^node:/,
      ],
      output: {
        // Un fichero por módulo. Cada uno lleva su propia directiva
        // `"use client"`, si la tiene en `src`: desde un Server Component se
        // puede importar todo, y al navegador solo llega lo que la página usa.
        // Rolldown la conserva; juntar los módulos en un chunk la quitaría.
        preserveModules: true,
        preserveModulesRoot: resolve(__dirname, "src"),
      },
    },
    sourcemap: false,
    emptyOutDir: true,
  },
});
