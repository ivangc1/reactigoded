import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Switch } from "./Switch";

describe("Switch", () => {
  it("renderiza un input[type=checkbox] con role=switch dentro de un label", () => {
    render(<Switch>Activar</Switch>);
    const input = screen.getByRole("switch", { name: "Activar" });
    expect(input).toHaveAttribute("type", "checkbox");
    expect(input).not.toBeChecked();
  });

  it("sin `checked`, cambia al pulsarlo", async () => {
    render(<Switch>Activar</Switch>);
    const input = screen.getByRole("switch");
    expect(input).not.toBeChecked();
    await userEvent.click(input);
    expect(input).toBeChecked();
  });

  it("con `checked`, hace lo que diga el padre", () => {
    const { rerender } = render(<Switch checked={false} onChange={() => {}}>x</Switch>);
    expect(screen.getByRole("switch")).not.toBeChecked();
    rerender(<Switch checked onChange={() => {}}>x</Switch>);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("renderiza con clase wrapper y default variant=brand", () => {
    const { container } = render(<Switch>x</Switch>);
    const label = container.querySelector("label");
    expect(label).toHaveClass("ig-switch", "ig-switch-brand");
  });

  describe.each([
    ["brand"],
    ["secondary"],
    ["success"],
    ["warning"],
    ["danger"],
    ["info"],
  ] as const)("variant=%s", (v) => {
    it(`label recibe ig-switch-${v}`, () => {
      const { container } = render(<Switch variant={v}>x</Switch>);
      expect(container.querySelector("label")).toHaveClass(`ig-switch-${v}`);
    });
  });

  it("className del consumer se mergea sin pisar las del componente", () => {
    const { container } = render(
      <Switch variant="brand" className="extra otra">
        x
      </Switch>,
    );
    expect(container.querySelector("label")).toHaveClass(
      "ig-switch",
      "ig-switch-brand",
      "extra",
      "otra",
    );
  });

  it("disabled propaga al input y marca data-disabled en label", () => {
    const { container } = render(<Switch disabled>x</Switch>);
    expect(screen.getByRole("switch")).toBeDisabled();
    expect(container.querySelector("label")).toHaveAttribute(
      "data-disabled",
      "true",
    );
  });

  it("dispara onChange al click", async () => {
    const onChange = vi.fn();
    render(<Switch onChange={onChange}>x</Switch>);
    await userEvent.click(screen.getByRole("switch"));
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("se restablece con el formulario, también para quien no ve la pantalla", async () => {
    render(
      <form>
        <Switch name="avisos">Avisos</Switch>
        <Switch name="correo" defaultChecked>Correo</Switch>
        <button type="reset">Restablecer</button>
      </form>,
    );
    const estado = () =>
      screen.getAllByRole("switch").map((el) => [
        (el as HTMLInputElement).checked,
        // El estado es el del `<input>`: un `aria-checked` se quedaría con el de antes.
        el.getAttribute("aria-checked"),
      ]);
    for (const interruptor of screen.getAllByRole("switch")) await userEvent.click(interruptor);
    expect(estado()).toEqual([[true, null], [false, null]]);
    await userEvent.click(screen.getByRole("button", { name: "Restablecer" }));
    expect(estado()).toEqual([[false, null], [true, null]]);
  });

  it("con `checked` y sin `onChange` avisa React, y con `readOnly` no", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Switch checked readOnly>x</Switch>);
    expect(error).not.toHaveBeenCalled();
    render(<Switch checked>x</Switch>);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("without an `onChange` handler"));
  });
});

describe("Switch — AllStates regression", () => {
  const VARIANTS = [
    "brand",
    "secondary",
    "success",
    "warning",
    "danger",
    "info",
  ] as const;

  it("AllStates renderiza variants", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Switch.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    for (const v of VARIANTS) {
      expect(container.querySelector(`.ig-switch-${v}`)).not.toBeNull();
    }
  });

  // H-05 (gate review): describedBy alineado con Input/NativeSelect/Textarea.
  it("describedBy aplica aria-describedby + concatena con nativo", () => {
    render(
      <Switch
        aria-describedby="native-id"
        describedBy={["helper-1", "error-1"]}
      >
        x
      </Switch>,
    );
    const input = screen.getByRole("switch");
    expect(input).toHaveAttribute(
      "aria-describedby",
      "native-id helper-1 error-1",
    );
  });
});
