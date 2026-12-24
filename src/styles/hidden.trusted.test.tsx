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
import utilidades from "@/styles/igoded-utilities.css?inline";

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
  const { container } = render(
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
  const partes = [...container.querySelectorAll('[class^="ig-"], [class*=" ig-"], img')];
  expect(partes.length).toBeGreaterThan(1000);
  const seVen = partes.filter((parte) => {
    parte.setAttribute("hidden", "");
    const { display } = getComputedStyle(parte);
    parte.removeAttribute("hidden");
    return display !== "none";
  });
  expect([...new Set(seVen.map((parte) => parte.getAttribute("class") ?? parte.tagName))]).toEqual([]);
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
  expect([display, contentVisibility]).toEqual(["block", "hidden"]);
});
