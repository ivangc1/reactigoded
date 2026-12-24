import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Textarea } from "./Textarea";

describe("Textarea", () => {
  it("renderiza un <textarea> con `ig-textarea` por defecto", () => {
    render(<Textarea aria-label="bio" />);
    const el = screen.getByLabelText("bio");
    expect(el.tagName).toBe("TEXTAREA");
    expect(el).toHaveClass("ig-textarea");
  });

  it("autoSize suma `ig-textarea-auto` a la clase base", () => {
    render(<Textarea autoSize aria-label="bio" />);
    const el = screen.getByLabelText("bio");
    expect(el).toHaveClass("ig-textarea", "ig-textarea-auto");
  });

  it("state=invalid aplica clase y aria-invalid", () => {
    render(<Textarea state="invalid" aria-label="bio" />);
    const el = screen.getByLabelText("bio");
    expect(el).toHaveClass("ig-textarea-invalid");
    expect(el).toHaveAttribute("aria-invalid", "true");
  });

  it("acepta input multilínea", async () => {
    render(<Textarea aria-label="bio" />);
    const el = screen.getByLabelText("bio");
    await userEvent.type(el, "linea 1{enter}linea 2");
    expect(el).toHaveValue("linea 1\nlinea 2");
  });
});
