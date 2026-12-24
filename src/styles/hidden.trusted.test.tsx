/**
 * `hidden` esconde cualquier parte del DS y cualquier utilidad, aunque su clase
 * diga `display: flex`.
 */
import type { ComponentType, ReactElement } from "react";
import { afterEach, expect, it } from "vitest";
import { composeStories } from "@storybook/react-vite";
import { render } from "@testing-library/react";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Radio } from "@/components/Radio";
import { Slider } from "@/components/Slider";
import { Switch } from "@/components/Switch";
import { Table, TableBody, TableCell, TableRow } from "@/components/Table";
import { conReset } from "@/test/reset";
import tokens from "@/styles/igoded-tokens.css?raw";
import utilidades from "@/styles/igoded-utilities.css?inline";
import { createGenerator } from "../tools/generator.ts";

const historias = Object.values(
  import.meta.glob<Parameters<typeof composeStories>[0]>("../components/**/*.stories.tsx", { eager: true }),
).flatMap((modulo) => Object.values<ComponentType>(composeStories(modulo)));

const clasesConDisplay = [...utilidades.matchAll(/^\.(ig-[\w-]+) \{[^}]*\bdisplay:/gm)].map(([, clase = ""]) => clase);

afterEach(() => {
  conReset(true);
});

it.each([
  ["con", true],
  ["sin", false],
])("nada se ve con `hidden`, %s `reset.css`", (_, reset) => {
  conReset(reset);
  const { baseElement } = render(
    <>
      <style>{".mia { display: flex }"}</style>
      {historias.map((Historia, i) => (
        <Historia key={i} />
      ))}
      {clasesConDisplay.map((clase) => (
        <div key={clase} className={clase} />
      ))}
      <div className="mia ig-card" />
    </>,
  );
  // En todo el documento: un menú abierto sale fuera de su story.
  const partes = [...baseElement.querySelectorAll('[class^="ig-"], [class*=" ig-"], img')];
  expect(partes.length).toBeGreaterThan(1000);
  const seVen = partes.filter((parte) => {
    parte.setAttribute("hidden", "");
    const { display } = getComputedStyle(parte);
    parte.removeAttribute("hidden");
    return display !== "none";
  });
  expect([...new Set(seVen.map((parte) => parte.getAttribute("class") ?? parte.tagName))]).toEqual([]);
});

it.each([
  "mia md:ig-flex",
  "md:enabled:first:only:ig-flex", // pesa más que la regla de `hidden`
  "mia\n\tig-flex",
  "mia\nig-flex",
])("%j se esconde con `hidden`", (clases) => {
  const { css } = createGenerator({ utilities: utilidades, tokens }).generate(clases.split(/\s+/));
  const pon = (hidden: boolean) => (
    <>
      <style>{css}</style>
      <div>
        <button className={clases} hidden={hidden} />
      </div>
    </>
  );
  const { container, rerender } = render(pon(false));
  const display = () => getComputedStyle(container.querySelector("button")!).display;
  expect(display()).toBe("flex");
  rerender(pon(true));
  expect(display()).toBe("none");
});

it.each<[string, ReactElement]>([
  ["Checkbox", <Checkbox hidden>Acepto</Checkbox>],
  ["Radio", <Radio hidden name="plan">Gratis</Radio>],
  ["Switch", <Switch hidden>Avisos</Switch>],
  ["Slider", <Slider hidden aria-label="Volumen" showValue />],
  ["Chip con dos botones", <Chip hidden selectable onRemove={() => {}}>Novela</Chip>],
  [
    "Table con `scrollable`",
    <Table hidden scrollable>
      <TableBody>
        <TableRow>
          <TableCell>1</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  ],
])("%s: `hidden` esconde también la caja que lo rodea", (_, elemento) => {
  const { container } = render(elemento);
  expect(getComputedStyle(container.firstElementChild!).display).toBe("none");
});

it("`hidden=\"until-found\"` lo sigue llevando el navegador", () => {
  const { container } = render(<div className="ig-card" />);
  container.firstElementChild!.setAttribute("hidden", "until-found");
  const { display, contentVisibility } = getComputedStyle(container.firstElementChild!);
  expect([display, contentVisibility]).toEqual(["flow-root", "hidden"]);
});
