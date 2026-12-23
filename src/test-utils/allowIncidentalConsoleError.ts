import { beforeEach, vi } from "vitest";

/**
 * Silencia, en el fichero o el `describe` que la llama, los `console.error` y `console.warn` que casen con
 * `pattern`. Los demás siguen haciendo fallar la prueba (`src/test/setup.ts`), cosa que con un `vi.spyOn`
 * vacío no pasa.
 *
 * Es para avisos que no tienen que ver con lo que se comprueba, como el «not wrapped in act» de Floating UI.
 * Si lo que se comprueba depende de lo que el aviso anuncia, hay que esperarlo con `act()`: silenciarlo
 * taparía una prueba que falla.
 */
export function allowIncidentalConsoleError(pattern: RegExp): void {
  beforeEach(() => {
    // React avisa con `console.error`, y la librería, con `console.warn`.
    for (const method of ["error", "warn"] as const) {
      // El de `setup.ts`, que ya está puesto. Con `bind`: suelto, algún entorno pierde su `this`.
      const guard = (console[method] as (...args: unknown[]) => void).bind(console);
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
        if (!pattern.test(args.map((a) => String(a)).join(" "))) guard(...args);
      });
    }
  });
}
