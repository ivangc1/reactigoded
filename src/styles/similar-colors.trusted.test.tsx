/**
 * Los pares de colores más parecidos, apuntados en `scripts/perceptual-allowlist.json`: dos
 * `Badge` de esos colores se distinguen lo mismo que cuando se aceptaron. En los tokens lo
 * mide `npm run test:contrast`; aquí, lo que pinta el componente en el navegador.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { differenceEuclidean } from "culori";
import { Badge, type BadgeVariant } from "@/components/Badge";
import lista from "../../scripts/perceptual-allowlist.json";

const VARIANTES: Record<string, BadgeVariant> = {
  vitreus: "brand",
  axis: "secondary",
  laurus: "success",
  rutilus: "warning",
  malum: "danger",
  kobalium: "info",
};

const distancia = differenceEuclidean("oklab");

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

it.each(lista.allowlist)("$pair, en $theme", ({ pair, theme, deltaE_at_decision: aceptada }) => {
  document.documentElement.dataset["theme"] = theme;
  const fondos = pair.split("-").map((color) => {
    const variant = VARIANTES[color];
    if (!variant) throw new Error(`Ninguna variante lleva el color ${color}.`);
    render(<Badge variant={variant}>{color}</Badge>);
    return getComputedStyle(screen.getByText(color)).backgroundColor;
  });
  const [a = "", b = ""] = fondos;
  const medida = distancia(a, b);
  // Por debajo se parecen más de lo aceptado. Por encima, el par sobra en la lista.
  expect(medida).toBeGreaterThanOrEqual(aceptada * lista.drift_tolerance);
  expect(medida).toBeLessThan(Math.min(aceptada / lista.drift_tolerance, lista.warn_threshold));
});
