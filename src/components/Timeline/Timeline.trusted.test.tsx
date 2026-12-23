/** Timeline con el CSS del navegador: el punto, con y sin contenido, y lo que no hereda del HTML. */
import { afterEach, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { render } from "@testing-library/react";
import { contrasteDelTexto } from "@/test/colores";
import { conReset } from "@/test/reset";
import { Timeline, TimelineItem, type TimelineDotVariant } from "./index";

const VARIANTES: (TimelineDotVariant | undefined)[] = [
  undefined, "brand", "secondary", "success", "warning", "danger", "info",
];

afterEach(async () => {
  conReset(true);
  document.documentElement.removeAttribute("data-theme");
  await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

/** Una lista con dos cifras en el punto de cada variante y un último punto vacío. */
function monta(): { lista: Element; puntos: Element[]; numeros: Element[] } {
  const { container } = render(
    <Timeline>
      {VARIANTES.map((variante, i) => (
        <TimelineItem key={i} dotVariant={variante} title={variante} dotContent={<b>{10 + i}</b>} />
      ))}
      <TimelineItem title="Vacío" />
    </Timeline>,
  );
  const puntos = [...container.querySelectorAll(".ig-timeline-dot")];
  return {
    lista: container.firstElementChild!,
    puntos,
    numeros: puntos.flatMap((punto) => [...punto.children]),
  };
}

const centro = (el: Element) => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
};

const centroDeLaLinea = (lista: Element): number => {
  const { left, width } = getComputedStyle(lista, "::before");
  return lista.getBoundingClientRect().x + parseFloat(left) + parseFloat(width) / 2;
};

it.each([
  ["con", true],
  ["sin", false],
] as const)("%s reset.css, el número cabe centrado en su punto, y los puntos en la línea", (_caso, reset) => {
  conReset(reset);
  const { lista, puntos, numeros } = monta();
  expect(numeros).toHaveLength(VARIANTES.length);
  for (const numero of numeros) {
    const punto = numero.parentElement!;
    const { width, height } = numero.getBoundingClientRect();
    expect(width).toBeLessThanOrEqual(punto.clientWidth);
    expect(height).toBeLessThanOrEqual(punto.clientHeight);
    expect(centro(numero).x).toBeCloseTo(centro(punto).x, 1);
    expect(centro(numero).y).toBeCloseTo(centro(punto).y, 1);
  }
  for (const punto of puntos) {
    expect(centro(punto).x, punto.className).toBeCloseTo(centroDeLaLinea(lista), 1);
    expect(punto.getBoundingClientRect().x).toBeGreaterThanOrEqual(lista.getBoundingClientRect().x);
  }
});

it("vacío mide lo que dice su token y va centrado en la línea", () => {
  const { container } = render(
    <Timeline>
      <TimelineItem title="Vacío" dotContent={false} />
    </Timeline>,
  );
  const punto = container.querySelector(".ig-timeline-dot")!;
  expect(punto.getBoundingClientRect().width).toBe(12);
  expect(centro(punto).x).toBeCloseTo(centroDeLaLinea(container.firstElementChild!), 1);
});

it.each(["dark", "light"])("tema %s: el número se lee sobre todas las variantes", (tema) => {
  document.documentElement.dataset.theme = tema;
  for (const numero of monta().numeros) {
    expect(contrasteDelTexto(numero), numero.parentElement!.className).toBeGreaterThanOrEqual(4.5);
  }
});

it.each(["dark", "light"])("con colores forzados sobre un fondo %s, también", async (esquema) => {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [
      { name: "forced-colors", value: "active" },
      { name: "prefers-color-scheme", value: esquema },
    ],
  });
  for (const numero of monta().numeros) {
    expect(contrasteDelTexto(numero), numero.parentElement!.className).toBeGreaterThanOrEqual(4.5);
  }
});

it.each([
  ["con", true],
  ["sin", false],
] as const)("%s reset.css, no salen los números de la lista, y un encabezado se ve como los demás títulos", (_caso, reset) => {
  conReset(reset);
  const { container } = render(
    <Timeline>
      <TimelineItem title="Recibido" />
      <TimelineItem title={<h3>Preparado</h3>} />
    </Timeline>,
  );
  const lista = getComputedStyle(container.firstElementChild!);
  expect([lista.listStyleType, lista.margin]).toEqual(["none", "0px"]);
  const [uno, otro] = [...container.querySelectorAll(".ig-timeline-title")].map((titulo) => {
    const { font, color } = getComputedStyle(titulo.firstElementChild ?? titulo);
    return { font, color, alto: titulo.getBoundingClientRect().height };
  });
  expect(otro).toEqual(uno);
});

it("una palabra que no cabe se parte", () => {
  const { container } = render(
    <div style={{ width: 280 }}>
      <Timeline>
        <TimelineItem title={"larguísima".repeat(6)} description={"larguísima".repeat(6)} />
      </Timeline>
    </div>,
  );
  const { scrollWidth, clientWidth } = container.firstElementChild!;
  expect(scrollWidth).toBe(clientWidth);
});
