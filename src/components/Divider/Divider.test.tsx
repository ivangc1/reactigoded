import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Divider } from "./Divider";

describe("Divider", () => {
  it("renderiza un <hr> con `ig-divider` por defecto", () => {
    const { container } = render(<Divider />);
    const el = container.querySelector("hr");
    expect(el).not.toBeNull();
    expect(el).toHaveClass("ig-divider");
  });

  it("vertical es un <span role=separator> que se puede volver decorativo", () => {
    const { rerender } = render(<Divider orientation="vertical" data-testid="d" />);
    const el = screen.getByTestId("d");
    expect(el.tagName).toBe("SPAN");
    expect(el).toHaveClass("ig-divider", "ig-divider-vertical");
    expect(el).toHaveAttribute("role", "separator");
    expect(el).toHaveAttribute("aria-orientation", "vertical");

    rerender(<Divider orientation="vertical" role="presentation" data-testid="d" />);
    expect(el).toHaveAttribute("role", "presentation");
  });

  it("con texto es un <div> que lo lleva en un <span>, y sin nada que pintar sigue siendo un <hr>", () => {
    const { container, rerender } = render(<Divider>ó</Divider>);
    const el = container.firstElementChild;
    expect(el?.tagName).toBe("DIV");
    expect(el).toHaveClass("ig-divider", "ig-divider-with-text");
    expect(el?.innerHTML).toBe("<span>ó</span>");

    rerender(<Divider>{false}</Divider>);
    expect(container.querySelector("hr")).toHaveClass("ig-divider");
    expect(container.querySelector("div.ig-divider")).toBeNull();
  });

  describe.each([
    ["brand"],
    ["secondary"],
    ["success"],
    ["warning"],
    ["danger"],
    ["info"],
  ] as const)("variant=%s", (v) => {
    it(`<hr> recibe ig-tone-${v}`, () => {
      const { container } = render(<Divider variant={v} />);
      expect(container.querySelector("hr")).toHaveClass(`ig-tone-${v}`);
    });
  });

  it("dashed añade ig-divider-dashed", () => {
    const { container } = render(<Divider dashed />);
    expect(container.querySelector("hr")).toHaveClass("ig-divider-dashed");
  });
});

describe("Divider — AllStates regression", () => {
  it("AllStates renderiza variants y dashed", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Divider.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    expect(container.querySelector(".ig-divider.ig-tone-brand")).not.toBeNull();
    expect(container.querySelector(".ig-divider.ig-tone-success")).not.toBeNull();
    expect(container.querySelector(".ig-divider.ig-tone-danger")).not.toBeNull();
    expect(container.querySelector(".ig-divider-dashed")).not.toBeNull();
    expect(container.querySelector(".ig-divider-vertical")).not.toBeNull();
    expect(container.querySelector(".ig-divider-with-text")).not.toBeNull();
  });
});
