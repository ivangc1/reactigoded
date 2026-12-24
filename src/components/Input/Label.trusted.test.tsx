import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Label } from "./Label";

it("un `<legend>` con su clase se ve igual que él", () => {
  render(
    <fieldset>
      <legend className="ig-label">Plan</legend>
      <Label>Nombre</Label>
    </fieldset>,
  );
  const aspecto = (texto: string) => {
    const { color, font, margin, padding } = getComputedStyle(screen.getByText(texto));
    return { color, font, margin, padding };
  };
  expect(aspecto("Plan")).toEqual(aspecto("Nombre"));
});
