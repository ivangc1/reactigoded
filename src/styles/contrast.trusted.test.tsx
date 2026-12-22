/**
 * Ningún texto del DS, ni el borde de nada que se use, baja de 3:1 con lo que lo
 * rodea, tampoco deshabilitado. Recorre las stories de todos los componentes, así
 * que uno nuevo entra solo. Los 4,5:1 del texto que se puede usar los mide axe, que
 * se salta lo deshabilitado; las marcas y las pistas, `controls.trusted.test.tsx`.
 */
import type { ComponentType } from "react";
import { afterEach, expect, it } from "vitest";
import { composeStories } from "@storybook/react-vite";
import { render } from "@testing-library/react";
import { contraste, contrasteDentro, fondo, pintado } from "@/test/colores";

const stories = Object.values(
  import.meta.glob<Parameters<typeof composeStories>[0]>("../components/**/*.stories.tsx", { eager: true }),
).flatMap((modulo) => Object.values<ComponentType>(composeStories(modulo)));

/** Los demás bordes separan o acompañan, como el de una tarjeta: son adorno. */
const SE_USA = ":is(a, button, input, select, textarea, label *):not(.ig-card)";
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

const deBorde = (el: Element): string[] => {
  const estilo = getComputedStyle(el);
  const lados = ["top", "right", "bottom", "left"].filter(
    (lado) => parseFloat(estilo.getPropertyValue(`border-${lado}-width`)) > 0,
  );
  return [...new Set(lados.map((lado) => estilo.getPropertyValue(`border-${lado}-color`)))];
};

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

it.each(
  ["dark", "light"].flatMap((tema) =>
    ["base", "surface", "sunken", "elevated", "muted"].map((detras) => [tema, detras] as const),
  ),
)("tema %s, fondo %s: todo llega a 3:1", (tema, detras) => {
  document.documentElement.dataset["theme"] = tema;
  const bajos = new Set<string>();
  let medidos = 0;
  for (const Story of stories) {
    const { baseElement, unmount } = render(
      <div style={{ backgroundColor: `var(--ig-bg-${detras})` }}>
        <style>{"* { animation: none !important; transition: none !important }"}</style>
        <Story />
      </div>,
    );
    for (const el of baseElement.querySelectorAll(":not(option, optgroup, style)")) {
      const { parentElement: padre } = el;
      if (!padre || !el.checkVisibility({ opacityProperty: true })) continue;
      const medidas = [
        ...deTexto(el).filter((c) => !transparente(c)).map((c) => ["texto", contrasteDentro(el, c)] as const),
        ...(el.matches(SE_USA) ? deBorde(el) : [])
          .filter((c) => !transparente(c))
          .map((c) => ["borde", contraste(pintado(el, [c]), fondo(padre))] as const),
      ];
      medidos += medidas.length;
      for (const [que, valor] of medidas) {
        if (valor < 3) bajos.add(`${que} de ${el.localName}.${el.classList.value}: ${valor.toFixed(2)}`);
      }
    }
    unmount();
  }
  expect([...bajos]).toEqual([]);
  expect(medidos).toBeGreaterThan(1000);
});
