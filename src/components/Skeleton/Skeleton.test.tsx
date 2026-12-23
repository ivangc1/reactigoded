import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Skeleton, SkeletonContainer } from "./Skeleton";

describe("Skeleton", () => {
  it("no se oye: es solo un dibujo", () => {
    const { container } = render(<Skeleton />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    const el = container.querySelector(".ig-skeleton");
    expect(el).toHaveAttribute("role", "presentation");
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el).toHaveClass("ig-skeleton-text");
  });

  it.each(["text", "title", "avatar", "card", "image", "button"] as const)(
    "shape=%s pone su clase",
    (shape) => {
      const { container } = render(<Skeleton shape={shape} />);
      expect(container.firstElementChild).toHaveClass("ig-skeleton", `ig-skeleton-${shape}`, {
        exact: true,
      });
    },
  );

  it("`size` pone la clase del tamaño del avatar", () => {
    const { container } = render(<Skeleton shape="avatar" size="xl" />);
    expect(container.firstElementChild).toHaveClass(
      "ig-skeleton",
      "ig-skeleton-avatar",
      "ig-skeleton-avatar-xl",
      { exact: true },
    );
  });

  it("permite style y className extra", () => {
    const { container } = render(
      <Skeleton style={{ width: 200 }} className="extra" />,
    );
    const el = container.querySelector(".ig-skeleton") as HTMLElement;
    expect(el).toHaveClass("extra");
    expect(el).toHaveStyle({ width: "200px" });
  });
});

describe("SkeletonContainer", () => {
  it("avisa una vez de la carga del grupo, con «Cargando contenido…» o el `aria-label`", () => {
    const { rerender } = render(
      <SkeletonContainer>
        <Skeleton />
        <Skeleton />
      </SkeletonContainer>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Cargando contenido…");
    rerender(
      <SkeletonContainer aria-label="Cargando los pedidos">
        <Skeleton />
      </SkeletonContainer>,
    );
    const zona = screen.getByRole("status");
    expect(zona).toHaveTextContent("Cargando los pedidos");
    // Ni el nombre, que se leería dos veces, ni `aria-busy`, que manda esperar.
    expect(zona).not.toHaveAttribute("aria-label");
    expect(zona).not.toHaveAttribute("aria-busy");
  });
});

describe("Skeleton — AllStates", () => {
  it("AllStates renderiza múltiples skeletons", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Skeleton.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    expect(container.querySelectorAll(".ig-skeleton").length).toBeGreaterThan(8);
  });
});
