import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach } from "vitest";
import { cleanup, configure } from "@testing-library/react";
import { hasUnsavedTheme } from "@/hooks/useTheme";

// Con el equipo ocupado, un evento, un foco o un repintado pueden tardar segundos. El mismo límite tiene
// `expect.poll`, en `vitest.config.ts`.
configure({ asyncUtilTimeout: 20_000 });

// Un `console.error` o un `console.warn` que nadie espera hace fallar la prueba: los avisos de React (`act()`, un
// valor controlado que deja de estarlo, una `key` que falta…) son casi siempre un fallo de verdad. Solo pasan los
// avisos de desarrollo de la propia librería.
//
// Si la prueba lo provoca a propósito, lo silencia ella, con `vi.spyOn(console, …)` o con
// `allowIncidentalConsoleError`. A esta lista no se añade nada: un patrón más dejaría pasar también los avisos
// nuevos que se le parezcan.
const REAL_CONSOLE = { error: console.error, warn: console.warn };
const CONSOLE_ALLOWLIST: RegExp[] = [/^\[reactigoded\]/];
let leakedConsole: string[] = [];

function makeConsoleGuard(kind: "error" | "warn") {
  return (...args: unknown[]): void => {
    const msg = args
      .map((a) => (typeof a === "string" ? a : String(a)))
      .join(" ");
    if (CONSOLE_ALLOWLIST.some((re) => re.test(msg))) return;
    leakedConsole.push(`console.${kind}: ${msg.split("\n")[0] ?? msg}`);
  };
}

// Se asigna a mano, y no con `vi.spyOn`, para que el de una prueba se ponga encima sin más.
beforeEach(() => {
  leakedConsole = [];
  console.error = makeConsoleGuard("error");
  console.warn = makeConsoleGuard("warn");
});

afterEach(() => {
  // Otra vez, antes de desmontar: la prueba puede haber dejado `console` mudo, y los avisos de React al
  // desmontar también cuentan.
  console.error = makeConsoleGuard("error");
  console.warn = makeConsoleGuard("warn");
  cleanup();
  // La marca de `useTheme` que lee `ThemeToggle` al montarse vive en el módulo.
  hasUnsavedTheme.current = false;
  console.error = REAL_CONSOLE.error;
  console.warn = REAL_CONSOLE.warn;
  if (leakedConsole.length > 0) {
    const captured = leakedConsole;
    leakedConsole = [];
    throw new Error(
      "Un console.error o console.warn que la prueba no espera. Arregla la causa o, si es a propósito, " +
        "siléncialo en la prueba con vi.spyOn(console, …):\n  " +
        captured.join("\n  "),
    );
  }
});
