/**
 * El cristal con `prefers-reduced-transparency: reduce`: lo pide quien quita los
 * efectos de transparencia de su sistema.
 */
import { afterEach, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Card } from "@/components/Card";
import { Navbar } from "@/components/Navbar";
import { emula } from "@/test/emula";

const CLASES = [
  "ig-glass",
  "ig-glass-light",
  "ig-glass-medium",
  "ig-glass-heavy",
  "ig-glass-brand",
  "ig-glass-danger ig-glass-heavy",
];

afterEach(async () => {
  delete document.documentElement.dataset["theme"];
  await emula();
});

it.each([
  ["dark", "dark"],
  ["light", "light"],
  ["dark", "light"],
  ["light", "dark"],
])("tema %s, y %s en un trozo: el cristal deja ver lo de detrás, y opaco si se pide", async (pagina, trozo) => {
  document.documentElement.dataset["theme"] = pagina;
  const { container } = render(
    <div data-theme={trozo}>
      <Card glass />
      <Card glass variant="danger" />
      <Card glass variant="danger" appearance="soft" />
      <Navbar glass />
      {CLASES.map((clases) => (
        <div key={clases} className={clases} />
      ))}
    </div>,
  );
  const opacos = () =>
    [...container.firstElementChild!.children]
      .filter((el) => !/^rgba|\/ [\d.]+\)$/.test(getComputedStyle(el).backgroundColor))
      .map((el) => el.className);
  expect(opacos()).toEqual([]);
  await emula({ "prefers-reduced-transparency": "reduce" });
  expect(opacos()).toHaveLength(4 + CLASES.length);
});
