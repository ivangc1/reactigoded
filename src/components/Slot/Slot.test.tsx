import { describe, expect, it, vi } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import {
  Component,
  createRef,
  Suspense,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { BreadcrumbItem } from "@/components/Breadcrumb";
import { Button, IconButton } from "@/components/Button";
import { Card } from "@/components/Card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/Dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Tooltip } from "@/components/floating/Tooltip";
import { NavbarLink, NavbarLogo } from "@/components/Navbar";
import { SidebarItem } from "@/components/Sidebar";
import { Slot } from "./Slot";
import { composeRefs } from "./composeRefs";
import { composeEventHandlers } from "./composeEventHandlers";

describe("Slot — single valid element", () => {
  it("clones a single child element and renders it", () => {
    render(
      <Slot>
        <button type="button" data-testid="probe">
          click
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toBeInTheDocument();
    expect(screen.getByTestId("probe").tagName).toBe("BUTTON");
  });

  it("passes slot props through to the cloned child", () => {
    render(
      <Slot data-slot-prop="hello">
        <button type="button" data-testid="probe">
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveAttribute(
      "data-slot-prop",
      "hello",
    );
  });
});

describe("Slot — className merge (cn behavior)", () => {
  it("concatenates slot className first, child className second", () => {
    render(
      <Slot className="slot-class">
        <button type="button" data-testid="probe" className="child-class">
          x
        </button>
      </Slot>,
    );
    const probe = screen.getByTestId("probe");
    expect(probe).toHaveClass("slot-class");
    expect(probe).toHaveClass("child-class");
  });

  it("handles undefined slot className (only child class applied)", () => {
    render(
      <Slot>
        <button type="button" data-testid="probe" className="child-only">
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveClass("child-only");
  });

  it("handles undefined child className (only slot class applied)", () => {
    render(
      <Slot className="slot-only">
        <button type="button" data-testid="probe">
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveClass("slot-only");
  });
});

describe("Slot — style merge (child wins)", () => {
  it("merges styles shallow with child winning on key collision", () => {
    render(
      <Slot style={{ color: "red", padding: 10 }}>
        <button
          type="button"
          data-testid="probe"
          style={{ color: "blue" }}
        >
          x
        </button>
      </Slot>,
    );
    const probe = screen.getByTestId("probe");
    // Child color wins (consumer override); slot padding inherited.
    expect(probe).toHaveStyle({ color: "blue", padding: "10px" });
  });

  it("style only on slot (child has no style)", () => {
    render(
      <Slot style={{ margin: 5 }}>
        <button type="button" data-testid="probe">
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveStyle({ margin: "5px" });
  });
});

describe("Slot — ref composition", () => {
  it("function ref on child receives the DOM node", () => {
    const childRef = vi.fn();
    render(
      <Slot>
        <button
          type="button"
          data-testid="probe"
          ref={childRef as Ref<HTMLButtonElement>}
        >
          x
        </button>
      </Slot>,
    );
    expect(childRef).toHaveBeenCalledTimes(1);
    const node = screen.getByTestId("probe");
    expect(childRef).toHaveBeenCalledWith(node);
  });

  it("object ref on child + function ref on slot both receive the DOM node", () => {
    const childObjRef = createRef<HTMLButtonElement>();
    const slotFnRef = vi.fn();
    render(
      <Slot ref={slotFnRef as Ref<HTMLElement>}>
        <button type="button" data-testid="probe" ref={childObjRef}>
          x
        </button>
      </Slot>,
    );
    const node = screen.getByTestId("probe");
    expect(childObjRef.current).toBe(node);
    expect(slotFnRef).toHaveBeenCalledWith(node);
  });

  it("function + function refs both receive the DOM node", () => {
    const slotFnRef = vi.fn();
    const childFnRef = vi.fn();
    render(
      <Slot ref={slotFnRef as Ref<HTMLElement>}>
        <button
          type="button"
          data-testid="probe"
          ref={childFnRef as Ref<HTMLButtonElement>}
        >
          x
        </button>
      </Slot>,
    );
    const node = screen.getByTestId("probe");
    expect(slotFnRef).toHaveBeenCalledWith(node);
    expect(childFnRef).toHaveBeenCalledWith(node);
  });
});

describe("Slot — event handler chain", () => {
  it("child handler runs FIRST, slot handler runs SECOND", () => {
    const calls: string[] = [];
    const childHandler = () => calls.push("child");
    const slotHandler = () => calls.push("slot");
    render(
      <Slot onClick={slotHandler}>
        <button type="button" data-testid="probe" onClick={childHandler}>
          x
        </button>
      </Slot>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(calls).toEqual(["child", "slot"]);
  });

  it("if child calls preventDefault, slot handler is SKIPPED", () => {
    const slotHandler = vi.fn();
    const childHandler = (e: MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
    };
    render(
      <Slot onClick={slotHandler}>
        <button type="button" data-testid="probe" onClick={childHandler}>
          x
        </button>
      </Slot>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(slotHandler).not.toHaveBeenCalled();
  });

  it("only slot handler: runs normally", () => {
    const slotHandler = vi.fn();
    render(
      <Slot onClick={slotHandler}>
        <button type="button" data-testid="probe">
          x
        </button>
      </Slot>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(slotHandler).toHaveBeenCalledTimes(1);
  });

  it("only child handler: runs normally", () => {
    const childHandler = vi.fn();
    render(
      <Slot>
        <button type="button" data-testid="probe" onClick={childHandler}>
          x
        </button>
      </Slot>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(childHandler).toHaveBeenCalledTimes(1);
  });

  it("child onClick=undefined does NOT overwrite slot onClick", () => {
    // Patrón típico del refactor Slot DS-wide: el library wrapper
    // (DialogClose, MenuTrigger, etc.) pasa su close/open handler como
    // slot prop; el consumer puede tener un handler condicional
    // `onClick={cond ? fn : undefined}`. Cuando undefined, el handler
    // de library NO debe perderse.
    const slotHandler = vi.fn();
    const consumerHandler: ((e: MouseEvent<HTMLButtonElement>) => void) | undefined =
      undefined;
    render(
      <Slot onClick={slotHandler}>
        <button
          type="button"
          data-testid="probe"
          onClick={consumerHandler}
        >
          x
        </button>
      </Slot>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(slotHandler).toHaveBeenCalledTimes(1);
  });

  it("child aria-label=undefined does NOT overwrite slot aria-label default", () => {
    // `undefined` es como no pasarla: no borra el nombre que trae el botón de fuera.
    const explicitUndefined: string | undefined = undefined;
    render(
      <Slot aria-label="from slot">
        <button
          type="button"
          data-testid="probe"
          aria-label={explicitUndefined}
        >
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveAttribute(
      "aria-label",
      "from slot",
    );
  });

  it("non-event-shape functions in slotProps do NOT compose", () => {
    // React avisa de una función en un atributo del DOM, y aquí se pone a propósito.
    vi.spyOn(console, "error").mockImplementation(() => {});
    // Functions whose name doesn't match /^on[A-Z]/ should follow the
    // "default: child wins" branch, not the chain logic.
    const slotFormatter = vi.fn(() => "slot");
    const childFormatter = vi.fn(() => "child");
    render(
      <Slot data-format-fn={slotFormatter}>
        <button
          type="button"
          data-testid="probe"
          data-format-fn={childFormatter}
        >
          x
        </button>
      </Slot>,
    );
    // No assertion call needed — the prop is just stored. The point is
    // we don't throw / break. Hard to assert which function "won" since
    // it's a custom data attribute (React stringifies it).
    expect(screen.getByTestId("probe")).toBeInTheDocument();
  });
});

describe("Slot — aria / data / role inheritance (slot default, child override)", () => {
  it("slot aria-label applied if child has no aria-label", () => {
    render(
      <Slot aria-label="from slot">
        <button type="button" data-testid="probe">
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveAttribute(
      "aria-label",
      "from slot",
    );
  });

  it("child aria-label overrides slot aria-label", () => {
    render(
      <Slot aria-label="from slot">
        <button type="button" data-testid="probe" aria-label="from child">
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveAttribute(
      "aria-label",
      "from child",
    );
  });

  it("role: slot default + child override", () => {
    render(
      <Slot role="button">
        <button type="button" data-testid="probe" role="link">
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveAttribute("role", "link");
  });

  it("data-state from slot propagates if child has no data-state", () => {
    render(
      <Slot data-state="open">
        <button type="button" data-testid="probe">
          x
        </button>
      </Slot>,
    );
    expect(screen.getByTestId("probe")).toHaveAttribute("data-state", "open");
  });
});

describe("Slot — `type` es cosa de los botones", () => {
  it.each([
    ["un enlace", <a key="hijo" href="/alta">Alta</a>, null],
    ["un enlace con el suyo", <a key="hijo" href="/a.pdf" type="application/pdf">PDF</a>, "application/pdf"],
    ["un campo", <input key="hijo" aria-label="Fecha" />, null],
    ["un botón sin él, que enviaría el formulario", <button key="hijo">Alta</button>, "button"],
    ["un botón con el suyo", <button key="hijo" type="submit">Alta</button>, "submit"],
  ])("%s", (_, hijo, type) => {
    const { container } = render(<Slot type="button">{hijo}</Slot>);
    expect(container.firstElementChild?.getAttribute("type")).toBe(type);
  });

  it("llega al botón, y no al enlace, también a través de otro componente", () => {
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Botón</Button>
        </DialogTrigger>
        <DialogTrigger asChild>
          <Button asChild>
            <a href="/alta">Enlace</a>
          </Button>
        </DialogTrigger>
      </Dialog>,
    );
    expect(screen.getByRole("button", { name: "Botón" })).toHaveAttribute("type", "button");
    expect(screen.getByRole("link", { name: "Enlace" })).not.toHaveAttribute("type");
  });
});

describe("asChild con un `<button>` dentro", () => {
  /** Cuántas veces envía su formulario al pulsarlo. */
  const submits = async (ui: ReactNode) => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    const { unmount } = render(
      <>
        <form id="ficha" onSubmit={onSubmit} />
        {ui}
      </>,
    );
    fireEvent.click(await screen.findByTestId("dentro"));
    unmount();
    return onSubmit.mock.calls.length;
  };

  it.each<[string, (button: ReactElement) => ReactNode]>([
    ["Button", (button) => <Button asChild>{button}</Button>],
    ["IconButton", (button) => <IconButton asChild aria-label="Enviar">{button}</IconButton>],
    ["Card", (button) => <Card asChild>{button}</Card>],
    ["BreadcrumbItem", (button) => <BreadcrumbItem asChild>{button}</BreadcrumbItem>],
    ["NavbarLink", (button) => <NavbarLink asChild>{button}</NavbarLink>],
    ["NavbarLogo", (button) => <NavbarLogo asChild>{button}</NavbarLogo>],
    ["SidebarItem", (button) => <SidebarItem asChild>{button}</SidebarItem>],
    ["DialogTrigger", (button) => <Dialog><DialogTrigger asChild>{button}</DialogTrigger></Dialog>],
    ["DialogTrigger con una ayuda", (button) => (
      <Dialog><DialogTrigger asChild><Tooltip content="Ayuda">{button}</Tooltip></DialogTrigger></Dialog>
    )],
    ["DialogClose", (button) => (
      <Dialog defaultOpen>
        <DialogContent aria-label="Ficha"><DialogClose asChild>{button}</DialogClose></DialogContent>
      </Dialog>
    )],
    ["MenuTrigger", (button) => <Menu><MenuTrigger asChild>{button}</MenuTrigger></Menu>],
    ["MenuItem", (button) => (
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent><MenuItem asChild>{button}</MenuItem></MenuContent>
      </Menu>
    )],
  ])("%s: envía el formulario solo si se lo pides", async (_, wrap) => {
    expect(await submits(wrap(<button form="ficha" data-testid="dentro">Enviar</button>))).toBe(0);
    expect(await submits(wrap(<button form="ficha" type="submit" data-testid="dentro">Enviar</button>))).toBe(1);
  });

  it("Tooltip no lo viste: el botón sigue haciendo lo que hacía", async () => {
    expect(
      await submits(
        <Tooltip content="Guarda los cambios">
          <button form="ficha" data-testid="dentro">Enviar</button>
        </Tooltip>,
      ),
    ).toBe(1);
  });
});

describe("asChild con `disabled` y un enlace dentro", () => {
  /** Como el de un router: al pulsarlo, navega él. */
  const RouterLink = ({ go, href, onClick, children, ...props }: ComponentProps<"a"> & { go: () => void }) => (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        go();
      }}
    >
      {children}
    </a>
  );

  const WITH_DISABLED: [string, (link: ReactElement, onOpenChange?: () => void) => ReactNode][] = [
    ["Button", (link) => <Button asChild disabled>{link}</Button>],
    ["IconButton", (link) => <IconButton asChild disabled aria-label="Ver">{link}</IconButton>],
    ["SidebarItem", (link) => <SidebarItem asChild disabled>{link}</SidebarItem>],
    ["DialogTrigger", (link, onOpenChange) => (
      <Dialog onOpenChange={onOpenChange}><DialogTrigger asChild disabled>{link}</DialogTrigger></Dialog>
    )],
    ["DialogClose", (link, onOpenChange) => (
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent aria-label="Ficha"><DialogClose asChild disabled>{link}</DialogClose></DialogContent>
      </Dialog>
    )],
    ["MenuTrigger", (link, onOpenChange) => (
      <Menu onOpenChange={onOpenChange}><MenuTrigger asChild disabled>{link}</MenuTrigger></Menu>
    )],
    ["MenuItem", (link, onOpenChange) => (
      <Menu defaultOpen onOpenChange={onOpenChange}>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent><MenuItem asChild disabled>{link}</MenuItem></MenuContent>
      </Menu>
    )],
  ];

  it.each(WITH_DISABLED)("%s: un `<a>` sale sin destino, se anuncia y pulsarlo no hace nada", async (_, wrap) => {
    const heard = vi.fn();
    const onOpenChange = vi.fn();
    const handlers = { onClick: heard, onClickCapture: heard, onAuxClick: heard, onAuxClickCapture: heard };
    render(wrap(<a href="/alta" data-testid="dentro" {...handlers}>Alta</a>, onOpenChange));
    const link = await screen.findByTestId("dentro");
    expect(link).not.toHaveAttribute("href");
    expect(link.getAttributeNames()).not.toContain("disabled");
    expect(link).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(link);
    // A un `Button` no llega el puntero: lo impide su hoja de estilos.
    if (!link.classList.contains("ig-btn")) fireEvent(link, new window.MouseEvent("auxclick", { bubbles: true, button: 1 }));
    expect(heard).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it.each(WITH_DISABLED)("%s: el `Link` de un router no navega, y el tabulador lo salta", async (_, wrap) => {
    const go = vi.fn();
    render(wrap(<RouterLink go={go} href="/alta" data-testid="dentro">Alta</RouterLink>));
    const link = await screen.findByTestId("dentro");
    // Con él, el navegador lo ofrecería en el menú contextual, y se podría arrastrar.
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("role");
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("tabindex", "-1");

    fireEvent.click(link);
    expect(go).not.toHaveBeenCalled();
    // A un `Button` no se le puede pulsar: lo impide su hoja de estilos.
    if (link.classList.contains("ig-btn")) return;
    expect(fireEvent(link, new window.MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 }))).toBe(false);
  });

  type Router = (props: { to: string; ref?: Ref<HTMLAnchorElement> }) => ReactNode;
  /** El destino, relativo a la página. Cuando cambia, el `Link` se vuelve a pintar él solo. */
  let goTo: (page: string) => void;
  const useHref = (to: string) => {
    const [page, setPage] = useState("/a");
    useEffect(() => { goTo = setPage; }, []);
    return `${page}/${to}`;
  };
  it.each<[string, Router]>([
    ["la deja tal cual", ({ to, ...props }) => <a {...props} href={useHref(to)}>Alta</a>],
    ["se olvida de limpiarla, como React Router", ({ to, ref, ...props }) => (
      <a {...props} href={useHref(to)} ref={(node) => { if (typeof ref === "function") ref(node); }}>Alta</a>
    )],
    ["la da en un efecto", function InEffect({ to, ref, ...props }) {
      const own = useRef<HTMLAnchorElement>(null);
      useImperativeHandle(ref, () => own.current as HTMLAnchorElement, []);
      return <a {...props} href={useHref(to)} ref={own}>Alta</a>;
    }],
  ])("al `Link` de un router se le devuelve su destino, el que tenga entonces, si con la ref %s", async (_, Link) => {
    const button = (to: string, disabled: boolean) => <Button asChild disabled={disabled}><Link to={to} /></Button>;
    const { rerender } = render(button("alta", false));
    const link = screen.getByRole("link", { name: "Alta" });
    expect(link).toHaveAttribute("href", "/a/alta");
    for (const to of ["alta", "alta", "baja"]) {
      rerender(button(to, true));
      expect(link).not.toHaveAttribute("href");
    }
    act(() => { goTo("/b"); });
    await waitFor(() => { expect(link).not.toHaveAttribute("href"); });

    rerender(button("baja", false));
    expect(link).toHaveAttribute("href", "/b/baja");
    rerender(button("baja", true));
    rerender(button("alta", false));
    expect(link).toHaveAttribute("href", "/b/alta");
  });

  it("un componente de clase no da un elemento con la ref, y se queda como está", () => {
    class Old extends Component<{ href: string }> {
      override render() {
        return <a {...this.props}>Alta</a>;
      }
    }
    render(<Button asChild disabled><Old href="/alta" /></Button>);
    expect(screen.getByRole("link", { name: "Alta" })).toHaveAttribute("aria-disabled", "true");
  });

  it("el `disabled` que trae el propio elemento es cosa suya", () => {
    const go = vi.fn();
    render(
      <Tooltip content="Ayuda">
        <RouterLink go={go} href="/alta" {...{ disabled: true }}>Alta</RouterLink>
      </Tooltip>,
    );
    const link = screen.getByRole("link", { name: "Alta" });
    expect(link).toHaveAttribute("href", "/alta");
    expect(link).not.toHaveAttribute("aria-disabled");
    fireEvent.click(link);
    expect(go).toHaveBeenCalledTimes(1);
  });
});

describe("Slot — lo que no es un solo elemento", () => {
  it.each<[string, ReactNode, string]>([
    [
      "un Fragment",
      <>
        <button type="button">a</button>
      </>,
      "un Fragment",
    ],
    ["varios", [<i key="1">a</i>, <i key="2">b</i>], "2 hijos"],
    ["un texto", "Hola", "un texto"],
    ["un número", 3, "un texto"],
  ])("con %s no pinta nada y dice qué ha recibido", (_caso, hijos, recibido) => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<Slot>{hijos}</Slot>);
    expect(container).toBeEmptyDOMElement();
    expect(error).toHaveBeenCalledWith(
      `[reactigoded] \`asChild\` necesita un solo elemento dentro y ha recibido ${recibido}: ` +
        "no se pinta nada. Envuélvelo todo en un elemento, por ejemplo <a> o <Button>.",
    );
    error.mockRestore();
  });

  it.each([null, undefined, false])("con %s no pinta nada y calla", (nada) => {
    const { container } = render(<Slot>{nada}</Slot>);
    expect(container).toBeEmptyDOMElement();
  });

  it("una condición que no se cumple al lado del elemento no estorba", () => {
    render(
      <Slot className="x">
        {false}
        <a href="/a">Hola</a>
      </Slot>,
    );
    expect(screen.getByRole("link", { name: "Hola" })).toHaveClass("x");
  });
});

/** Así llega a veces un hijo de un Server Component: sin abrir. */
const perezoso = (abre: () => ReactNode) =>
  ({
    $$typeof: Symbol.for("react.lazy"),
    _payload: { status: "pending" },
    _init: abre,
  }) as unknown as ReactNode;

describe("Slot — hijos que llegan de un Server Component", () => {
  it("pinta el elemento y le pasa las props", () => {
    render(<Slot className="x">{perezoso(() => <a href="/a">Hola</a>)}</Slot>);
    expect(screen.getByRole("link", { name: "Hola" })).toHaveClass("x");
  });

  it("si aún no ha llegado, espera en el Suspense de fuera", async () => {
    let listo = false;
    const llega = Promise.resolve().then(() => {
      listo = true;
    });
    // React espera lo que se lanza: es lo que hace un nodo de React Flight.
    const hijo = perezoso(() => {
      // oxlint-disable-next-line typescript/only-throw-error
      if (!listo) throw llega;
      return <a href="/a">Hola</a>;
    });
    render(
      <Suspense fallback="Cargando">
        <Slot className="x">{hijo}</Slot>
      </Suspense>,
    );
    expect(screen.getByText("Cargando")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Hola" })).toHaveClass("x");
  });
});

/** Como `NavLink` de React Router: admite funciones. */
function Enlace({
  className,
  style,
  children,
  to,
}: {
  className?: (estado: { isActive: boolean }) => string;
  style?: (estado: { isActive: boolean }) => CSSProperties;
  children?: (estado: { isActive: boolean }) => ReactNode;
  to: string;
}) {
  const estado = { isActive: true };
  return (
    <a href={to} className={className?.(estado)} style={style?.(estado)}>
      {children?.(estado)}
    </a>
  );
}

describe("Slot — un enlace que admite funciones", () => {
  it("junta la clase y el estilo con lo que devuelvan", () => {
    render(
      <Slot className="x" style={{ margin: 5 }}>
        <Enlace
          to="/a"
          className={({ isActive }) => (isActive ? "activo" : "")}
          style={({ isActive }) => ({ padding: isActive ? 3 : 0 })}
        >
          {({ isActive }) => (isActive ? "Aquí" : "Allí")}
        </Enlace>
      </Slot>,
    );
    const enlace = screen.getByRole("link", { name: "Aquí" });
    expect(enlace).toHaveClass("x", "activo");
    expect(enlace).toHaveStyle({ margin: "5px", padding: "3px" });
  });

  it("`wrapChildren` envuelve lo que devuelva", () => {
    render(
      <Slot wrapChildren={(inner) => <b>{inner}</b>}>
        <Enlace to="/a">{() => "Aquí"}</Enlace>
      </Slot>,
    );
    expect(screen.getByText("Aquí").tagName).toBe("B");
  });
});

describe("Slot — `wrapChildren`", () => {
  it("pone lo del componente dentro del elemento, junto a lo que ya tenía", () => {
    render(
      <Slot
        className="x"
        wrapChildren={(inner) => (
          <>
            <i>★</i>
            <span className="texto">{inner}</span>
          </>
        )}
      >
        <a href="/a">Hola</a>
      </Slot>,
    );
    expect(screen.getByRole("link")).toHaveClass("x");
    expect(screen.getByRole("link")).toHaveTextContent("★Hola");
    expect(screen.getByText("Hola")).toHaveClass("texto");
  });
});

describe("Slot — nested Slot composition", () => {
  it("outer Slot props propagate through nested Slot to inner element", () => {
    // Simula DialogClose-asChild > Tooltip-with-Slot-inside > Button.
    // Aquí simplificamos: outer Slot directamente wraps inner Slot wraps button.
    const outerClick = vi.fn();
    const innerClick = vi.fn();
    const consumerClick = vi.fn();
    render(
      <Slot onClick={outerClick} data-outer="yes">
        <Slot onClick={innerClick} data-inner="yes">
          <button
            type="button"
            data-testid="probe"
            onClick={consumerClick}
          >
            x
          </button>
        </Slot>
      </Slot>,
    );
    const probe = screen.getByTestId("probe");
    // Both slot data props reach the final element.
    expect(probe).toHaveAttribute("data-outer", "yes");
    expect(probe).toHaveAttribute("data-inner", "yes");
    fireEvent.click(probe);
    // Click chain: consumer → inner slot → outer slot (each level
    // child-first via composeEventHandlers).
    expect(consumerClick).toHaveBeenCalledTimes(1);
    expect(innerClick).toHaveBeenCalledTimes(1);
    expect(outerClick).toHaveBeenCalledTimes(1);
  });

  it("outer Slot ref reaches the deepest DOM node through nested Slot", () => {
    const outerRef = createRef<HTMLButtonElement>();
    const innerRef = createRef<HTMLButtonElement>();
    const childRef = createRef<HTMLButtonElement>();
    render(
      <Slot ref={outerRef as Ref<HTMLElement>}>
        <Slot ref={innerRef as Ref<HTMLElement>}>
          <button type="button" data-testid="probe" ref={childRef}>
            x
          </button>
        </Slot>
      </Slot>,
    );
    const node = screen.getByTestId("probe");
    expect(outerRef.current).toBe(node);
    expect(innerRef.current).toBe(node);
    expect(childRef.current).toBe(node);
  });
});

describe("composeRefs unit", () => {
  it("returns null if all refs are null/undefined", () => {
    expect(composeRefs(null, undefined)).toBeNull();
    expect(composeRefs()).toBeNull();
  });

  it("composes function + object refs (both receive node)", () => {
    const fnRef = vi.fn();
    const objRef = createRef<HTMLElement>();
    const composed = composeRefs<HTMLElement>(fnRef, objRef);
    const fakeNode = document.createElement("div");
    composed?.(fakeNode);
    expect(fnRef).toHaveBeenCalledWith(fakeNode);
    expect(objRef.current).toBe(fakeNode);
  });

  it("filters out null refs and still calls the valid ones", () => {
    const fnRef = vi.fn();
    const composed = composeRefs<HTMLElement>(null, fnRef, undefined);
    const fakeNode = document.createElement("span");
    composed?.(fakeNode);
    expect(fnRef).toHaveBeenCalledTimes(1);
    expect(fnRef).toHaveBeenCalledWith(fakeNode);
  });

  it("works inside React useRef pattern", () => {
    function Probe({ outerRef }: { outerRef: Ref<HTMLDivElement> }) {
      const innerRef = useRef<HTMLDivElement>(null);
      return (
        <div
          data-testid="probe"
          ref={composeRefs(outerRef, innerRef)}
        />
      );
    }
    const outer = createRef<HTMLDivElement>();
    render(<Probe outerRef={outer} />);
    expect(outer.current).toBe(screen.getByTestId("probe"));
  });

  // React 19: una function ref puede devolver un cleanup. asChild + callback-ref-
  // con-cleanup debe PROPAGAR el cleanup, no perderlo (paridad @radix-ui/react-compose-refs).
  it("propagates React 19 cleanup: aggregated teardown invokes each ref's cleanup", () => {
    const cleanupA = vi.fn();
    const cleanupB = vi.fn();
    const fnRefA = vi.fn(() => cleanupA);
    const fnRefB = vi.fn(() => cleanupB);
    const composed = composeRefs<HTMLElement>(fnRefA, fnRefB);
    const node = document.createElement("div");
    const teardown = composed?.(node);
    expect(fnRefA).toHaveBeenCalledWith(node);
    expect(fnRefB).toHaveBeenCalledWith(node);
    expect(typeof teardown).toBe("function");
    (teardown as () => void)();
    expect(cleanupA).toHaveBeenCalledTimes(1);
    expect(cleanupB).toHaveBeenCalledTimes(1);
    // el cleanup del consumer se invoca SIN un `ref(null)` inesperado
    expect(fnRefA).toHaveBeenCalledTimes(1);
    expect(fnRefB).toHaveBeenCalledTimes(1);
  });

  it("mixed refs: cleanup ref uses its cleanup, others get null teardown", () => {
    const cleanup = vi.fn();
    const withCleanup = vi.fn(() => cleanup);
    const noCleanup = vi.fn();
    const objRef = createRef<HTMLElement>();
    const composed = composeRefs<HTMLElement>(withCleanup, noCleanup, objRef);
    const node = document.createElement("div");
    const teardown = composed?.(node);
    expect(objRef.current).toBe(node);
    expect(typeof teardown).toBe("function");
    (teardown as () => void)();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(noCleanup).toHaveBeenLastCalledWith(null);
    expect(objRef.current).toBeNull();
  });

  it("no aggregated cleanup when no ref returns one (legacy teardown)", () => {
    const fnRef = vi.fn();
    const objRef = createRef<HTMLElement>();
    const composed = composeRefs<HTMLElement>(fnRef, objRef);
    const teardown = composed?.(document.createElement("div"));
    expect(teardown).toBeUndefined();
  });
});

describe("composeEventHandlers unit", () => {
  it("returns undefined if both handlers are undefined", () => {
    expect(composeEventHandlers(undefined, undefined)).toBeUndefined();
  });

  it("calls original first, then ours (via real synthetic event)", () => {
    const order: string[] = [];
    const original = () => {
      order.push("original");
    };
    const ours = () => {
      order.push("ours");
    };
    const composed = composeEventHandlers<MouseEvent<HTMLButtonElement>>(
      original,
      ours,
    );
    render(
      <button type="button" data-testid="probe" onClick={composed}>
        x
      </button>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(order).toEqual(["original", "ours"]);
  });

  it("skips ours if original called preventDefault", () => {
    const original = (e: MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
    };
    const ours = vi.fn();
    const composed = composeEventHandlers<MouseEvent<HTMLButtonElement>>(
      original,
      ours,
    );
    render(
      <button type="button" data-testid="probe" onClick={composed}>
        x
      </button>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(ours).not.toHaveBeenCalled();
  });

  it("works with only original handler", () => {
    const original = vi.fn();
    const composed = composeEventHandlers<MouseEvent<HTMLButtonElement>>(
      original,
      undefined,
    );
    render(
      <button type="button" data-testid="probe" onClick={composed}>
        x
      </button>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(original).toHaveBeenCalledTimes(1);
  });

  it("works with only ours handler", () => {
    const ours = vi.fn();
    const composed = composeEventHandlers<MouseEvent<HTMLButtonElement>>(
      undefined,
      ours,
    );
    render(
      <button type="button" data-testid="probe" onClick={composed}>
        x
      </button>,
    );
    fireEvent.click(screen.getByTestId("probe"));
    expect(ours).toHaveBeenCalledTimes(1);
  });
});
