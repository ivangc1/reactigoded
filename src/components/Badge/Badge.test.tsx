import { describe, it, expect } from "vitest";
import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { Badge } from "./Badge";

const VARIANTS = ["brand", "secondary", "success", "warning", "danger", "info"] as const;
const SIZES = ["sm", "lg"] as const;

describe("Badge", () => {
  it("renderiza un span con clase wrapper y default variant=brand", () => {
    render(<Badge>Nuevo</Badge>);
    const el = screen.getByText("Nuevo");
    expect(el.tagName).toBe("SPAN");
    expect(el).toHaveClass("ig-badge", "ig-tone-brand");
  });

  describe.each(VARIANTS)("variant=%s", (v) => {
    it(`aplica clase ig-tone-${v}`, () => {
      render(<Badge variant={v}>x</Badge>);
      expect(screen.getByText("x")).toHaveClass(`ig-tone-${v}`);
    });

    it(`con appearance=outline, además, ig-badge-outline`, () => {
      render(
        <Badge appearance="outline" variant={v}>
          x
        </Badge>,
      );
      expect(screen.getByText("x")).toHaveClass("ig-badge", "ig-badge-outline", `ig-tone-${v}`, { exact: true });
    });
  });

  it("`neutral` no lleva clase de color", () => {
    render(
      <>
        <Badge variant="neutral">con fondo</Badge>
        <Badge variant="neutral" appearance="outline">con borde</Badge>
      </>,
    );
    expect(screen.getByText("con fondo")).toHaveClass("ig-badge", { exact: true });
    expect(screen.getByText("con borde")).toHaveClass("ig-badge", "ig-badge-outline", { exact: true });
  });

  describe.each(SIZES)("size=%s", (s) => {
    it(`aplica clase ig-badge-${s}`, () => {
      render(<Badge size={s}>x</Badge>);
      expect(screen.getByText("x")).toHaveClass(`ig-badge-${s}`);
    });
  });

  it("pill añade ig-badge-pill", () => {
    render(<Badge pill>P</Badge>);
    expect(screen.getByText("P")).toHaveClass("ig-badge-pill");
  });

  it("con `dot` se lee lo que haya dentro, aunque no sea una cadena, o tu `aria-label`", () => {
    const { rerender } = render(<Badge dot data-testid="punto">{3} avisos</Badge>);
    expect(screen.getByText("3 avisos")).toHaveClass("ig-sr-only");
    expect(screen.getByTestId("punto")).not.toHaveAttribute("role");
    rerender(<Badge dot aria-label="4 avisos" />);
    expect(screen.getByRole("img", { name: "4 avisos" })).toHaveClass("ig-badge-dot");
  });

  it("className del consumer se mergea sin pisar las del componente", () => {
    render(
      <Badge variant="brand" className="extra otra">
        x
      </Badge>,
    );
    const el = screen.getByText("x");
    expect(el).toHaveClass("ig-badge", "ig-tone-brand", "extra", "otra");
  });

  it("forwarda ref al span", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Badge ref={ref}>X</Badge>);
    expect(ref.current).toBeInstanceOf(HTMLSpanElement);
  });
});

describe("Badge — AllStates regression", () => {
  const VARIANTS = [
    "brand",
    "secondary",
    "success",
    "warning",
    "danger",
    "info",
  ] as const;

  it("AllStates renderiza variants × outline × pill × dot", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Badge.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    for (const v of VARIANTS) {
      expect(container.querySelector(`.ig-badge.ig-tone-${v}`)).not.toBeNull();
      expect(
        container.querySelector(`.ig-badge-outline.ig-tone-${v}`),
      ).not.toBeNull();
    }
    expect(container.querySelector(".ig-badge-pill")).not.toBeNull();
    expect(container.querySelector(".ig-badge-dot")).not.toBeNull();
  });
});
