import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Textarea } from "./Textarea";

/** Sin el relleno ni el borde, que no cambian. */
const lineas = (el: Element) => Math.round((el.clientHeight - 16) / 21);

it("mide las líneas de `rows`, también si son pocas", () => {
  render([1, 2, 8].map((rows) => <Textarea key={rows} aria-label="Notas" rows={rows} />));
  expect(screen.getAllByRole("textbox").map(lineas)).toEqual([1, 2, 8]);
});

it("con `autoSize` empieza en una línea y crece con lo que se escribe, hasta media pantalla", async () => {
  render(<Textarea aria-label="Notas" autoSize />);
  const campo = screen.getByRole("textbox");
  expect(lineas(campo)).toBe(1);
  await userEvent.type(campo, "uno{Enter}dos{Enter}tres");
  await expect.poll(() => lineas(campo)).toBe(3);
  await userEvent.fill(campo, "línea\n".repeat(200));
  await expect.poll(() => campo.offsetHeight).toBe(window.innerHeight / 2);
});
