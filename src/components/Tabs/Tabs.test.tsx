import {
  afterEach,
  beforeEach,
  describe,
  it,
  expect,
  expectTypeOf,
  vi,
  type MockInstance,
} from "vitest";
import { Activity, createRef, Fragment, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  type TabsContentProps,
  type TabsListProps,
  type TabsProps,
  type TabsTriggerProps,
} from "./index";
import { useTabs } from "./TabsContext";

function basicTabs(props?: Partial<React.ComponentProps<typeof Tabs>>) {
  return (
    <Tabs {...props}>
      <TabsList aria-label="Demo">
        <TabsTrigger value="a">Alpha</TabsTrigger>
        <TabsTrigger value="b">Beta</TabsTrigger>
        <TabsTrigger value="c">Gamma</TabsTrigger>
      </TabsList>
      <TabsContent value="a">Contenido A</TabsContent>
      <TabsContent value="b">Contenido B</TabsContent>
      <TabsContent value="c">Contenido C</TabsContent>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("renderiza tablist con role correcto y orientación", () => {
    render(basicTabs({ defaultValue: "a" }));
    const list = screen.getByRole("tablist", { name: "Demo" });
    expect(list).toHaveAttribute("aria-orientation", "horizontal");
  });

  it("TabsTrigger activo lleva aria-selected=true y tabindex=0; los demás false/-1", () => {
    render(basicTabs({ defaultValue: "b" }));
    const a = screen.getByRole("tab", { name: "Alpha" });
    const b = screen.getByRole("tab", { name: "Beta" });
    expect(b).toHaveAttribute("aria-selected", "true");
    expect(b).toHaveAttribute("tabindex", "0");
    expect(a).toHaveAttribute("aria-selected", "false");
    expect(a).toHaveAttribute("tabindex", "-1");
  });

  it("aria-controls y aria-labelledby cruzan tab/panel", () => {
    render(basicTabs({ defaultValue: "a" }));
    const tab = screen.getByRole("tab", { name: "Alpha" });
    const panel = screen.getByRole("tabpanel");
    expect(tab).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAttribute("aria-labelledby", tab.id);
  });

  it("con espacios en el value, la pestaña y su panel se siguen encontrando", () => {
    render(
      <Tabs defaultValue="datos personales">
        <TabsList>
          <TabsTrigger value="datos personales">Tus datos</TabsTrigger>
        </TabsList>
        <TabsContent value="datos personales">Nombre y apellidos</TabsContent>
      </Tabs>,
    );
    const panel = screen.getByRole("tabpanel", { name: "Tus datos" });
    expect(panel.id).not.toMatch(/\s/);
    expect(screen.getByRole("tab")).toHaveAttribute("aria-controls", panel.id);
  });

  it("aria-controls solo en la seleccionada: las demás apuntaban a un panel que no existe", async () => {
    const user = userEvent.setup();
    render(basicTabs({ defaultValue: "a" }));
    const tabs = screen.getAllByRole("tab");
    const controlan = () => tabs.map((t) => t.getAttribute("aria-controls"));
    expect(controlan()).toEqual([screen.getByRole("tabpanel").id, null, null]);
    await user.click(screen.getByRole("tab", { name: "Gamma" }));
    expect(controlan()).toEqual([null, null, screen.getByRole("tabpanel").id]);
  });

  it("muestra solo el panel del tab activo", () => {
    render(basicTabs({ defaultValue: "b" }));
    expect(screen.getByText("Contenido B")).toBeInTheDocument();
    expect(screen.queryByText("Contenido A")).not.toBeInTheDocument();
    expect(screen.queryByText("Contenido C")).not.toBeInTheDocument();
  });

  it("sin value ni defaultValue se elige la primera", () => {
    render(basicTabs());
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByRole("tab", { name: "Gamma" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByText("Contenido A")).toBeInTheDocument();
  });

  it("elegir la primera al montar no llama a onValueChange: no lo ha hecho nadie", () => {
    const onValueChange = vi.fn();
    render(
      <Tabs onValueChange={onValueChange}>
        <TabsList aria-label="silent">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">PA</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole("tab", { name: "A" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("pulsar una pestaña llama a onValueChange", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Tabs defaultValue="a" onValueChange={onValueChange}>
        <TabsList aria-label="user-action">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">PA</TabsContent>
        <TabsContent value="b">PB</TabsContent>
      </Tabs>,
    );
    await user.click(screen.getByRole("tab", { name: "B" }));
    expect(onValueChange).toHaveBeenCalledWith("b");
  });

  it("con value='' no se elige ninguna: lo ha dicho el padre", () => {
    render(
      <Tabs value="">
        <TabsList aria-label="Demo">
          <TabsTrigger value="a">Alpha</TabsTrigger>
          <TabsTrigger value="b">Beta</TabsTrigger>
        </TabsList>
        <TabsContent value="a">PA</TabsContent>
        <TabsContent value="b">PB</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("click cambia tab (uncontrolled)", async () => {
    const user = userEvent.setup();
    render(basicTabs({ defaultValue: "a" }));
    await user.click(screen.getByRole("tab", { name: "Beta" }));
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Contenido B")).toBeInTheDocument();
  });

  it("modo controlado: dispara onValueChange y respeta value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Wrapper() {
      const [v, setV] = useState<"a" | "b">("a");
      return (
        <Tabs
          value={v}
          onValueChange={(next) => {
            onChange(next);
            setV(next);
          }}
        >
          <TabsList>
            <TabsTrigger value="a">A</TabsTrigger>
            <TabsTrigger value="b">B</TabsTrigger>
          </TabsList>
          <TabsContent value="a">PA</TabsContent>
          <TabsContent value="b">PB</TabsContent>
        </Tabs>
      );
    }
    render(<Wrapper />);
    await user.click(screen.getByRole("tab", { name: "B" }));
    expect(onChange).toHaveBeenCalledWith("b");
    expect(screen.getByText("PB")).toBeInTheDocument();
  });

  it("con defaultValue, onValueChange recibe un string: ese valor no dice cuáles son los demás", () => {
    render(
      <Tabs
        defaultValue="a"
        onValueChange={(value) => {
          expectTypeOf(value).toEqualTypeOf<string>();
        }}
      />,
    );
  });

  it("no admite las props que pone siempre el componente", () => {
    expectTypeOf<Extract<keyof TabsProps, "onChange">>().toBeNever();
    expectTypeOf<Extract<keyof TabsListProps, "role">>().toBeNever();
    expectTypeOf<Extract<keyof TabsTriggerProps, "id" | "role" | "type" | "tabIndex">>().toBeNever();
    expectTypeOf<Extract<keyof TabsContentProps, "id" | "role" | "hidden">>().toBeNever();
  });

  it("flecha derecha mueve foco al siguiente tab y lo activa", async () => {
    const user = userEvent.setup();
    render(basicTabs({ defaultValue: "a" }));
    const a = screen.getByRole("tab", { name: "Alpha" });
    a.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("Home/End saltan al primero/último", async () => {
    const user = userEvent.setup();
    render(basicTabs({ defaultValue: "b" }));
    screen.getByRole("tab", { name: "Beta" }).focus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Gamma" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("keepMounted mantiene el panel oculto en el DOM", () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">PA</TabsContent>
        <TabsContent value="b" keepMounted>
          PB
        </TabsContent>
      </Tabs>,
    );
    const pb = screen.getByText("PB");
    expect(pb).toBeInTheDocument();
    expect(pb).not.toBeVisible();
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
      render(
        <Tabs defaultValue="a" variant={v} data-testid="t">
          <TabsList>
            <TabsTrigger value="a">A</TabsTrigger>
          </TabsList>
          <TabsContent value="a">PA</TabsContent>
        </Tabs>,
      );
      expect(screen.getByTestId("t")).toHaveClass(`ig-tone-${v}`);
    });
  });

  it("appearance='pills' añade ig-tabs-pills", () => {
    render(
      <Tabs defaultValue="a" appearance="pills" data-testid="t">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">PA</TabsContent>
      </Tabs>,
    );
    expect(screen.getByTestId("t")).toHaveClass("ig-tabs-pills");
  });

  it("orientation=vertical añade clase y aria-orientation", () => {
    render(
      <Tabs defaultValue="a" orientation="vertical" data-testid="t">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">PA</TabsContent>
      </Tabs>,
    );
    expect(screen.getByTestId("t")).toHaveClass("ig-tabs-vertical");
    expect(screen.getByRole("tablist")).toHaveAttribute(
      "aria-orientation",
      "vertical",
    );
  });
});

describe("Tabs: con un value que no existe", () => {
  it("no se elige ninguna, y a la lista se entra por la primera", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Tabs value="missing">
        <TabsList aria-label="Demo">
          <TabsTrigger value="a">Alpha</TabsTrigger>
          <TabsTrigger value="b">Beta</TabsTrigger>
        </TabsList>
        <TabsContent value="a">A</TabsContent>
        <TabsContent value="b">B</TabsContent>
      </Tabs>,
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs[0]).toHaveAttribute("tabIndex", "0");
    expect(tabs[1]).toHaveAttribute("tabIndex", "-1");
    expect(tabs[0]).toHaveAttribute("aria-selected", "false");
    expect(tabs[1]).toHaveAttribute("aria-selected", "false");
    expect(warn.mock.calls).toEqual([[expect.stringContaining('<Tabs value="missing">')]]);
    warn.mockRestore();
  });

  it("si existe, se entra por ella", () => {
    render(
      <Tabs value="b">
        <TabsList aria-label="Demo">
          <TabsTrigger value="a">Alpha</TabsTrigger>
          <TabsTrigger value="b">Beta</TabsTrigger>
        </TabsList>
        <TabsContent value="a">A</TabsContent>
        <TabsContent value="b">B</TabsContent>
      </Tabs>,
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs[0]).toHaveAttribute("tabIndex", "-1");
    expect(tabs[1]).toHaveAttribute("tabIndex", "0");
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
  });
});

