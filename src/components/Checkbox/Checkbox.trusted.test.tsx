/**
 * Checkbox, Radio y Switch en el navegador. Los tres llevan un `<input>`
 * transparente encima de lo que se ve.
 */
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Radio } from "@/components/Radio";
import { Switch } from "@/components/Switch";
import { Tooltip } from "@/components/floating/Tooltip";
import { Checkbox } from "./Checkbox";

describe.each([
  { rol: "checkbox", Casilla: Checkbox },
  { rol: "radio", Casilla: Radio },
  { rol: "switch", Casilla: Switch },
])("$rol", ({ rol, Casilla }) => {
  const casilla = () => screen.getByRole(rol);

  it.each([
    "",
    "direction: rtl",
    "width: 100px; align-items: flex-start",
    "display: flex; flex-direction: row-reverse; justify-content: space-between",
  ])("el `<input>` está donde se ve la marca, y mide 24 px o más: { %s }", (css) => {
    render(
      <>
        <style>{`.mia { ${css} }`}</style>
        <Casilla className="mia">Un texto que no cabe en una línea de cien píxeles</Casilla>
      </>,
    );
    const [input, marca] = [casilla(), casilla().nextElementSibling!].map((el) => el.getBoundingClientRect());
    expect(input!.height).toBe(24);
    const sobra = (24 - marca!.height) / 2;
    expect([input!.left, input!.top, input!.right, input!.bottom]).toEqual([
      marca!.left - sobra,
      marca!.top - sobra,
      marca!.right + sobra,
      marca!.bottom + sobra,
    ]);
  });

  it("el puntero lo encuentra: sale su Tooltip y se marca", async () => {
    render(
      <Tooltip content="Ayuda">
        <Casilla>Una opción</Casilla>
      </Tooltip>,
    );
    await userEvent.hover(casilla());
    await waitFor(() => {
      expect(document.querySelector(".ig-tooltip")).toBeVisible();
    });
    await userEvent.click(casilla());
    expect(casilla()).toBeChecked();
  });

  it("con Tab, la que recibe el foco queda a la vista", async () => {
    render(
      <div style={{ height: 100, overflow: "auto" }} data-testid="lista">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i}>
            <Casilla>Opción {i}</Casilla>
          </div>
        ))}
      </div>,
    );
    for (let i = 0; i < 12; i++) await userEvent.tab();
    const ultima = screen.getAllByRole(rol)[11]!;
    expect(ultima).toHaveFocus();
    const abajo = (el: Element) => Math.floor(el.getBoundingClientRect().bottom);
    expect(abajo(ultima.nextElementSibling!)).toBeLessThanOrEqual(abajo(screen.getByTestId("lista")));
  });

  it("al marcarla no se mueve nada", async () => {
    render(
      <>
        <p>
          <Casilla>Una opción</Casilla> y otra
        </p>
        <p>Debajo</p>
      </>,
    );
    const sitios = () =>
      [casilla().parentElement!, screen.getByText("Debajo")].map((el) => el.getBoundingClientRect().top);
    const antes = sitios();
    await userEvent.click(screen.getByText("Una opción"));
    expect(casilla()).toBeChecked();
    expect(sitios()).toEqual(antes);
  });
});
