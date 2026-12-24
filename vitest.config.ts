import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { prefixes } from "./vite.config.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Ficheros del proyecto "trusted" (ver abajo). El proyecto "unit" los excluye:
// happy-dom no tiene comportamiento nativo que probar con entrada de confianza.
const TRUSTED_TESTS = "src/**/*.trusted.test.{ts,tsx}";

// Los límites de cada prueba y de cada espera son para lo que se cuelga, no para lo que
// tarda: con el equipo ocupado, todo puede ir cinco veces más despacio. El de `waitFor`
// está en `src/test/setup.ts`.
const LIMITE = 120_000;
const ESPERA = 20_000;

// Tres proyectos:
//   - "unit": tests rápidos en happy-dom para lógica de hooks/utils y render shallow.
//   - "storybook": ejecuta los stories como tests reales en browser (Chromium
//     vía Playwright) usando @storybook/addon-vitest. Detecta regresiones de
//     render y corre las funciones `play()` como interaction tests + axe a11y.
//   - "trusted": tests de componentes con entrada de CONFIANZA en Chromium.
export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: {
          alias: {
            "@": resolve(__dirname, "./src"),
          },
        },
        test: {
          name: "unit",
          environment: "happy-dom",
          globals: true,
          setupFiles: ["./src/test/setup.ts"],
          include: ["src/**/*.{test,spec}.{ts,tsx}"],
          exclude: [...configDefaults.exclude, TRUSTED_TESTS],
          css: true,
          // WSL: el arranque frío del entorno DOM pasa de 30s y vitest
          // mata workers. Subimos el hookTimeout y usamos el pool threads
          // (más ligero que forks) con singleThread como red de seguridad
          // para que ningún test file se pierda silenciosamente.
          testTimeout: LIMITE,
          hookTimeout: LIMITE,
          expect: { poll: { timeout: ESPERA } },
          pool: "threads",
          maxWorkers: 1,
          isolate: false,
        },
      },
      // Proyecto "storybook": ejecuta cada story en Chromium real via Playwright,
      // captura regresiones de render, corre los `play()` como interaction tests
      // y aplica axe-core (a11y). Requiere libs del sistema instaladas con
      // `sudo npx playwright install-deps chromium`.
      {
        plugins: [storybookTest({ configDir: resolve(__dirname, ".storybook") }), prefixes],
        resolve: { alias: { "@": resolve(__dirname, "./src") } },
        test: {
          name: "storybook",
          // WSL + Playwright: un solo browser secuencial evita que los
          // workers compitan por arrancar Chromium y mueran por timeout.
          testTimeout: 30000,
          hookTimeout: 120000,
          pool: "forks",
          maxWorkers: 1,
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: "chromium" }],
          },
        },
      },
      // Proyecto "trusted": monta componentes en Chromium real y los maneja con
      // `userEvent` de `vitest/browser`, que con el provider de Playwright envía
      // teclas y movimientos de puntero por CDP: eventos con `isTrusted === true`
      // que disparan el comportamiento NATIVO del navegador (la petición de
      // cierre de un `<dialog>` modal con Escape, la navegación secuencial con
      // Tab, el hit-testing del puntero). Los `play()` de las stories y la suite
      // unit no pueden verlo: `@testing-library/user-event` (también el de
      // `storybook/test`) despacha eventos sintéticos, que el navegador nunca
      // trata como entrada del usuario. El canario de
      // `src/__tests__/trusted-input.trusted.test.tsx` lo demuestra.
      {
        plugins: [react()],
        resolve: { alias: { "@": resolve(__dirname, "./src") } },
        // Pre-empaquetar de entrada las dependencias que montan los tests: si
        // Vite las descubre a mitad de ejecución, recarga la página del test y
        // puede servir dos copias de React («Invalid hook call»).
        optimizeDeps: {
          include: [
            "react",
            "react/jsx-dev-runtime",
            "react-dom",
            "react-dom/client",
            "react-dom/server",
            "@testing-library/react",
            "@testing-library/user-event",
            "@floating-ui/react",
            "clsx",
            // Las stories, que `focus-ring.trusted.test.tsx` recorre enteras.
            "@storybook/react-vite",
            "storybook/test",
            "culori",
          ],
        },
        test: {
          name: "trusted",
          include: [TRUSTED_TESTS],
          globals: true,
          setupFiles: ["./src/test/setup.ts", "./src/test/setup.trusted.ts"],
          testTimeout: LIMITE,
          hookTimeout: LIMITE,
          expect: { poll: { timeout: ESPERA } },
          maxWorkers: 1,
          browser: {
            enabled: true,
            // Un equipo que pide menos movimiento, como el Windows de GitHub: si una prueba depende de lo que pida
            // el suyo, falla en todos. Lo que se pide en cada una lo dice `src/test/emula.ts`.
            provider: playwright({ launchOptions: { args: ["--force-prefers-reduced-motion"] } }),
            headless: true,
            // Viewport de escritorio: los flotantes (Tooltip, Menu) se
            // posicionan con espacio real a su alrededor.
            viewport: { width: 1280, height: 800 },
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
