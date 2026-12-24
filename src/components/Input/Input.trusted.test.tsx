/**
 * Qué color de borde gana en un campo enfocado lo decide la cascada de la hoja
 * del DS, que happy-dom no resuelve.
 */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { NativeSelect } from "@/components/NativeSelect";
import { Textarea } from "@/components/Textarea";
import { Input } from "./Input";

it.each([
  ["invalid", "error"],
  ["valid", "success"],
] as const)("con el foco, un campo %s conserva el color de su borde", async (state, clase) => {
  render(
    <>
      {/* Se mira el estado final, no el camino. */}
      <style>{"* { transition: none !important }"}</style>
      <Input state={state} aria-label="Input" />
      <input className={`ig-input ${clase}`} aria-label="Solo clases" />
      <Textarea state={state} aria-label="Textarea" />
      <NativeSelect state={state} aria-label="NativeSelect" />
    </>,
  );

  for (const nombre of ["Input", "Solo clases", "Textarea", "NativeSelect"]) {
    const campo = screen.getByLabelText(nombre);
    const enReposo = getComputedStyle(campo).borderColor;
    await userEvent.tab();
    expect(campo).toHaveFocus();
    expect.soft(getComputedStyle(campo).borderColor, nombre).toBe(enReposo);
  }
});
