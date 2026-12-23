import { createRef } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Chip } from "./Chip";

describe("Chip", () => {
  it("renderiza un <span> con `ig-chip` por defecto", () => {
    render(<Chip>Tag</Chip>);
    const el = screen.getByText("Tag");
    expect(el.tagName).toBe("SPAN");
    expect(el).toHaveClass("ig-chip");
  });

  describe.each([
    ["brand"],
    ["secondary"],
    ["success"],
    ["warning"],
    ["danger"],
    ["info"],
  ] as const)("variant=%s", (v) => {
    it(`aplica clase ig-chip-${v}`, () => {
      render(<Chip variant={v}>x</Chip>);
      expect(screen.getByText("x")).toHaveClass(`ig-chip-${v}`);
    });
  });

  describe.each(["sm", "lg"] as const)("size=%s", (s) => {
    it(`aplica clase ig-chip-${s}`, () => {
      render(<Chip size={s}>x</Chip>);
      expect(screen.getByText("x")).toHaveClass(`ig-chip-${s}`);
    });
  });

  it("selectable + selected: renderiza button con aria-pressed=true", () => {
    render(
      <Chip selectable selected>
        Tag
      </Chip>,
    );
    const btn = screen.getByRole("button", { name: "Tag" });
    expect(btn).toHaveAttribute("aria-pressed", "true");
  });

  it("selectable sin selected: aria-pressed=false", () => {
    render(<Chip selectable>Tag</Chip>);
    expect(screen.getByRole("button", { name: "Tag" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("con `selectable` y `onRemove`, el aspecto va al chip entero y lo demás al botón que elige", () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = render(
      <Chip
        selectable
        onRemove={() => {}}
        ref={ref}
        id="madrid"
        aria-describedby="ayuda"
        className="propia"
        style={{ marginTop: "4px" }}
      >
        Madrid
      </Chip>,
    );
    const chip = container.firstElementChild!;
    expect(chip).toHaveClass("ig-chip", "ig-chip-selectable", "propia", { exact: true });
    expect(chip).toHaveStyle({ marginTop: "4px" });

    const elige = screen.getByRole("button", { name: "Madrid" });
    expect(ref.current).toBe(elige);
    expect(elige).toHaveClass("ig-chip-action", { exact: true });
    expect(elige).toHaveAttribute("id", "madrid");
    expect(elige).toHaveAttribute("aria-describedby", "ayuda");
    expect(elige).not.toHaveAttribute("style");
    // La × va al lado, no dentro.
    expect([...chip.children]).toEqual([elige, screen.getByRole("button", { name: "Eliminar" })]);
  });

  it("solo se elige con `selectable`, y siempre es un `type=button`", () => {
    // @ts-expect-error -- sin `selectable` nadie anunciaría que está elegido
    render(<Chip selected>Suelto</Chip>);
    expect(screen.getByText("Suelto")).toHaveClass("ig-chip", { exact: true });
    // @ts-expect-error -- ni que está deshabilitado
    render(<Chip disabled>Fijo</Chip>);

    // @ts-expect-error -- ni enviar un formulario ni decir por su cuenta si está pulsado
    render(<Chip selectable type="submit" aria-pressed="mixed">Elegible</Chip>);
    const elegible = screen.getByRole("button", { name: "Elegible" });
    expect(elegible).toHaveAttribute("type", "button");
    expect(elegible).toHaveAttribute("aria-pressed", "false");
  });

  it("onRemove dispara al click en la X y detiene propagación", async () => {
    const onRemove = vi.fn();
    const onClickParent = vi.fn();
    render(
      // El test verifica detención de propagación; el div no necesita
      // ser interactivo con teclado, solo un wrapper para el evento.
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events,jsx-a11y/no-static-element-interactions
      <div onClick={onClickParent}>
        <Chip selectable onRemove={onRemove}>
          Tag
        </Chip>
      </div>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(onRemove).toHaveBeenCalledOnce();
    expect(onClickParent).not.toHaveBeenCalled();
  });

  it("removeLabel personalizado", () => {
    render(
      <Chip onRemove={() => {}} removeLabel="Quitar tag">
        x
      </Chip>,
    );
    expect(
      screen.getByRole("button", { name: "Quitar tag" }),
    ).toBeInTheDocument();
  });
});

describe("Chip — AllStates regression", () => {
  const VARIANTS = [
    "brand",
    "secondary",
    "success",
    "warning",
    "danger",
    "info",
  ] as const;

  it("AllStates renderiza variants × sizes × removable", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Chip.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    for (const v of VARIANTS) {
      expect(container.querySelector(`.ig-chip-${v}`)).not.toBeNull();
    }
    expect(container.querySelector(".ig-chip-close")).not.toBeNull();
  });
});
