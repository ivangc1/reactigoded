import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NativeSelect } from "@/components/NativeSelect";
import { Textarea } from "@/components/Textarea";
import { Input } from "./Input";
import { Label } from "./Label";
import { HelperText } from "./HelperText";
import { ErrorText } from "./ErrorText";
import { InputGroup } from "./InputGroup";
import { InputAddon } from "./InputAddon";

describe("Input", () => {
  it("renderiza un <input> con `ig-input`", () => {
    render(<Input placeholder="x" />);
    const el = screen.getByPlaceholderText("x");
    expect(el).toHaveClass("ig-input");
    expect(el.tagName).toBe("INPUT");
  });

  describe.each(["sm", "lg"] as const)("size=%s", (s) => {
    it(`aplica clase ig-input-${s}`, () => {
      render(<Input size={s} placeholder="x" />);
      expect(screen.getByPlaceholderText("x")).toHaveClass(`ig-input-${s}`);
    });
  });

  it.each([
    ["Input", Input],
    ["Textarea", Textarea],
    ["NativeSelect", NativeSelect],
  ])("%s: `state=\"invalid\"` pone `aria-invalid`, pero manda el tuyo", (_nombre, Campo) => {
    const { rerender } = render(<Campo aria-label="Correo" state="invalid" />);
    const campo = screen.getByLabelText("Correo");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    rerender(<Campo aria-label="Correo" aria-invalid />);
    expect(campo).toHaveAttribute("aria-invalid", "true");
    rerender(<Campo aria-label="Correo" state="invalid" aria-invalid={false} />);
    expect(campo).toHaveAttribute("aria-invalid", "false");
  });

  it("state=valid aplica clase y no añade aria-invalid", () => {
    render(<Input state="valid" placeholder="x" />);
    const el = screen.getByPlaceholderText("x");
    expect(el).toHaveClass("ig-input-valid");
    expect(el).not.toHaveAttribute("aria-invalid");
  });

  it("acepta input del usuario", async () => {
    render(<Input placeholder="email" />);
    const el = screen.getByPlaceholderText("email");
    await userEvent.type(el, "hola@test.com");
    expect(el).toHaveValue("hola@test.com");
  });

  it("className merge: la clase del consumer se añade sin pisar ig-input", () => {
    render(<Input placeholder="x" size="lg" state="invalid" className="my-input extra" />);
    const el = screen.getByPlaceholderText("x");
    expect(el).toHaveClass("ig-input");
    expect(el).toHaveClass("ig-input-lg");
    expect(el).toHaveClass("ig-input-invalid");
    expect(el).toHaveClass("my-input");
    expect(el).toHaveClass("extra");
  });
});

describe("Label", () => {
  it("required añade asterisco visible y clase", () => {
    render(<Label required>Email</Label>);
    const label = screen.getByText("Email").closest("label");
    expect(label).toHaveClass("ig-label", "ig-label-required");
    expect(label).toHaveTextContent("*");
  });
});

describe("HelperText / ErrorText", () => {
  it("HelperText renderiza un <p> con `ig-helper-text`", () => {
    render(<HelperText>Texto de ayuda</HelperText>);
    const el = screen.getByText("Texto de ayuda");
    expect(el.tagName).toBe("P");
    expect(el).toHaveClass("ig-helper-text");
  });

  it("ErrorText anuncia sus cambios sin interrumpir, y manda lo que le pases", () => {
    const { rerender } = render(<ErrorText>Falta la arroba</ErrorText>);
    const el = screen.getByText("Falta la arroba");
    expect(el).toHaveClass("ig-error-text");
    expect(el).toHaveAttribute("aria-live", "polite");
    expect(el).not.toHaveAttribute("role");
    rerender(
      <ErrorText role="status" aria-live="off">
        Falta la arroba
      </ErrorText>,
    );
    expect(el).toHaveAttribute("aria-live", "off");
    expect(el).toHaveAttribute("role", "status");
  });
});

describe("InputGroup / InputAddon", () => {
  it("InputGroup wrappea con `ig-input-group`", () => {
    render(
      <InputGroup data-testid="g">
        <InputAddon>$</InputAddon>
        <Input />
      </InputGroup>,
    );
    expect(screen.getByTestId("g")).toHaveClass("ig-input-group");
  });

  it("InputAddon renderiza con `ig-input-addon`", () => {
    render(<InputAddon>USD</InputAddon>);
    expect(screen.getByText("USD")).toHaveClass("ig-input-addon");
  });
});

describe("Input — AllStates regression", () => {
  it("AllStates renderiza states error/success y sizes", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Input.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    expect(container.querySelector(".ig-input-invalid")).not.toBeNull();
    expect(container.querySelector(".ig-input-valid")).not.toBeNull();
    expect(container.querySelector(".ig-input-sm")).not.toBeNull();
    expect(container.querySelector(".ig-input-lg")).not.toBeNull();
    expect(container.querySelectorAll(".ig-input").length).toBeGreaterThan(10);
  });
});
