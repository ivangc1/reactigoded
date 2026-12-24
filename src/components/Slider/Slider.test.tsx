import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Slider } from "./Slider";

describe("Slider", () => {
  it("renderiza un input[type=range] con `ig-slider`", () => {
    render(<Slider aria-label="vol" />);
    const el = screen.getByLabelText("vol");
    expect(el).toHaveAttribute("type", "range");
    expect(el).toHaveClass("ig-slider");
  });

  it("showValue muestra el valor inicial", () => {
    render(<Slider aria-label="vol" showValue defaultValue={42} />);
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("formatValue formatea el valor visible", () => {
    render(
      <Slider
        aria-label="vol"
        showValue
        defaultValue={70}
        formatValue={(v) => `${String(v)}%`}
      />,
    );
    expect(screen.getByText("70%")).toBeInTheDocument();
  });

  it("dispara onValueChange y actualiza el valor visible no-controlado", () => {
    const onValueChange = vi.fn();
    render(
      <Slider
        aria-label="vol"
        showValue
        defaultValue={10}
        onValueChange={onValueChange}
      />,
    );
    const el = screen.getByLabelText("vol");
    fireEvent.change(el, { target: { value: "85" } });
    expect(onValueChange).toHaveBeenCalled();
    expect(screen.getByText("85")).toBeInTheDocument();
  });

  it("onValueChange recibe el valor decodificado como número", () => {
    const onValueChange = vi.fn();
    render(<Slider aria-label="v" onValueChange={onValueChange} defaultValue={10} />);
    const el = screen.getByLabelText("v");
    fireEvent.change(el, { target: { value: "55" } });
    expect(onValueChange).toHaveBeenCalledWith(55);
  });

  it("formatValue produce aria-valuetext", () => {
    render(
      <Slider
        aria-label="vol"
        defaultValue={75}
        formatValue={(v) => `${String(v)}%`}
      />,
    );
    expect(screen.getByLabelText("vol")).toHaveAttribute(
      "aria-valuetext",
      "75%",
    );
  });

  it("sin formatValue NO emite aria-valuetext", () => {
    render(<Slider aria-label="v" defaultValue={50} />);
    expect(screen.getByLabelText("v")).not.toHaveAttribute("aria-valuetext");
  });

  it("transición uncontrolled → controlled: el wrapper React→DOM respeta value externo", () => {
    // Dispara "changing an uncontrolled input to be controlled" a propósito.
    // Silenciado local para la policy de stderr — controlled/uncontrolled
    // NO está allowlisted globalmente (se caza salvo donde es intencional).
    vi.spyOn(console, "error").mockImplementation(() => {});
    // Smoke test del wrapping React→DOM. Antes este test verificaba el
    // warning de React vía `console.error` mock, pero React deduplica
    // ese warning por worker y vitest corre con `isolate: false` —
    // resultaba flaky según orden. El comportamiento importante para el
    // consumer es que el input nativo refleje el value externo tras la
    // transición; el warning de React es side-effect de React, no del DS.
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Slider aria-label="v" defaultValue={20} />,
    );
    expect(screen.getByLabelText<HTMLInputElement>("v").value).toBe("20");

    rerender(<Slider aria-label="v" value={50} onValueChange={onValueChange} />);
    expect(screen.getByLabelText<HTMLInputElement>("v").value).toBe("50");
  });

  it("transición controlled → uncontrolled: el wrapper React→DOM mantiene el input nativo", () => {
    // Dispara "changing a controlled input to be uncontrolled" a propósito.
    // Silenciado local para la policy de stderr.
    vi.spyOn(console, "error").mockImplementation(() => {});
    // Smoke test del wrapping React→DOM en input[type=range]. El
    // contrato abstracto del hook lo cubre useControllableState.test.ts;
    // aquí solo verificamos que el componente sigue vivo y rendereando
    // un input válido tras la transición.
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Slider aria-label="v" value={50} onValueChange={onValueChange} />,
    );
    const input = screen.getByLabelText<HTMLInputElement>("v");
    expect(input.value).toBe("50");
    expect(input).toHaveAttribute("type", "range");

    rerender(<Slider aria-label="v" defaultValue={20} />);
    const inputAfter = screen.getByLabelText<HTMLInputElement>("v");
    expect(inputAfter).toHaveAttribute("type", "range");
    expect(inputAfter).toHaveClass("ig-slider");
  });

  it.each([false, true])("`className` y `style` van a la caja, y lo demás al `<input>` (showValue: %s)", (showValue) => {
    const { container } = render(
      <Slider aria-label="v" className="mia" style={{ width: 100 }} title="Volumen" showValue={showValue} />,
    );
    expect(container.firstElementChild).toHaveClass("ig-slider-group", "mia");
    expect(container.firstElementChild).toHaveStyle({ width: "100px" });
    expect(screen.getByRole("slider")).toHaveAttribute("title", "Volumen");
    expect(screen.getByRole("slider")).toHaveClass("ig-slider", { exact: true });
    expect(screen.getByRole("slider")).not.toHaveAttribute("style");
  });

  it("enseñar el número no cambia el `<input>`: ni pierde el valor ni corta un arrastre", () => {
    const { rerender } = render(<Slider aria-label="v" defaultValue={20} />);
    const slider = screen.getByRole("slider");
    fireEvent.change(slider, { target: { value: "55" } });
    rerender(<Slider aria-label="v" defaultValue={20} showValue />);
    expect(screen.getByRole("slider")).toBe(slider);
    expect(screen.getByText("55")).toBeInTheDocument();
  });

  it("tu `aria-valuetext` gana al de `formatValue`", () => {
    render(<Slider aria-label="v" defaultValue={3} formatValue={String} aria-valuetext="regular" />);
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "regular");
  });

  it("con `value` y sin `onValueChange`, avisa React", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(<Slider aria-label="v" value={3} onValueChange={() => {}} />);
    rerender(<Slider aria-label="v" value={3} disabled />);
    expect(error).not.toHaveBeenCalled();
    rerender(<Slider key="otro" aria-label="v" value={3} />);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("without an `onChange` handler"));
  });
});
