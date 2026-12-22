/**
 * Las transiciones que `igoded-reset.css` da al HTML nativo, en Chromium: los
 * colores cambian poco a poco; lo demás, en el acto.
 */
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";

describe.each(["button", "input", "textarea", "select"])("<%s> con reset.css", (etiqueta) => {
  const pinta = () => {
    const { container } = render(
      <div style={{ visibility: "hidden" }}>{createElement(etiqueta, { "aria-label": "Uno" })}</div>,
    );
    const caja = container.firstElementChild as HTMLElement;
    const el = caja.firstElementChild as HTMLElement;
    // Fija el estilo de partida: sin él no hay desde dónde hacer la transición.
    el.getBoundingClientRect();
    return { caja, el };
  };

  it("el color cambia con transición", () => {
    const { el } = pinta();
    el.style.color = "red";
    expect(getComputedStyle(el).color).not.toBe("rgb(255, 0, 0)");
    expect(el.getAnimations().map((a) => (a as CSSTransition).transitionProperty)).toEqual(["color"]);
  });

  it("si se acaba de hacer visible, recibe el foco", () => {
    const { caja, el } = pinta();
    caja.style.visibility = "visible";
    el.focus();
    expect(el).toHaveFocus();
  });

  it("al moverlo o estirarlo, sigue al puntero", () => {
    const { el } = pinta();
    const { left } = el.getBoundingClientRect();
    el.style.translate = "56px";
    el.style.transform = "translateX(56px)";
    el.style.height = "200px";
    expect(el.getBoundingClientRect().left).toBe(left + 112);
    expect(el.getBoundingClientRect().height).toBe(200);
  });
});
