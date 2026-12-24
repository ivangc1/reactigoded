/** Las pruebas de navegador dan lo mismo en cualquier equipo, pida lo que pida el suyo. */
import { afterEach, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { emula } from "./emula";

const PREGUNTAS = [
  ["prefers-color-scheme", "dark"],
  ["prefers-contrast", "more"],
  ["prefers-reduced-motion", "reduce"],
  ["prefers-reduced-transparency", "reduce"],
  ["forced-colors", "active"],
] as const;
const pedidas = () => PREGUNTAS.filter(([nombre, valor]) => matchMedia(`(${nombre}: ${valor})`).matches).map(([nombre]) => nombre);

afterEach(() => emula());

it("cada fichero empieza sin que se pida nada, aunque el equipo pida menos movimiento", async () => {
  expect(pedidas()).toEqual([]);
  // El de las pruebas lo pide siempre (`vitest.config.ts`): sin decir nada, manda el equipo.
  await cdp().send("Emulation.setEmulatedMedia", { features: [] });
  expect(pedidas()).toContain("prefers-reduced-motion");
});

it.each(PREGUNTAS)("`%s: %s` se pide sin las demás", async (nombre, valor) => {
  await emula({ [nombre]: valor });
  expect(pedidas()).toEqual([nombre]);
});
