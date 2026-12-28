import { describe, it, expect, vi } from "vitest";
import { allowIncidentalConsoleError } from "@/test-utils/allowIncidentalConsoleError";
import {
  createRef,
  forwardRef,
  Fragment,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog, DialogContent } from "@/components/Dialog";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@/components/floating/Menu";
import { Slot } from "@/components/Slot";
import { perezoso } from "@/test/perezoso";
import { Tooltip } from "./Tooltip";

// Floating UI coloca lo que flota después de pintar, fuera de `act`, y aquí la posición
// no se mira. Cualquier otro `console.error` falla.
allowIncidentalConsoleError(
  /An update to .* inside a test was not wrapped in act/,
);

describe("Tooltip", () => {
  const Trans = () => "Se borra";

  it.each([
    ["un texto", "Se borra", "Se borra"],
    ["elementos", <>Pulsa <kbd>Supr</kbd> o <kbd>Q</kbd></>, "Pulsa Supr o Q"],
    ["un componente", <Trans key="t" />, "Se borra"],
  ])("con %s, la descripción dice lo mismo que la burbuja, y está también sin ella", async (_, content, texto) => {
    const user = userEvent.setup();
    render(
      <Tooltip content={content}>
        <button>Borrar</button>
      </Tooltip>,
    );
    const boton = screen.getByRole("button", { name: "Borrar" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(boton).toHaveAccessibleDescription(texto);
    await user.hover(boton);
    expect(screen.getByRole("tooltip", { name: texto })).toHaveTextContent(texto);
    expect(boton).toHaveAccessibleDescription(texto);
  });

  it("con un botón que llega de un Server Component, funciona igual", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Se borra">
        {perezoso(<button>Borrar</button>)}
      </Tooltip>,
    );
    const boton = screen.getByRole("button", { name: "Borrar" });
    expect(boton).toHaveAccessibleDescription("Se borra");
    await user.hover(boton);
    expect(document.querySelector(".ig-tooltip")).toBeInTheDocument();
  });

  it("portal NO monta el tooltip flotante por defecto (cerrado)", () => {
    render(
      <Tooltip content="Eliminar">
        <button>×</button>
      </Tooltip>,
    );
    expect(document.querySelector(".ig-tooltip")).toBeNull();
  });

  it("portal monta el tooltip flotante al hover (open=true)", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Eliminar">
        <button>×</button>
      </Tooltip>,
    );
    const btn = screen.getByRole("button");
    await user.hover(btn);
    const portal = document.querySelector(".ig-tooltip");
    expect(portal).not.toBeNull();
    expect(portal).toHaveTextContent("Eliminar");
  });

  it("portal monta al focus (keyboard)", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Eliminar">
        <button>×</button>
      </Tooltip>,
    );
    await user.tab();
    expect(screen.getByRole("button")).toHaveFocus();
    const portal = document.querySelector(".ig-tooltip");
    expect(portal).not.toBeNull();
  });

  it("portal se desmonta al unhover", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Tooltip content="Eliminar">
          <button>×</button>
        </Tooltip>
        <button>otro</button>
      </div>,
    );
    const btn = screen.getByRole("button", { name: /×/i });
    await user.hover(btn);
    expect(document.querySelector(".ig-tooltip")).not.toBeNull();
    await user.unhover(btn);
    expect(document.querySelector(".ig-tooltip")).toBeNull();
  });

  it.each([
    ["top", "top", "center"],
    ["top-start", "top", "start"],
    ["right-end", "right", "end"],
    ["bottom", "bottom", "center"],
    ["left-start", "left", "start"],
  ] as const)("placement=%s: la burbuja dice su lado y su alineación", async (p, side, align) => {
    const user = userEvent.setup();
    render(
      <Tooltip content="x" placement={p}>
        <button>x</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole("button"));
    const burbuja = document.querySelector(".ig-tooltip");
    expect(burbuja).toHaveAttribute("data-side", side);
    expect(burbuja).toHaveAttribute("data-align", align);
  });

  it.each([
    [undefined, undefined, "ig-tooltip"],
    ["neutral", undefined, "ig-tooltip"],
    ["danger", undefined, "ig-tooltip ig-tone-danger"],
    [undefined, "ig-tone-acme", "ig-tooltip ig-tone-acme"],
  ] as const)("variant=%s y contentClassName=%s: la burbuja lleva la clase %s", async (variant, contentClassName, clase) => {
    const user = userEvent.setup();
    render(
      <Tooltip content="x" variant={variant} contentClassName={contentClassName}>
        <button>x</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole("button"));
    expect(document.querySelector(".ig-tooltip")).toHaveClass(clase, { exact: true });
  });

  it("no envuelve en nada lo que lleva dentro", () => {
    render(
      <div data-testid="parent">
        <Tooltip content="x">
          <button>x</button>
        </Tooltip>
      </div>,
    );
    expect(screen.getByRole("button").parentElement).toBe(screen.getByTestId("parent"));
  });

  it("Escape cierra el tooltip abierto", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Eliminar">
        <button>×</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole("button"));
    expect(document.querySelector(".ig-tooltip")).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(document.querySelector(".ig-tooltip")).toBeNull();
  });

  it("en una opción de menú, un Escape cierra la ayuda y el menú", async () => {
    const user = userEvent.setup();
    render(
      <Menu defaultOpen>
        <MenuTrigger>Acciones</MenuTrigger>
        <MenuContent>
          <Tooltip content="No se puede deshacer">
            <MenuItem>Borrar</MenuItem>
          </Tooltip>
        </MenuContent>
      </Menu>,
    );
    await user.hover(screen.getByRole("menuitem"));
    expect(document.querySelector(".ig-tooltip")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(document.querySelector(".ig-tooltip")).toBeNull();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("con el foco del teclado, pulsar en otra parte no la quita", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Tooltip content="Eliminar">
          <button>×</button>
        </Tooltip>
        <div data-testid="outside" style={{ width: 100, height: 100 }}>
          fuera
        </div>
      </div>,
    );
    await user.tab();
    expect(screen.getByRole("button")).toHaveFocus();
    expect(document.querySelector(".ig-tooltip")).not.toBeNull();
    // Con `fireEvent`, para que no se mueva el foco.
    fireEvent.pointerDown(screen.getByTestId("outside"));
    fireEvent.mouseDown(screen.getByTestId("outside"));
    expect(screen.getByRole("button")).toHaveFocus();
    expect(document.querySelector(".ig-tooltip")).not.toBeNull();
  });

  it("la ref del hijo sigue siendo suya", () => {
    const childRef = createRef<HTMLButtonElement>();
    render(
      <Tooltip content="Eliminar">
        <button ref={childRef}>×</button>
      </Tooltip>,
    );
    expect(childRef.current).toBe(screen.getByRole("button"));
  });

  it("los manejadores del hijo se ejecutan también", async () => {
    const user = userEvent.setup();
    const onMouseEnter = vi.fn();
    const onFocus = vi.fn();
    render(
      <Tooltip content="Eliminar">
        <button onMouseEnter={onMouseEnter} onFocus={onFocus}>
          ×
        </button>
      </Tooltip>,
    );
    const btn = screen.getByRole("button");
    await user.hover(btn);
    expect(onMouseEnter).toHaveBeenCalled();
    btn.focus();
    expect(onFocus).toHaveBeenCalled();
  });

  it.each<[donde: string, en: (dentro: ReactNode) => ReactNode]>([
    ["en la página", (dentro) => dentro],
    [
      "en un Dialog",
      (dentro) => (
        <Dialog defaultOpen>
          <DialogContent aria-label="Ajustes">{dentro}</DialogContent>
        </Dialog>
      ),
    ],
  ])("%s, con `container` se monta ahí", async (_, en) => {
    const user = userEvent.setup();
    const root = createRef<HTMLDivElement>();
    render(
      en(
        <>
          <div ref={root} />
          <Tooltip content="ayuda" container={root}>
            <button>X</button>
          </Tooltip>
        </>,
      ),
    );
    await user.hover(screen.getByRole("button", { name: "X" }));
    expect(root.current).toContainElement(document.querySelector<HTMLElement>(".ig-tooltip"));
  });

  it.each(["", "   "])("avisa si `content` es %j", (content) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Tooltip content={content}>
        <button>x</button>
      </Tooltip>,
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("<Tooltip content> está vacío"),
    );
    warn.mockRestore();
  });

  it.each([
    ["un texto", "Se borra"],
    ["elementos", <Fragment key="f" />],
  ])("no avisa si `content` son %s", (_, content) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Tooltip content={content}>
        <button>x</button>
      </Tooltip>,
    );
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  describe("aviso: un componente que no pasa ref o ...rest", () => {
    type Props = { ref?: Ref<HTMLButtonElement>; children: ReactNode };
    const Todo = ({ children, ...rest }: Props) => (
      <button {...rest}>{children}</button>
    );
    const SinRef = ({ ref: _ref, children, ...rest }: Props) => (
      <button {...rest}>{children}</button>
    );
    const SinResto = ({ ref, children }: Props) => (
      <button ref={ref}>{children}</button>
    );
    const Nada = ({ children }: Props) => <button>{children}</button>;
    const ConForwardRef = forwardRef<HTMLButtonElement, Props>(
      function ConForwardRef({ children }, ref) {
        return <button ref={ref}>{children}</button>;
      },
    );
    const Tarde = ({ children, ...rest }: Props) => {
      const [listo, setListo] = useState(false);
      useEffect(() => {
        const t = setTimeout(() => {
          setListo(true);
        }, 1000);
        return () => {
          clearTimeout(t);
        };
      }, []);
      return listo ? <button {...rest}>{children}</button> : null;
    };

    async function avisos(child: ReactElement) {
      vi.useFakeTimers();
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      try {
        render(<Tooltip content="hint">{child}</Tooltip>);
        await act(() => vi.advanceTimersByTimeAsync(1100));
        await act(() => vi.advanceTimersByTimeAsync(1000));
        return warn.mock.calls.map((c) => String(c[0]));
      } finally {
        warn.mockRestore();
        vi.useRealTimers();
      }
    }

    it.each([
      ["SinRef", <SinRef key="1">X</SinRef>, "no pasa `ref` a su elemento"],
      ["SinResto", <SinResto key="2">X</SinResto>, "no pasa `...rest` a su"],
      ["Nada", <Nada key="3">X</Nada>, "no pasa `ref` ni `...rest` a su"],
      [
        "ConForwardRef",
        <ConForwardRef key="4">X</ConForwardRef>,
        "no pasa `...rest` a su",
      ],
    ])("%s: dice qué falta", async (nombre, child, texto) => {
      const dichos = await avisos(child);
      expect(dichos).toHaveLength(1);
      expect(dichos[0]).toContain(`[reactigoded] <Tooltip>: <${nombre}>`);
      expect(dichos[0]).toContain(texto);
    });

    it.each([
      ["un elemento del DOM", <button key="1">X</button>],
      ["un componente que lo pasa todo", <Todo key="2">X</Todo>],
      ["uno que tarda en pintar", <Tarde key="3">X</Tarde>],
    ])("%s: no dice nada", async (_nombre, child) => {
      expect(await avisos(child)).toEqual([]);
    });

    it("no añade ningún elemento alrededor del componente", () => {
      const { container } = render(
        <Tooltip content="hint">
          <Todo>X</Todo>
        </Tooltip>,
      );
      expect(container.firstElementChild).toBe(screen.getByText("X"));
    });
  });
});

