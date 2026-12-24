/**
 * Lo que se pulsa mide 24 × 24 px o más: acertar con el dedo no depende del aire que
 * tenga alrededor. La regla `target-size` de axe, que corre en cada story, también da por
 * bueno lo pequeño si está lejos de lo demás.
 */
import type { ComponentType } from "react";
import { composeStories } from "@storybook/react-vite";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { page } from "vitest/browser";
import hoja from "@/styles/igoded-components.css?raw";

const historias = Object.values(
  import.meta.glob<Parameters<typeof composeStories>[0]>("../components/**/*.stories.tsx", { eager: true }),
).flatMap((modulo) => Object.values<ComponentType>(composeStories(modulo)));

/** Las clases que la hoja pinta con la mano del puntero. */
const SE_PULSAN = [...hoja.replace(/\/\*[^]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*cursor: pointer/g)].flatMap(
  ([, selector = ""]) => selector.match(/(?<=\.)ig-[\w-]+/g) ?? [],
);

/** Los que pueden medir menos, y por qué vale. */
const FUERA = [
  // Un enlace en una línea de texto mide lo que su texto.
  ".ig-breadcrumb-item",
  "[class*='ig-btn-link']",
  // Se pulsan también en su `::before`: lo miden `Chip.trusted.test.tsx` y `close.trusted.test.tsx`.
  ".ig-chip-action",
  ".ig-close-sm",
  // Una casilla sin texto se pulsa en su `<input>`, que la cubre y también se mide aquí.
  ":has(> input)",
];

// A 375 px sale el botón del menú de `Navbar`, que en una ventana ancha no está.
it.each([1280, 375])("todo lo que se pulsa mide 24 × 24 px o más, con %i px de ancho", async (ancho) => {
  await page.viewport(ancho, 800);
  render(historias.map((Historia, i) => <Historia key={i} />));
  // En todo el documento: un menú abierto sale fuera de su story.
  const partes = [
    ...document.querySelectorAll(
      `${SE_PULSAN.map((clase) => `.${clase}`).join()}, [class*="ig-"] :is(input, select, textarea), :is(button, a[href])[class^="ig-"]`,
    ),
  ].filter((parte) => parte.getBoundingClientRect().width > 0);
  // Si falta una, no la enseña ninguna story, y no se ha medido.
  expect(SE_PULSAN.filter((clase) => !partes.some((parte) => parte.classList.contains(clase)))).toEqual([]);

  const pequeñas = partes
    .filter((parte) => !parte.matches(FUERA.join()))
    .map((parte) => {
      const { width, height } = parte.getBoundingClientRect();
      return { clase: parte.className, width, height };
    })
    .filter(({ width, height }) => width < 24 || height < 24);
  expect(pequeñas).toEqual([]);
});
