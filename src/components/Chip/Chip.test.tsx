import { createRef, useState } from "react";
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

  it("`neutral`, por defecto, no lleva clase de color", () => {
    render(<Chip variant="neutral">Tag</Chip>);
    expect(screen.getByText("Tag")).toHaveClass("ig-chip", { exact: true });
  });

  describe.each([
    ["brand"],
    ["secondary"],
    ["success"],
    ["warning"],
    ["danger"],
    ["info"],
  ] as const)("variant=%s", (v) => {
    it(`aplica clase ig-tone-${v}`, () => {
      render(<Chip variant={v}>x</Chip>);
      expect(screen.getByText("x")).toHaveClass(`ig-tone-${v}`);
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

  it.each([undefined, () => {}])("`onSelectedChange` recibe lo contrario de `selected`, salvo con `preventDefault`", async (onRemove) => {
    const onSelectedChange = vi.fn();
    const onClick = vi.fn();
    const chip = (selected: boolean) => (
      <Chip selectable selected={selected} onSelectedChange={onSelectedChange} onClick={onClick} onRemove={onRemove}>
        Madrid
      </Chip>
    );
    const { rerender } = render(chip(false));
    await userEvent.click(screen.getByRole("button", { name: "Madrid" }));
    rerender(chip(true));
    await userEvent.click(screen.getByRole("button", { name: "Madrid" }));
    expect(onSelectedChange.mock.calls).toEqual([[true], [false]]);

    onClick.mockImplementation((e: React.MouseEvent) => {
      e.preventDefault();
    });
    await userEvent.click(screen.getByRole("button", { name: "Madrid" }));
    expect(onClick).toHaveBeenCalledTimes(3);
    expect(onSelectedChange).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["solo", undefined, []],
    ["con su ×", () => {}, ["Eliminar Madrid"]],
  ])("con `selectable`, %s, el aspecto va al chip entero y lo demás al botón que elige", (_, onRemove, aspas) => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = render(
      <Chip
        selectable
        onRemove={onRemove}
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
    expect([...chip.children]).toEqual([elige, ...aspas.map((name) => screen.getByRole("button", { name }))]);
  });

  it.each<[string, (elegido: boolean) => { onRemove?: (() => void) | undefined }]>([
    ["con `undefined`", (elegido) => ({ onRemove: elegido ? () => {} : undefined })],
    ["sin la prop", (elegido) => (elegido ? { onRemove: () => {} } : {})],
  ])("si la × solo sale cuando está elegido, el foco sigue en el botón que elige: %s", async (_, conAspa) => {
    function Filtro() {
      const [elegido, setElegido] = useState(false);
      return (
        <Chip selectable selected={elegido} onSelectedChange={setElegido} {...conAspa(elegido)}>
          Novela
        </Chip>
      );
    }
    render(<Filtro />);
    await userEvent.tab();
    for (const aspas of [1, 0]) {
      await userEvent.keyboard("{Enter}");
      expect(screen.queryAllByRole("button", { name: "Eliminar Novela" })).toHaveLength(aspas);
      expect(screen.getByRole("button", { name: "Novela" })).toHaveFocus();
    }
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
    await userEvent.click(screen.getByRole("button", { name: "Eliminar Tag" }));
    expect(onRemove).toHaveBeenCalledOnce();
    expect(onClickParent).not.toHaveBeenCalled();
  });

  describe("la × dice qué quita", () => {
    const Traducido = () => "Valencia";

    it.each([
      ["texto", "Madrid", "Eliminar Madrid"],
      ["texto a trozos", ["Talla: ", "M"], "Eliminar Talla: M"],
      ["un número", 2024, "Eliminar 2024"],
      ["texto dentro de algo", ["Talla ", <b key="t">M</b>], "Eliminar Talla M"],
      ["un icono y texto", [<i key="i" aria-hidden="true">place</i>, " Cádiz"], "Eliminar Cádiz"],
      ["un componente, que no se sabe qué pinta", <Traducido key="c" />, "Eliminar"],
    ])("con %s", (_, dentro, nombre) => {
      render(<Chip onRemove={() => {}}>{dentro}</Chip>);
      expect(screen.getByRole("button")).toHaveAttribute("aria-label", nombre);
    });

    it("lo que diga `removeLabel`, si lo hay", () => {
      render(
        <Chip onRemove={() => {}} removeLabel="Quitar Bilbao">
          Bilbao
        </Chip>,
      );
      expect(screen.getByRole("button")).toHaveAccessibleName("Quitar Bilbao");
    });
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
      expect(container.querySelector(`.ig-chip.ig-tone-${v}`)).not.toBeNull();
    }
    expect(container.querySelector(".ig-close")).not.toBeNull();
  });
});
