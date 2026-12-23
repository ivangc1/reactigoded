/**
 * Ningún texto, borde ni separador del DS baja de 3:1 con lo que lo rodea, tampoco
 * deshabilitado. Recorre las stories de todos los componentes, así que uno nuevo
 * entra solo. Los 4,5:1 del texto que se puede usar los mide axe, que se salta lo
 * deshabilitado; las marcas y las pistas, `controls.trusted.test.tsx`.
 */
import type { ComponentType } from "react";
import { afterEach, expect, it } from "vitest";
import { composeStories } from "@storybook/react-vite";
import { render } from "@testing-library/react";
import { contraste, contrasteDentro, fondo, pintado } from "@/test/colores";

/** Las de cada componente. */
const STORIES = Object.entries(
  import.meta.glob<Parameters<typeof composeStories>[0]>("../components/**/*.stories.tsx", { eager: true }),
).map(([ruta, modulo]) => ({
  componente: ruta.replace(/.*\/(.*)\.stories\.tsx$/, "$1"),
  stories: Object.values<ComponentType>(composeStories(modulo)),
}));

/**
 * Los bordes que no se miden: los que recortan un punto o un avatar son del color de
 * lo que hay detrás, y la pista de `Spinner`, más fuerte, taparía el arco que gira.
 */
const SIN_MEDIR = ".ig-avatar, .ig-avatar-status, .ig-timeline-dot, .ig-spinner";
const CON_VALOR = "select, textarea, input:not([type=checkbox], [type=radio], [type=range])";

const transparente = (color: string) => /[,/] 0\)$/.test(color);

/** Los colores con los que `el` escribe: el suyo, el de ejemplo y el de `::before` y `::after`. */
const deTexto = (el: Element): string[] => {
  const escribe =
    [...el.childNodes].some((nodo) => nodo.nodeType === Node.TEXT_NODE && nodo.textContent?.trim()) ||
    (el.matches(CON_VALOR) && !el.matches(":placeholder-shown"));
  const pseudos = ["::before", "::after"].filter((pseudo) => /^"[^"]/.test(getComputedStyle(el, pseudo).content));
  if (el.matches(":placeholder-shown")) pseudos.push("::placeholder");
  return [...(escribe ? [getComputedStyle(el).webkitTextFillColor] : []), ...pseudos.map((pseudo) => {
    const { webkitTextFillColor, opacity } = getComputedStyle(el, pseudo);
    return `color-mix(in srgb, ${webkitTextFillColor} calc(${opacity} * 100%), transparent)`;
  })];
};

/** Los colores de los bordes de `el`. */
const deBorde = (el: Element): string[] => {
  const estilo = getComputedStyle(el);
  const lados = ["top", "right", "bottom", "left"].filter(
    (lado) => parseFloat(estilo.getPropertyValue(`border-${lado}-width`)) > 0,
  );
  return [...new Set(lados.map((lado) => estilo.getPropertyValue(`border-${lado}-color`)))];
};

/** El color de una línea dibujada con un fondo, como la de `Divider`. */
const deLinea = (el: Element, pseudo?: string): string[] => {
  const { content, width, height, backgroundColor } = getComputedStyle(el, pseudo);
  const grosor = Math.min(parseFloat(width), parseFloat(height));
  return (pseudo && content === "none") || !(grosor > 0 && grosor <= 2) ? [] : [backgroundColor];
};

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

/** Lo que mide `el`, y cuánto. */
const medidas = (el: Element): [string, number][] => {
  const { parentElement: padre } = el;
  if (!padre || !el.checkVisibility({ opacityProperty: true })) return [];
  const dentro = [...deTexto(el), ...deLinea(el, "::before"), ...deLinea(el, "::after")];
  const alrededor = [...deLinea(el), ...(el.matches(SIN_MEDIR) ? [] : deBorde(el))];
  return [
    ...dentro.filter((c) => !transparente(c)).map((c): [string, number] => ["dentro", contrasteDentro(el, c)]),
    ...alrededor
      .filter((c) => !transparente(c))
      .map((c): [string, number] => ["borde", contraste(pintado(el, [c]), fondo(padre))]),
  ];
};

it.each(
  ["dark", "light"].flatMap((tema) => STORIES.map(({ componente, stories }) => ({ componente, tema, stories }))),
)("$componente llega a 3:1 con el tema $tema, sobre cualquier fondo", ({ tema, stories }) => {
  document.documentElement.dataset["theme"] = tema;
  const bajos = new Set<string>();
  let medidos = 0;
  for (const Story of stories) {
    const { baseElement, container, unmount } = render(
      <>
        <style>{"* { animation: none !important; transition: none !important }"}</style>
        <Story />
      </>,
    );
    container.style.padding = "8px";
    for (const detras of ["base", "surface", "sunken", "elevated", "muted"]) {
      container.style.backgroundColor = `var(--ig-bg-${detras})`;
      for (const el of baseElement.querySelectorAll(":not(option, optgroup, style)")) {
        for (const [que, valor] of medidas(el)) {
          medidos += 1;
          if (valor < 3) bajos.add(`${que} de ${el.localName}.${el.classList.value} sobre ${detras}: ${valor.toFixed(2)}`);
        }
      }
    }
    unmount();
  }
  expect([...bajos]).toEqual([]);
  expect(medidos).toBeGreaterThan(0);
});