describe("Tabs — sin selección válida, la primera que no esté deshabilitada", () => {
  type Pestana = [value: string, props?: { disabled?: boolean; "aria-disabled"?: boolean }];
  const conPestanas = (
    pestanas: Pestana[],
    props?: Partial<React.ComponentProps<typeof Tabs>>,
    keyDe: (value: string, i: number) => string | number = (value) => value,
  ) => (
    <Tabs {...props}>
      <TabsList>
        {pestanas.map(([value, estado], i) => (
          <TabsTrigger key={keyDe(value, i)} value={value} {...estado}>
            {value}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
  const elegida = () => screen.getByRole("tab", { selected: true }).textContent;
  let warn: MockInstance<typeof console.warn>;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    warn.mockRestore();
  });

  it("sin value ni defaultValue", () => {
    render(conPestanas([["a", { disabled: true }], ["b", { "aria-disabled": true }], ["c"], ["d"]]));
    expect(elegida()).toBe("c");
  });

  it("si lo están todas, la primera", () => {
    render(conPestanas([["a", { disabled: true }], ["b", { disabled: true }]]));
    expect(elegida()).toBe("a");
  });

  it("con un defaultValue que no existe", () => {
    render(conPestanas([["a", { disabled: true }], ["b"]], { defaultValue: "x" }));
    expect(elegida()).toBe("b");
    expect(warn.mock.calls).toEqual([[expect.stringMatching(/<Tabs defaultValue="x">.*se elige "b"/)]]);
  });

  it("con un value que no existe, es la parada de Tab", () => {
    render(conPestanas([["a", { disabled: true }], ["b"]], { value: "x", onValueChange: () => {} }));
    expect(screen.getAllByRole("tab").map((tab) => tab.tabIndex)).toEqual([-1, 0]);
  });

  it.each([
    ["", Fragment, undefined],
    [" (en StrictMode)", StrictMode, undefined],
    [" (con key={i})", Fragment, (_: string, i: number) => i],
  ])("al quitar la elegida, la de detrás o, si no hay, la de delante, y se llama a onValueChange%s", (_, Modo, keyDe) => {
    const onValueChange = vi.fn();
    const props = { defaultValue: "b", onValueChange };
    const app = (pestanas: Pestana[]) => <Modo>{conPestanas(pestanas, props, keyDe)}</Modo>;
    const { rerender } = render(app([["a"], ["b"], ["c"], ["d"], ["e"]]));
    const quedan = (...pestanas: Pestana[]) => {
      rerender(app(pestanas));
    };
    // Con «c» deshabilitada en el mismo cambio.
    quedan(["a"], ["c", { disabled: true }], ["d"], ["e"]);
    expect(elegida()).toBe("d");
    // Se van a la vez la elegida y la de detrás.
    quedan(["a"], ["c", { disabled: true }]);
    expect(elegida()).toBe("a");
    expect(onValueChange.mock.calls).toEqual([["d"], ["a"]]);
    // Se cambian todas.
    quedan(["x", { disabled: true }], ["y"]);
    expect(elegida()).toBe("y");
    expect(onValueChange).toHaveBeenLastCalledWith("y");
    expect(warn).not.toHaveBeenCalled();
  });

  it("si la lista se vacía un momento, la elegida sigue siéndolo al volver", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(conPestanas([["a"], ["b"]], { onValueChange }));
    await userEvent.setup().click(screen.getByRole("tab", { name: "b" }));
    rerender(conPestanas([], { onValueChange }));
    rerender(conPestanas([["a"], ["b"]], { onValueChange }));
    expect(elegida()).toBe("b");
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("si React la esconde un momento (<Activity>, <Suspense>), al volver sigue siendo la elegida", () => {
    const onValueChange = vi.fn();
    const app = (mode: "visible" | "hidden") => (
      <Tabs defaultValue="b" onValueChange={onValueChange}>
        <TabsList>
          <TabsTrigger value="a">a</TabsTrigger>
          <Activity mode={mode}>
            <TabsTrigger value="b">b</TabsTrigger>
          </Activity>
        </TabsList>
      </Tabs>
    );
    const { rerender } = render(app("visible"));
    rerender(app("hidden"));
    expect(elegida()).toBe("a");
    rerender(app("visible"));
    expect(elegida()).toBe("b");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  describe("un defaultValue cuya pestaña llega más tarde", () => {
    const props = { defaultValue: "c", onValueChange: vi.fn() };
    beforeEach(() => {
      props.onValueChange.mockClear();
    });
    const alLlegar = (antes?: () => void) => {
      const { rerender } = render(conPestanas([["cargando"]], props));
      rerender(conPestanas([["a"], ["b"]], props));
      expect(elegida()).toBe("a");
      antes?.();
      rerender(conPestanas([["a"], ["b"], ["c"]], props));
      return elegida();
    };

    it("se elige al llegar, sin llamar a onValueChange", () => {
      expect(alLlegar()).toBe("c");
      expect(props.onValueChange).not.toHaveBeenCalled();
    });

    it("no, si ya se ha elegido otra", () => {
      expect(alLlegar(() => { fireEvent.click(screen.getByRole("tab", { name: "a" })); })).toBe("a");
    });

    it("no, si el foco ha entrado en las que había", () => {
      expect(alLlegar(() => { act(() => { screen.getByRole("tab", { name: "a" }).focus(); }); })).toBe("a");
    });
  });

  it("añadir una y elegirla a la vez no avisa de que no existe", () => {
    const onValueChange = () => {};
    const { rerender } = render(conPestanas([["a"], ["b"]], { value: "a", onValueChange }));
    rerender(conPestanas([["a"], ["b"], ["c"]], { value: "c", onValueChange }));
    expect(elegida()).toBe("c");
    expect(warn).not.toHaveBeenCalled();
  });

  it("dos con el mismo value avisan, una sola vez", () => {
    const pestanas = (n: number) => (
      <Tabs>
        <TabsList>
          {Array.from({ length: n }, (_, i) => (
            <TabsTrigger key={i} value="x">x</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    );
    const { rerender } = render(pestanas(1));
    expect(warn).not.toHaveBeenCalled();
    rerender(pestanas(2));
    rerender(pestanas(3));
    expect(warn.mock.calls).toEqual([[expect.stringContaining('<TabsTrigger value="x">')]]);
  });
});

describe("useTabs fuera de provider", () => {
  it("lanza error útil", () => {
    function Boom() {
      useTabs();
      return null;
    }
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Boom />)).toThrow(/Tabs/);
    spy.mockRestore();
  });
});

// Con Tab de verdad y todos los casos, en `Tabs.trusted.test.tsx`.
describe("TabsContent — parada de Tab", () => {
  const ficha = (
    <StrictMode>
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">Alpha</TabsTrigger>
        </TabsList>
        <TabsContent value="a">
          <button>Guardar</button>
        </TabsContent>
      </Tabs>
    </StrictMode>
  );

  it("en el servidor es parada, y se ajusta al hidratar", () => {
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(ficha);
    expect(screen.getByRole("tabpanel")).toHaveAttribute("tabindex", "0");
    render(ficha, { container, hydrate: true });
    expect(screen.getByRole("tabpanel")).toHaveAttribute("tabindex", "-1");
  });

  it("se ajusta a lo que cambia dentro sin repintar: no pide act()", async () => {
    render(ficha);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("tabindex", "-1");
    panel.prepend("Hola");
    await vi.waitFor(() => {
      expect(panel).toHaveAttribute("tabindex", "0");
    });
  });

  it("el ref del consumer sigue recibiendo el panel, y se respeta su cleanup", () => {
    const limpiar = vi.fn();
    const alMontar = vi.fn(() => limpiar);
    const objeto = createRef<HTMLDivElement>();
    const { rerender, unmount } = render(
      <Tabs value="a" onValueChange={() => {}}>
        <TabsContent value="a" ref={alMontar}>A</TabsContent>
        <TabsContent value="b" ref={objeto} keepMounted>B</TabsContent>
      </Tabs>,
    );
    expect(alMontar.mock.calls).toEqual([[screen.getByText("A")]]);
    expect(objeto.current).toBe(screen.getByText("B"));
    rerender(
      <Tabs value="b" onValueChange={() => {}}>
        <TabsContent value="a" ref={alMontar}>A</TabsContent>
        <TabsContent value="b" ref={objeto} keepMounted>B</TabsContent>
      </Tabs>,
    );
    expect(alMontar).toHaveBeenCalledTimes(1);
    expect(limpiar).toHaveBeenCalledTimes(1);
    unmount();
    expect(objeto.current).toBeNull();
  });
});

describe("Tabs — className merge", () => {
  it("Tabs root, TabsList, TabsTrigger y TabsContent conservan su clase base con className consumer", () => {
    render(
      <Tabs defaultValue="a" variant="brand" className="my-tabs extra" data-testid="root">
        <TabsList className="my-list">
          <TabsTrigger value="a" className="my-tab">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a" className="my-panel">PA</TabsContent>
      </Tabs>,
    );
    const root = screen.getByTestId("root");
    expect(root).toHaveClass("ig-tabs");
    expect(root).toHaveClass("ig-tone-brand");
    expect(root).toHaveClass("my-tabs");
    expect(root).toHaveClass("extra");

    const list = screen.getByRole("tablist");
    expect(list).toHaveClass("ig-tabs-list");
    expect(list).toHaveClass("my-list");

    const tab = screen.getByRole("tab", { name: "A" });
    expect(tab).toHaveClass("ig-tabs-trigger");
    expect(tab).toHaveClass("ig-tabs-trigger-active");
    expect(tab).toHaveClass("my-tab");

    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveClass("ig-tabs-content");
    expect(panel).toHaveClass("ig-tabs-content-active");
    expect(panel).toHaveClass("my-panel");
  });
});

describe("Tabs — AllStates regression", () => {
  it("AllStates renderiza tablists default/pills/vertical", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Tabs.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    const tablists = container.querySelectorAll('[role="tablist"]');
    expect(tablists.length).toBe(3);
    expect(container.querySelector(".ig-tabs-pills")).not.toBeNull();
    expect(container.querySelector(".ig-tabs-vertical")).not.toBeNull();
  });
});
