/**
 * Lo que se pulsa mide 24 × 24 px o más: acertar con el dedo no depende del aire que
 * tenga alrededor. La regla `target-size` de axe, que corre en cada story, también da por
 * bueno lo pequeño si está lejos de lo demás.
 */
import type { ComponentType } from "react";
import { composeStories } from "@storybook/react-vite";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";

const historias = Object.values(
  import.meta.glob<Parameters<typeof composeStories>[0]>("../components/**/*.stories.tsx", { eager: true }),
).flatMap((modulo) => Object.values<ComponentType>(composeStories(modulo)));

/** Los que pueden medir menos, y por qué vale. */
const FUERA = [
  // Un enlace en una línea de texto mide lo que su texto.
  ".ig-breadcrumb-item",
  "[class*='ig-btn-link']",
  // Se pulsan también en su `::before`: lo miden `Chip.trusted.test.tsx` y `close.trusted.test.tsx`.
  ".ig-chip-action",
  ".ig-close-sm",
];

it("todo lo que se pulsa mide 24 × 24 px o más", () => {
  const { container } = render(historias.map((Historia, i) => <Historia key={i} />));
  const selector = `[class*="ig-"] :is(input, select, textarea), :is(button, input, select, textarea, a[href], [role="tab"])[class^="ig-"]:not(${FUERA.join()})`;
  const medidas = [...container.querySelectorAll(selector)]
    .map((parte) => {
      const { width, height } = parte.getBoundingClientRect();
      return { clase: parte.className, width, height };
    })
    .filter(({ width }) => width > 0);
  expect(medidas.length).toBeGreaterThan(300);
  expect(medidas.filter(({ width, height }) => width < 24 || height < 24)).toEqual([]);
});
