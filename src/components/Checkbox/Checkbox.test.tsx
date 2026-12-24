import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("renderiza input checkbox con label asociado", () => {
    render(<Checkbox>Acepto</Checkbox>);
    const input = screen.getByRole("checkbox", { name: "Acepto" });
    expect(input).toHaveAttribute("type", "checkbox");
  });

  it("renderiza con clase wrapper y default variant=brand", () => {
    const { container } = render(<Checkbox>x</Checkbox>);
    expect(container.querySelector("label")).toHaveClass(
      "ig-checkbox",
      "ig-checkbox-brand",
    );
  });

  describe.each([
    ["brand"],
    ["secondary"],
    ["success"],
    ["warning"],
    ["danger"],
    ["info"],
  ] as const)("variant=%s", (v) => {
    it(`label recibe ig-checkbox-${v}`, () => {
      const { container } = render(<Checkbox variant={v}>x</Checkbox>);
      expect(container.querySelector("label")).toHaveClass(`ig-checkbox-${v}`);
    });
  });

  it("`className` y `style` van a la etiqueta, y lo demás al `<input>`", () => {
    render(
      <Checkbox className="mia" style={{ marginTop: 40 }} title="Ayuda">
        x
      </Checkbox>,
    );
    const input = screen.getByRole("checkbox");
    const label = input.closest("label");
    expect(label).toHaveClass("ig-checkbox", "ig-checkbox-brand", "mia");
    expect(label).toHaveStyle({ marginTop: "40px" });
    expect(input).toHaveAttribute("title", "Ayuda");
    expect(input).not.toHaveAttribute("style");
  });

  it("disabled propaga al input", () => {
    render(<Checkbox disabled>x</Checkbox>);
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });

  it("dispara onChange al click sobre el label", async () => {
    const onChange = vi.fn();
    render(<Checkbox onChange={onChange}>Click</Checkbox>);
    await userEvent.click(screen.getByText("Click"));
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("con `indeterminate` está a medias, también después de pulsarla, hasta que la quites", async () => {
    const { rerender } = render(<Checkbox indeterminate>Todas</Checkbox>);
    const input = screen.getByRole("checkbox");
    expect(input).toBePartiallyChecked();
    await userEvent.click(input);
    expect(input).toBePartiallyChecked();
    // El estado lo da el `<input>`: «ARIA in HTML» no deja repetirlo con `aria-checked`.
    expect(input.getAttributeNames()).not.toContain("aria-checked");
    rerender(<Checkbox>Todas</Checkbox>);
    expect(input).toBeChecked();
  });

  it("con `checked` y sin `onChange` avisa React, y con `readOnly` no", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Checkbox checked readOnly>x</Checkbox>);
    expect(error).not.toHaveBeenCalled();
    render(<Checkbox checked>x</Checkbox>);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("without an `onChange` handler"));
  });
});

describe("Checkbox — AllStates regression", () => {
  const VARIANTS = [
    "brand",
    "secondary",
    "success",
    "warning",
    "danger",
    "info",
  ] as const;

  it("AllStates renderiza variants × estados", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Checkbox.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    for (const v of VARIANTS) {
      expect(container.querySelector(`.ig-checkbox-${v}`)).not.toBeNull();
    }
  });
});
