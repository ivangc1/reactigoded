/**
 * Las utilidades con estado en Chromium. Sus hojas las genera el plugin `estados()`,
 * iguales que las que se publican.
 */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import groupHover from "@/styles/state/group-hover.css?inline";
import hover from "@/styles/state/hover.css?inline";
import peerChecked from "@/styles/state/peer-checked.css?inline";

const estilo = (texto: string) => getComputedStyle(screen.getByText(texto));

it("cada una hace efecto en su estado, y solo en él", async () => {
  render(
    <>
      <style>{groupHover + peerChecked + hover}</style>
      <p className="ig-group">
        Grupo <span className="group-hover:ig-underline">del grupo</span>
      </p>
      <input type="checkbox" aria-label="Casilla" className="ig-peer" />
      <span className="peer-checked:ig-line-through">del hermano</span>
      <p className="hover:ig-uppercase">propia</p>
    </>,
  );
  const lineas = () => [estilo("del grupo").textDecorationLine, estilo("del hermano").textDecorationLine, estilo("propia").textTransform];
  expect(lineas()).toEqual(["none", "none", "none"]);
  await userEvent.click(screen.getByRole("checkbox"));
  expect(lineas()).toEqual(["none", "line-through", "none"]);
  await userEvent.hover(screen.getByText("del grupo"));
  expect(lineas()).toEqual(["underline", "line-through", "none"]);
  await userEvent.hover(screen.getByText("propia"));
  expect(lineas()).toEqual(["none", "line-through", "uppercase"]);
});

it("con dos estados a la vez gana la hoja que va después", async () => {
  render(
    <>
      <style>{groupHover + hover}</style>
      <p className="ig-group">
        <span className="hover:ig-p-2 group-hover:ig-p-8">Los dos</span>
      </p>
    </>,
  );
  await userEvent.hover(screen.getByText("Los dos"));
  expect(estilo("Los dos").padding).toBe("8px");
});

it("las que separan a los hijos siguen actuando en los hijos", async () => {
  render(
    <>
      <style>{hover}</style>
      <p className="ig-flex hover:ig-space-x-4" data-testid="caja">
        <span>Uno</span>
        <span>Dos</span>
      </p>
    </>,
  );
  await userEvent.hover(screen.getByTestId("caja"));
  expect(getComputedStyle(screen.getByTestId("caja")).marginLeft).toBe("0px");
  expect([estilo("Uno").marginLeft, estilo("Dos").marginLeft]).toEqual(["0px", "16px"]);
});
