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
      // Tipos de los subpaths CSS: los 9 `exports["./styles/…"]` (también el
      // wildcard `state/*.css`) declaran `types` → este ÚNICO stub. Con
      // TS >= 6 (`noUncheckedSideEffectImports` activo por defecto)
      // `import "reactigoded/styles/design.css"` sin tipos da TS2882 si el
      // consumer no declara `*.css` (los tipos de vite/client y los de Next
      // sí lo declaran; `tsc` a secas, no). Hojas de estilo globales: sin
      // bindings, de ahí `export {}` (un default import da TS1192, que es lo
      // correcto). Se escribe aquí, dentro de `vite build`, porque
      // `emptyOutDir` vacía dist/ al empezar y los pasos posteriores (tsc,
      // tsc-alias, clean-internal-dist, fix-dts-esm-extensions) no lo tocan.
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
    minify: "esbuild",
    lib: {
      // H-12 (RC1 gate review): multi-entry para permitir tree-shaking
      // del subpath `reactigoded/cn`. Pre-fix: importar `cn` desde el
      // barrel root arrastraba el bundle entero (incluyendo createPortal
      // de Toast vía react-dom) porque el build era monolítico. Con
      // entry separado, el consumer que solo necesita `cn` recibe un
      // chunk de ~600 B sin react-dom.
      entry: {
        index: resolve(__dirname, "src/index.ts"),
        cn: resolve(__dirname, "src/utils/cn.ts"),
        // D1-P3 (beta.24): server-safe subset entry para React Server
        // Components. Re-exporta solo los componentes marcados
        // `@server-safe` (36 archivos). El consumer Next.js App Router /
        // Astro islands / Remix server puede importar de este path sin
        // necesidad de `"use client"`. Resolución automática via
        // condición `react-server` en package.json#exports.
        "server-safe": resolve(__dirname, "src/server-safe.ts"),
      },
      name: "Reactigoded",
      // D1-P4 (beta.24): ESM-only. CJS output removido — consumers en
      // CJS deben migrar (siguen pudiendo hacer dynamic `await import()`
      // o usar Node ≥22 que soporta `require()` de ESM nativamente). El
      // paquete tiene `"type": "module"`, ya era ESM-first; D1-P4
      // simplifica eliminando la rama CJS de exports + dist.
      formats: ["es"] as const,
      // Filename por entry: ESM `<name>.js`.
      fileName: (_format: string, entryName: string) => `${entryName}.js`,
    },
    rolldownOptions: {
      // @floating-ui/react: peer-dep externalizada desde post-RC1.
      // Razones (decisión documentada en POST_RC1_BACKLOG.md):
      //   • Tamaño: ahorra ~17 KB gz del bundle ESM (de ~31 KB → ~15 KB).
      //   • Deduplicación: si el consumer ya tiene @floating-ui/react
      //     en su árbol (Radix, Headless UI, otra DS), bundlearla
      //     duplica la dep en runtime.
      // NO externalizamos por "higiene de logs" — externalizar NO
      // elimina los console del consumer, solo los mueve a su bundle.
      // El guardrail CI con scope a `[reactigoded]` cubre la higiene
      // en commit separado (`cade31e`).
      external: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "@floating-ui/react",
        // D1-P2 (beta.24): clsx promovido a peer-dep, externalizado.
        // El consumer debe instalar `clsx@^2.1.0` además de reactigoded.
        // Ahorra ~500B gz del bundle ESM principal y permite que
        // consumers que ya usan clsx (Tailwind, shadcn/ui, etc.)
        // dedupen la dep — un solo módulo en runtime en lugar de dos.
        "clsx",
      ],
      output: {
        // B-17: garantiza que la directiva "use client" llegue al bundle
        // publicado (dist/index.js), preservada como primera línea del
        // chunk. Sin esto, el minifier de Rollup la
        // puede tratar como expresión irrelevante y eliminarla.
        // src/index.ts NO lleva la directiva desde H-09 (RC1): la llevan,
        // uno a uno, los ficheros de componente que la necesitan. Esas
        // directivas por módulo no sobreviven al concatenarlos en el
        // chunk (dist/index.js sale con una sola: la de este banner), así
        // que el banner es lo único que la deja en el dist.
        //
        // H-12 follow-up (codex P1 sobre PR #73): el banner se aplica
        // SOLO al chunk del entry `index`. El subpath `cn` (utility
        // pura, sin hooks ni browser APIs) es server-safe y NO debe
        // llevar "use client" — si lo hiciera, RSC (Next.js App Router
        // server files) lo rechazaría, defeating el propósito del
        // subpath. clsx ya no es chunk compartido desde beta.24 (es
        // peer-dep externalizada).
        banner: (chunk) =>
          chunk.name === "index" ? '"use client";' : "",
        globals: {
          react: "React",
          "react-dom": "ReactDOM",
          "react/jsx-runtime": "jsxRuntime",
        },
        assetFileNames: (assetInfo: { names: string[] }) => {
          const isCss = assetInfo.names.some((n) => n.endsWith(".css"));
          return isCss
            ? "styles/[name][extname]"
            : "assets/[name][extname]";
        },
      },
    },
    sourcemap: false,
    emptyOutDir: true,
  },
});
