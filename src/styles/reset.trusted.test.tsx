/**
 * `igoded-reset.css` es opcional: da estilo al HTML nativo y no toca a los
 * componentes, que se ven igual con él que sin él.
 */
import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Slider } from "@/components/Slider";
import { contrasteDelTexto } from "@/test/colores";

const sinTransiciones = <style>{"* { transition: none !important }"}</style>;

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

describe("con reset.css", () => {
  it.each(["dark", "light"])("tema %s: un enlace con las clases del DS se lee con el puntero encima", async (tema) => {
    document.documentElement.dataset["theme"] = tema;
    const clases = [
      ...["brand", "secondary", "success", "warning", "danger", "info"].map((v) => `ig-btn ig-btn-${v}`),
      "ig-badge ig-badge-brand",
      "ig-pagination-item ig-pagination-active",
    ];
    render(
      <>
        {sinTransiciones}
        {clases.map((clase) => <a key={clase} href="#uno" className={clase}>{clase}</a>)}
      </>,
    );
    const contrastes: Record<string, number> = {};
    for (const enlace of screen.getAllByRole("link")) {
      await userEvent.hover(enlace);
      expect(enlace.matches(":hover")).toBe(true);
      contrastes[enlace.className] = contrasteDelTexto(enlace);
    }
    expect(Object.keys(contrastes)).toHaveLength(8);
    expect(Object.entries(contrastes).filter(([, contraste]) => contraste < 4.5)).toEqual([]);
  });

  it("la barra del Slider conserva su grosor, y con el foco solo lleva anillo el tirador", async () => {
    render(<>{sinTransiciones}<Slider aria-label="Volumen" /></>);
    const slider = screen.getByRole("slider");
    expect(slider.getBoundingClientRect().height).toBe(6);
    await userEvent.tab();
    expect(slider).toHaveFocus();
    expect(getComputedStyle(slider).boxShadow).toBe("none");
    expect(slider.getBoundingClientRect().height).toBe(6);
  });
});
