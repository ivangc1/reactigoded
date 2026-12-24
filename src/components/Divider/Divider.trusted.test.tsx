import { expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Divider } from "./Divider";
import { delSistema } from "@/test/colores";

/** Las líneas que se ven: la suya o, con texto, las de los lados. */
function lineas(el: Element) {
  return ([undefined, "::before", "::after"] as const).flatMap((pseudo) => {
    const s = getComputedStyle(el, pseudo);
    if (pseudo !== undefined && s.content === "none") return [];
    return (["top", "right", "bottom", "left"] as const)
      .filter((lado) => parseFloat(s.getPropertyValue(`border-${lado}-width`)) > 0)
      .map((lado) =>
        ["style", "color"].map((que) => s.getPropertyValue(`border-${lado}-${que}`)).join(" "),
      );
  });
}

const dibuja = (divider: React.ReactElement) =>
  render(<div style={{ width: 200 }}>{divider}</div>).container.querySelector(".ig-divider")!;

it("discontinuo es discontinuo en horizontal, en vertical y con texto, también con color", () => {
  const gris = delSistema("var(--ig-border-subtle)");
  const marca = delSistema("var(--ig-brand)");

  expect(lineas(dibuja(<Divider dashed />))).toEqual([`dashed ${gris}`]);
  expect(lineas(dibuja(<Divider dashed variant="brand" />))).toEqual([`dashed ${marca}`]);
  expect(lineas(dibuja(<Divider dashed orientation="vertical" />))).toEqual([`dashed ${gris}`]);
  expect(lineas(dibuja(<Divider dashed orientation="vertical" variant="brand" />))).toEqual([`dashed ${marca}`]);
  expect(lineas(dibuja(<Divider dashed>o</Divider>))).toEqual([`dashed ${gris}`, `dashed ${gris}`]);
  expect(lineas(dibuja(<Divider variant="brand">o</Divider>))).toEqual([`solid ${gris}`, `solid ${gris}`]);
});

it("en vertical mide lo que una línea de texto", () => {
  const { width, height } = dibuja(<Divider orientation="vertical" dashed />).getBoundingClientRect();
  expect(width).toBe(1);
  expect(height).toBeGreaterThan(12);
});