// `<DialogClose asChild><Tooltip>…`: el Tooltip recibe las props y las pasa a su hijo.
describe("Tooltip dentro de un asChild", () => {
  it("el botón tiene el onClick y la ref de los dos", async () => {
    const user = userEvent.setup();
    const deFuera = vi.fn();
    const suyo = vi.fn();
    const refDeFuera = createRef<HTMLElement>();
    const refSuya = createRef<HTMLButtonElement>();
    render(
      <Slot onClick={deFuera} ref={refDeFuera}>
        <Tooltip content="Cancela y cierra">
          <button ref={refSuya} onClick={suyo}>
            Aceptar
          </button>
        </Tooltip>
      </Slot>,
    );
    const boton = screen.getByRole("button");
    await user.click(boton);
    expect(suyo).toHaveBeenCalledOnce();
    expect(deFuera).toHaveBeenCalledOnce();
    expect(refSuya.current).toBe(boton);
    expect(refDeFuera.current).toBe(boton);
  });

  it("las descripciones se suman", () => {
    render(
      <>
        <Slot aria-describedby="fuera">
          <Tooltip content="de la ayuda">
            <button aria-describedby="suya">Aceptar</button>
          </Tooltip>
        </Slot>
        <p id="fuera">de fuera</p>
        <p id="suya">del botón</p>
      </>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleDescription(
      "de fuera del botón de la ayuda",
    );
  });
});
