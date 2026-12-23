import { createRef } from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Spinner } from "./Spinner";

const aro = () => screen.getByRole("status");

describe("Spinner", () => {
  it("lleva dentro el texto que se anuncia: «Cargando…», o el `aria-label`", () => {
    const { rerender } = render(<Spinner />);
    expect(aro()).toHaveTextContent("Cargando…");
    rerender(<Spinner aria-label="Procesando el pago…" />);
    expect(aro()).toHaveTextContent("Procesando el pago…");
    // No es también su nombre: se leería dos veces.
    expect(aro()).not.toHaveAttribute("aria-label");
  });

  it("con `aria-hidden` no se oye", () => {
    render(<Spinner aria-hidden="true" />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it.each(["brand", "secondary", "success", "warning", "danger", "info"] as const)(
    "variant=%s pone su clase",
    (variant) => {
      render(<Spinner variant={variant} />);
      expect(aro()).toHaveClass("ig-spinner", `ig-tone-${variant}`, { exact: true });
    },
  );

  it.each(["xs", "sm", "lg", "xl"] as const)("size=%s pone su clase", (size) => {
    render(<Spinner size={size} />);
    expect(aro()).toHaveClass("ig-spinner", "ig-tone-brand", `ig-spinner-${size}`, {
      exact: true,
    });
  });

  it("entrega el elemento en `ref`", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Spinner ref={ref} />);
    expect(ref.current).toBe(aro());
  });
});

describe("Spinner — AllStates", () => {
  it("enseña las variantes en todos los tamaños", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Spinner.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    for (const v of ["brand", "secondary", "success", "warning", "danger", "info"]) {
      expect(container.querySelectorAll(`.ig-spinner.ig-tone-${v}`)).toHaveLength(5);
    }
  });
});
