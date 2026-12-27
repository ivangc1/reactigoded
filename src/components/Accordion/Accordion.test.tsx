import { describe, it, expect, expectTypeOf, vi } from "vitest";
import { createRef, useState, type MouseEvent } from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  type AccordionContentProps,
  type AccordionProps,
  type AccordionTriggerProps,
} from "./index";
import { useAccordion, useAccordionItem } from "./AccordionContext";

type SingleAccordionTestProps = {
  defaultValue?: string | null;
  value?: string | null;
  collapsible?: boolean;
  onValueChange?: (value: string | null) => void;
  testId?: string;
};

function basicAccordion(props: SingleAccordionTestProps = {}) {
  const { testId, ...rest } = props;
  return (
    <Accordion type="single" data-testid={testId} {...rest}>
      <AccordionItem value="a">
        <AccordionTrigger>Alpha</AccordionTrigger>
        <AccordionContent>Contenido A</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Beta</AccordionTrigger>
        <AccordionContent>Contenido B</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionTrigger>Gamma</AccordionTrigger>
        <AccordionContent>Contenido C</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

describe("Accordion", () => {
  it("renderiza el contenedor con clase ig-accordion", () => {
    render(basicAccordion({ testId: "acc" }));
    expect(screen.getByTestId("acc")).toHaveClass("ig-accordion");
  });

  it("el botón lleva aria-expanded y aria-controls, y el panel, su nombre", () => {
    render(basicAccordion({ defaultValue: "a" }));
    const boton = screen.getByRole("button", { name: "Alpha" });
    expect(boton).toHaveAttribute("aria-expanded", "true");
    const panel = screen.getByRole("region", { name: "Alpha" });
    expect(boton).toHaveAttribute("aria-controls", panel.id);
    // Cerrado no hay panel al que apuntar.
    expect(screen.getByRole("button", { name: "Beta" })).not.toHaveAttribute("aria-controls");
    expect(panel).toHaveAttribute("aria-labelledby", boton.id);
  });

  it("con espacios en el value, el botón y su panel se siguen encontrando", () => {
    render(
      <Accordion defaultValue="gastos de envío">
        <AccordionItem value="gastos de envío">
          <AccordionTrigger>Envío</AccordionTrigger>
          <AccordionContent>Gratis desde 30 €</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const panel = screen.getByRole("region", { name: "Envío" });
    expect(panel.id).not.toMatch(/\s/);
    expect(screen.getByRole("button")).toHaveAttribute("aria-controls", panel.id);
  });

  it("modo single: solo un panel visible", () => {
    render(basicAccordion({ defaultValue: "b" }));
    expect(screen.getByText("Contenido B")).toBeInTheDocument();
    expect(screen.queryByText("Contenido A")).not.toBeInTheDocument();
    expect(screen.queryByText("Contenido C")).not.toBeInTheDocument();
  });

  it("pulsar el botón abre el item (sin controlar, single)", async () => {
    const user = userEvent.setup();
    render(basicAccordion());
    await user.click(screen.getByRole("button", { name: "Beta" }));
    expect(screen.getByText("Contenido B")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Beta" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("single con collapsible={false}: volver a pulsar el abierto no lo cierra", async () => {
    const user = userEvent.setup();
    render(basicAccordion({ defaultValue: "a", collapsible: false }));
    const boton = screen.getByRole("button", { name: "Alpha" });
    await user.click(boton);
    expect(boton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Contenido A")).toBeInTheDocument();
  });

  it("single: volver a pulsar el abierto lo cierra", async () => {
    const user = userEvent.setup();
    render(basicAccordion({ defaultValue: "a" }));
    const boton = screen.getByRole("button", { name: "Alpha" });
    await user.click(boton);
    expect(boton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Contenido A")).not.toBeInTheDocument();
  });

  it("modo multiple: varios items abiertos a la vez", async () => {
    const user = userEvent.setup();
    render(
      <Accordion type="multiple" defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>Alpha</AccordionTrigger>
          <AccordionContent>Contenido A</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Beta</AccordionTrigger>
          <AccordionContent>Contenido B</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    await user.click(screen.getByRole("button", { name: "Beta" }));
    expect(screen.getByText("Contenido A")).toBeInTheDocument();
    expect(screen.getByText("Contenido B")).toBeInTheDocument();
  });

  // «Abrir todo»: React no pinta entre un clic y otro, y cada uno cuenta con los de antes.
  it("si tu código pulsa varias de una vez, en multiple se abren todas y en single queda la última", () => {
    const onValueChange = vi.fn();
    const items = ["a", "b", "c"].map((value) => (
      <AccordionItem key={value} value={value}>
        <AccordionTrigger>{value}</AccordionTrigger>
        <AccordionContent>Contenido</AccordionContent>
      </AccordionItem>
    ));
    const pressAll = () => {
      act(() => {
        for (const button of screen.getAllByRole("button")) button.click();
      });
    };
    const { unmount } = render(
      <Accordion type="multiple" onValueChange={onValueChange}>
        {items}
      </Accordion>,
    );
    pressAll();
    expect(screen.getAllByRole("button", { expanded: true })).toHaveLength(3);
    expect(onValueChange.mock.calls).toEqual([[["a"]], [["a", "b"]], [["a", "b", "c"]]]);
    pressAll();
    expect(screen.getAllByRole("button", { expanded: false })).toHaveLength(3);
    unmount();

    render(<Accordion>{items}</Accordion>);
    pressAll();
    expect(screen.getByRole("button", { expanded: true })).toHaveAccessibleName("c");
  });

  it("single: abrir y cerrar la misma de una vez la deja cerrada", () => {
    render(basicAccordion());
    act(() => {
      screen.getByRole("button", { name: "Alpha" }).click();
      screen.getByRole("button", { name: "Alpha" }).click();
    });
    expect(screen.queryByRole("button", { expanded: true })).not.toBeInTheDocument();
  });

  it("modo controlado dispara onValueChange (single)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Wrapper() {
      const [v, setV] = useState<"a" | "b" | null>("a");
      return (
        <Accordion
          value={v}
          onValueChange={(next) => {
            onChange(next);
            setV(next);
          }}
        >
          <AccordionItem value="a">
            <AccordionTrigger>A</AccordionTrigger>
            <AccordionContent>PA</AccordionContent>
          </AccordionItem>
          <AccordionItem value="b">
            <AccordionTrigger>B</AccordionTrigger>
            <AccordionContent>PB</AccordionContent>
          </AccordionItem>
        </Accordion>
      );
    }
    render(<Wrapper />);
    await user.click(screen.getByRole("button", { name: "B" }));
    expect(onChange).toHaveBeenCalledWith("b");
    expect(screen.getByText("PB")).toBeInTheDocument();
  });

  it("onValueChange recibe el tipo de value; con defaultValue, un string: no dice cuáles son los demás", () => {
    const abiertas: ("a" | "b")[] = [];
    render(
      <>
        <Accordion
          type="multiple"
          value={abiertas}
          onValueChange={(value) => {
            expectTypeOf(value).toEqualTypeOf(abiertas);
          }}
        />
        <Accordion
          defaultValue="a"
          onValueChange={(value) => {
            expectTypeOf(value).toEqualTypeOf<string | null>();
          }}
        />
      </>,
    );
  });

  it("no admite las props que pone siempre el componente", () => {
    expectTypeOf<Extract<keyof AccordionTriggerProps, "id" | "type">>().toBeNever();
    expectTypeOf<Extract<keyof AccordionContentProps, "id">>().toBeNever();
  });

  it("flecha abajo mueve el foco al siguiente botón", async () => {
    const user = userEvent.setup();
    render(basicAccordion({ defaultValue: "a" }));
    const alpha = screen.getByRole("button", { name: "Alpha" });
    alpha.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "Beta" })).toHaveFocus();
  });

  it("flecha arriba cicla al último", async () => {
    const user = userEvent.setup();
    render(basicAccordion({ defaultValue: "a" }));
    screen.getByRole("button", { name: "Alpha" }).focus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("button", { name: "Gamma" })).toHaveFocus();
  });

  it("Home/End saltan al primero y al último", async () => {
    const user = userEvent.setup();
    render(basicAccordion({ defaultValue: "a" }));
    screen.getByRole("button", { name: "Beta" }).focus();
    await user.keyboard("{End}");
    expect(screen.getByRole("button", { name: "Gamma" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("button", { name: "Alpha" })).toHaveFocus();
  });

  it("con disabled, en el item o en su botón, no se abre y se salta con las flechas", async () => {
    const user = userEvent.setup();
    render(
      <Accordion defaultValue="a">
        <AccordionItem value="a">
          <AccordionTrigger>A</AccordionTrigger>
          <AccordionContent>PA</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b" disabled>
          <AccordionTrigger>B</AccordionTrigger>
          <AccordionContent>PB</AccordionContent>
        </AccordionItem>
        <AccordionItem value="c">
          <AccordionTrigger disabled>C</AccordionTrigger>
          <AccordionContent>PC</AccordionContent>
        </AccordionItem>
        <AccordionItem value="d">
          <AccordionTrigger>D</AccordionTrigger>
          <AccordionContent>PD</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const boton = (name: string) => screen.getByRole("button", { name });
    for (const name of ["B", "C"]) {
      expect(boton(name)).toBeDisabled();
      await user.click(boton(name));
      expect(boton(name)).toHaveAttribute("aria-expanded", "false");
    }
    boton("A").focus();
    await user.keyboard("{ArrowDown}");
    expect(boton("D")).toHaveFocus();
  });

  it("keepMounted deja el panel en el DOM cuando está cerrado", () => {
    render(
      <Accordion defaultValue="a">
        <AccordionItem value="a">
          <AccordionTrigger>A</AccordionTrigger>
          <AccordionContent>PA</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>B</AccordionTrigger>
          <AccordionContent keepMounted>PB</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const pb = screen.getByText("PB");
    expect(pb).toBeInTheDocument();
    expect(pb).not.toBeVisible();
  });

  it("el rol del panel es region, salvo que pases otro, y su nombre no cambia", () => {
    render(
      <Accordion type="multiple" defaultValue={["a", "b"]}>
        <AccordionItem value="a">
          <AccordionTrigger>Alpha</AccordionTrigger>
          <AccordionContent>Contenido A</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Beta</AccordionTrigger>
          <AccordionContent role="group">Contenido B</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(screen.getByRole("region", { name: "Alpha" })).toHaveTextContent("Contenido A");
    expect(screen.getByRole("group", { name: "Beta" })).toHaveTextContent("Contenido B");
  });

  it("icon: la flecha, otro nodo o, con false, ninguno; nunca entra en el nombre", () => {
    render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger>Alpha</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger icon="+">Beta</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value="c">
          <AccordionTrigger icon={false}>Gamma</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    const icono = (name: string) =>
      screen.getByRole("button", { name }).querySelector(".ig-accordion-icon");
    expect(icono("Alpha")).toHaveTextContent("▼");
    expect(icono("Beta")).toHaveTextContent("+");
    expect(icono("Gamma")).toBeNull();
  });

  it("AccordionItem-open class se aplica al item abierto", () => {
    render(basicAccordion({ defaultValue: "b", testId: "acc" }));
    const items = screen
      .getByTestId("acc")
      .querySelectorAll(".ig-accordion-item");
    expect(items[0]).not.toHaveClass("ig-accordion-item-open");
    expect(items[1]).toHaveClass("ig-accordion-item-open");
  });
});

describe("AccordionTrigger: onClick", () => {
  const boton = (name: string) => screen.getByRole("button", { name });

  it("se llama antes de abrir, y con preventDefault() no abre", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onClick = vi.fn((e: MouseEvent) => {
      if (e.shiftKey) e.preventDefault();
    });
    render(
      <Accordion onValueChange={onValueChange}>
        <AccordionItem value="a">
          <AccordionTrigger onClick={onClick}>A</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    await user.keyboard("{Shift>}");
    await user.click(boton("A"));
    await user.keyboard("{/Shift}");
    expect(onClick).toHaveBeenCalledOnce();
    expect(boton("A")).toHaveAttribute("aria-expanded", "false");
    expect(onValueChange).not.toHaveBeenCalled();

    await user.click(boton("A"));
    expect(boton("A")).toHaveAttribute("aria-expanded", "true");
    expect(onValueChange.mock.calls).toEqual([["a"]]);
  });

  it("onValueChange cuenta lo que se pide, aunque el padre lo rechace", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(basicAccordion({ value: "a", onValueChange }));
    await user.click(boton("Beta"));
    await user.click(boton("Alpha"));
    expect(onValueChange.mock.calls).toEqual([["b"], [null]]);
    expect(boton("Alpha")).toHaveAttribute("aria-expanded", "true");
    expect(boton("Beta")).toHaveAttribute("aria-expanded", "false");
  });
});

describe("AccordionTrigger: aria-disabled", () => {
  const boton = (name: string) => screen.getByRole("button", { name });
  const conAriaDisabled = () =>
    screen
      .getAllByRole("button")
      .filter((b) => b.getAttribute("aria-disabled") === "true")
      .map((b) => b.textContent);

  it("collapsible={false}: solo en la cabecera abierta, y pasa a la que se abre", async () => {
    const user = userEvent.setup();
    render(basicAccordion({ defaultValue: "a", collapsible: false }));
    expect(conAriaDisabled()).toEqual(["Alpha▼"]);
    // No es `disabled`: sigue recibiendo el foco.
    expect(boton("Alpha")).toBeEnabled();
    await user.click(boton("Beta"));
    expect(conAriaDisabled()).toEqual(["Beta▼"]);
  });

  it.each<[string, AccordionProps]>([
    ["single", { defaultValue: "A" }],
    ["multiple", { type: "multiple", defaultValue: ["A"] }],
    ["single sin ninguno abierto", {}],
  ])("%s: en ninguna", (_, props) => {
    render(
      <Accordion {...props}>
        <AccordionItem value="A">
          <AccordionTrigger>A</AccordionTrigger>
          <AccordionContent>Contenido A</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(boton("A")).not.toHaveAttribute("aria-disabled");
  });

  it("el del consumer se conserva, salvo en la que no se puede cerrar", () => {
    render(
      <Accordion defaultValue="A" collapsible={false}>
        <AccordionItem value="A">
          <AccordionTrigger aria-disabled={false}>A</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value="B">
          <AccordionTrigger aria-disabled>B</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    expect(boton("A")).toHaveAttribute("aria-disabled", "true");
    expect(boton("B")).toHaveAttribute("aria-disabled", "true");
  });

  it.each([true, "true"] as const)("con aria-disabled=%s no se abre ni llama a onClick", async (ariaDisabled) => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Accordion>
        <AccordionItem value="A">
          <AccordionTrigger aria-disabled={ariaDisabled} onClickCapture={onClick} onClick={onClick}>
            A
          </AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    await user.click(boton("A"));
    await user.keyboard("{Enter} ");
    expect(boton("A")).toHaveFocus();
    expect(boton("A")).toHaveAttribute("aria-expanded", "false");
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Accordion: headingLevel", () => {
  const encabezados = () => screen.queryAllByRole("heading").map((h) => h.tagName);

  it("por defecto, cada cabecera es un <h3> con el botón como único contenido", () => {
    render(basicAccordion({ testId: "acc" }));
    expect(encabezados()).toEqual(["H3", "H3", "H3"]);
    for (const h of screen.getAllByRole("heading")) {
      expect(h).toHaveClass("ig-accordion-heading", { exact: true });
      expect(h.childNodes).toHaveLength(1);
      expect(h.firstChild).toBe(within(h).getByRole("button"));
    }
  });

  it("vale para todo el acordeón, y null deja el botón suelto", () => {
    const acordeon = (props: AccordionProps) => (
      <Accordion {...props}>
        <AccordionItem value="a">
          <AccordionTrigger>A</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>B</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    );
    const { rerender } = render(acordeon({ headingLevel: 2 }));
    expect(encabezados()).toEqual(["H2", "H2"]);
    rerender(acordeon({ headingLevel: 6, type: "multiple" }));
    expect(encabezados()).toEqual(["H6", "H6"]);
    rerender(acordeon({ headingLevel: null }));
    expect(encabezados()).toEqual([]);
    expect(screen.getByRole("button", { name: "A" }).parentElement).toHaveClass(
      "ig-accordion-item",
    );
  });

  it.each([3, null] as const)(
    "con headingLevel=%s, ref, className y el resto de props van al botón",
    (headingLevel) => {
      const ref = createRef<HTMLButtonElement>();
      render(
        <Accordion headingLevel={headingLevel}>
          <AccordionItem value="a">
            <AccordionTrigger ref={ref} className="mia" data-testid="cabecera">
              A
            </AccordionTrigger>
          </AccordionItem>
        </Accordion>,
      );
      const boton = screen.getByRole("button", { name: "A" });
      expect(ref.current).toBe(boton);
      expect(boton).toHaveClass("ig-accordion-trigger", "mia");
      expect(screen.getByTestId("cabecera")).toBe(boton);
    },
  );
});

describe("useAccordion fuera de provider", () => {
  it("useAccordion lanza error útil", () => {
    function Boom() {
      useAccordion();
      return null;
    }
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Boom />)).toThrow(/Accordion/);
    spy.mockRestore();
  });

  it("useAccordionItem lanza error útil", () => {
    function Boom() {
      useAccordionItem();
      return null;
    }
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Boom />)).toThrow(/AccordionItem/);
    spy.mockRestore();
  });
});
