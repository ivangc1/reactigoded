/**
 * Configuración Vite EXCLUSIVA para el build de librería npm.
 *
 * Se introdujo en `1.0.0-beta.4` para no depender del guard
 * `STORYBOOK !== "true"` que tenía `vite.config.ts`. Si Storybook cambiaba
 * esa env var en el futuro, el build de librería podía contaminar el de
 * Storybook (los plugins de librería —entonces vite-plugin-dts y
 * copyDesignSystemStyles— ejecutándose donde no debían).
 *
 * Esta config produce SOLO el JS y el CSS de `dist/`, más un único `.d.ts`
 * escrito a mano: el stub `dist/styles/css-side-effect.d.ts` que declaran
 * como `types` los subpaths CSS (ver `copyDesignSystemStyles`). Los `.d.ts`
 * del código no salen de aquí: los emite `tsc -p tsconfig.build.json`
 * DESPUÉS de `vite build` (ver `scripts.build` en package.json). El orden no
 * es cosmético:
 * `emptyOutDir: true` vacía `dist/` antes de escribir la salida de este
 * build, así que lo que se emitiera antes desaparecería sin que ningún paso
 * saliera con error.
 *
 * Uso:
 *   npm run build        → invoca esta config explícitamente
 *   npm run dev          → usa vite.config.ts (playground)
 *   npm run storybook    → Storybook usa su propia pipeline + vite.config.ts
 *   storybook build      → idem
 */
import { defineConfig, type PluginOption } from "vite";
import react from "@vitejs/plugin-react";
import { transform as esbuildTransform } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Copia los CSS del design system a dist/styles/, los minifica, genera
 * index.css que hace `@import` (no concatenación, para no duplicar bytes) y
 * escribe el stub de tipos de los subpaths CSS (css-side-effect.d.ts).
 *
 * Minificación opt-in con esbuild (loader: "css") en `state.css` y los
 * demás artefactos publicados. esbuild ya viene como dep transitiva de
 * Vite, así que no añadimos nada al árbol. La minificación es importante
 * sobre todo para `state.css` (~7 MB → ~700 KB gzipped) y reduce de
 * forma sensible el size-limit de los demás bundles aunque ya estén en
 * el rango bajo.
 */
function copyDesignSystemStyles(): PluginOption {
  return {
    name: "copy-design-system-styles",
    apply: "build",
    async closeBundle() {
      const srcDir = resolve(__dirname, "src/styles");
      const outDir = resolve(__dirname, "dist/styles");
      mkdirSync(outDir, { recursive: true });
      const files = [
        "igoded-tokens.css",
        "igoded-base.css",
        "igoded-components.css",
        "igoded-utilities.css",
        "igoded-design.css",
        "igoded-fonts.css",
        "igoded-reset.css",
        "igoded-state-css.css",
      ];
      for (const f of files) {
        const raw = readFileSync(resolve(srcDir, f), "utf8");
        const result = await esbuildTransform(raw, {
          loader: "css",
          minify: true,
        });
        writeFileSync(resolve(outDir, f), result.code);
      }
      // Fragmentos de state.css emitidos por
      // scripts/build-state-css-fragments.mjs (post-RC1). Permite
      // import granular: `reactigoded/styles/state/hover.css` solo.
      const stateSrcDir = resolve(__dirname, "src/styles/state");
      const stateOutDir = resolve(__dirname, "dist/styles/state");
      if (existsSync(stateSrcDir)) {
        mkdirSync(stateOutDir, { recursive: true });
        for (const f of readdirSync(stateSrcDir)) {
          if (!f.endsWith(".css")) continue;
          const raw = readFileSync(resolve(stateSrcDir, f), "utf8");
          const result = await esbuildTransform(raw, {
            loader: "css",
            minify: true,
          });
          writeFileSync(resolve(stateOutDir, f), result.code);
        }
      }
      const allCss =
        `@import "./igoded-design.css";\n` +
        `@import "./igoded-reset.css";\n` +
        `@import "./igoded-state-css.css";\n`;
      writeFileSync(resolve(outDir, "index.css"), allCss);
      // Tipos de los subpaths CSS: todos los `exports["./styles/…"]` (también el
      // wildcard `state/*.css`) declaran `types` → este ÚNICO stub. Con
      // TS >= 6 (`noUncheckedSideEffectImports` activo por defecto)
      // `import "reactigoded/styles/design.css"` sin tipos da TS2882 si el
      // consumer no declara `*.css` (los tipos de vite/client y los de Next
      // sí lo declaran; `tsc` a secas, no). Hojas de estilo globales: sin
      // bindings, de ahí `export {}` (un default import da TS1192, que es lo
      // correcto). Se escribe aquí, dentro de `vite build`, porque
      // `emptyOutDir` vacía dist/ al empezar y los pasos posteriores (tsc,
      // tsc-alias, fix-dts-esm-extensions, clean-internal-dist) no lo tocan.
      // Si deja de escribirse, lo cazan test:pack-files (falta un fichero de
      // la lista) y test:consumer-pack (TS2882 con 6.0/7.1).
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
      entry: resolve(__dirname, "src/index.ts"),
      // Solo ESM (D1-P4): desde CommonJS, `require()` de un módulo ES funciona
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
      ],
      output: {
        // Un fichero por módulo (D1-P1). Cada uno lleva su propia directiva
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
