import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ErrorText } from "./ErrorText";

it("puesto y vacío, no deja hueco", () => {
  render(
    <div data-testid="campo" style={{ display: "grid" }}>
      <ErrorText>{""}</ErrorText>
    </div>,
  );
  expect(screen.getByTestId("campo").offsetHeight).toBe(0);
});
