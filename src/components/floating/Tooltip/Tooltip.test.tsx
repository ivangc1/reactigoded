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
import {
  FloatingNode,
  useDismiss,
  useFloating,
  useFloatingNodeId,
} from "@floating-ui/react";
import { Slot } from "@/components/Slot";
import { perezoso } from "@/test/perezoso";
import { Tooltip } from "./Tooltip";
import { FloatingTreeRoot } from "../primitives/FloatingTreeRoot";

// #28 cat 3 — floating-ui dispara un update de posición async fuera de act;
// happy-dom no tiene layout y ningún test de este fichero assertea posición
// → suprimimos SOLO ese warning incidental; cualquier otro console.error falla.
allowIncidentalConsoleError(
  /An update to .* inside a test was not wrapped in act/,
);

describe("Tooltip — Floating UI (post-RC1)", () => {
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

  describe.each([
    ["brand"],
    ["secondary"],
    ["success"],
    ["warning"],
    ["danger"],
    ["info"],
  ] as const)("variant=%s", (v) => {
    it(`portal aplica clase ig-tooltip-${v} al abrir`, async () => {
      const user = userEvent.setup();
      render(
        <Tooltip content="x" variant={v}>
          <button>x</button>
        </Tooltip>,
      );
      await user.hover(screen.getByRole("button"));
      expect(
        document.querySelector(`.ig-tooltip-${v}`),
      ).not.toBeNull();
    });
  });

  // D-01 / M-05 (RC1): Slot pattern. El Tooltip ya no renderiza un
  // wrapper `<span class="ig-tooltip-wrapper">` propio — devuelve el
  // child clonado + un sr-only span sibling + el portal. El test
  // anterior verificaba ese wrapper; ahora verificamos que NO existe.
  it("Slot pattern: no renderiza wrapper span sobre el child (D-01/M-05)", () => {
    render(
      <div data-testid="parent">
        <Tooltip content="x">
          <button data-testid="anchor">x</button>
        </Tooltip>
      </div>,
    );
    const parent = screen.getByTestId("parent");
    const anchor = screen.getByTestId("anchor");
    // El child es hijo directo del padre del Tooltip (no de un wrapper
    // intermedio inyectado por el DS).
    expect(anchor.parentElement).toBe(parent);
    // No hay ningún elemento con la clase legacy.
    expect(parent.querySelector(".ig-tooltip-wrapper")).toBeNull();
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

  // L-01: tooltip hover/focus-only no debe cerrar al hacer pointerdown
  // fuera (outsidePress=false). FUI por defecto monta un listener global
  // de pointerdown sobre el document; con outsidePress=false ese listener
  // no se monta y el tooltip persiste mientras el trigger sigue activo.
  it("pointerdown fuera NO cierra el tooltip mientras hover/focus persiste (L-01)", async () => {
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
    // fireEvent (no userEvent.pointer) para disparar pointerdown SIN mover
    // el mouse físicamente y sin tocar el focus del button. Con
    // outsidePress=true, FUI capturaría este pointerdown global y cerraría
    // el tooltip; con outsidePress=false el tooltip persiste.
    fireEvent.pointerDown(screen.getByTestId("outside"));
    fireEvent.mouseDown(screen.getByTestId("outside"));
    expect(screen.getByRole("button")).toHaveFocus();
    expect(document.querySelector(".ig-tooltip")).not.toBeNull();
  });

  // Anti-regresión: codex review post-RC1 marcó P1 — el cloneElement
  // sobreescribía el ref y handlers del child. Verificamos que tras
  // el fix con useMergeRefs + getReferenceProps(typed.props) ambos se
  // preservan.
  it("preserva el ref del child (P1 codex review)", () => {
    const childRef = createRef<HTMLButtonElement>();
    render(
      <Tooltip content="Eliminar">
        <button ref={childRef}>×</button>
      </Tooltip>,
    );
    // El ref del consumer sigue apuntando al button real.
    expect(childRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(childRef.current?.tagName).toBe("BUTTON");
  });

  it("preserva onMouseEnter / onFocus del child (P1 codex review)", async () => {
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

  // H-04 (gate review): Tooltip-en-Dialog queda invisible si el portal
  // se monta en body (default) porque el dialog top-layer queda
  // encima. La prop `container` permite anclar el portal a otro nodo.
  describe("container prop (H-04)", () => {
    it("monta el portal dentro del HTMLElement pasado como container", async () => {
      const user = userEvent.setup();
      const customRoot = document.createElement("div");
      customRoot.id = "custom-tooltip-root";
      document.body.appendChild(customRoot);

      render(
        <Tooltip content="ayuda" container={customRoot}>
          <button>X</button>
        </Tooltip>,
      );
      await user.hover(screen.getByRole("button", { name: "X" }));
      // El portal flotante (.ig-tooltip) debe vivir DENTRO de customRoot,
      // no en document.body directamente.
      const portal = customRoot.querySelector(".ig-tooltip");
      expect(portal).not.toBeNull();
      expect(customRoot.contains(portal)).toBe(true);

      document.body.removeChild(customRoot);
    });

    it("sin container, el portal va a body (comportamiento anterior intacto)", async () => {
      const user = userEvent.setup();
      render(
        <Tooltip content="ayuda">
          <button>X</button>
        </Tooltip>,
      );
      await user.hover(screen.getByRole("button", { name: "X" }));
      const portal = document.querySelector(".ig-tooltip");
      expect(portal).not.toBeNull();
      // El portal cuelga del body (default de FloatingPortal).
      expect(document.body.contains(portal)).toBe(true);
    });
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

  // H-01 / B-03 (RC1): cascade dismiss vía FloatingTreeRoot. El
  // Tooltip se registra como nodo del FloatingTree (`useFloatingNode`
  // → `useFloatingNodeId`) y el portal se envuelve en `<FloatingNode>`.
  describe("H-01 / B-03 — FloatingTreeRoot integration", () => {
    it("funciona stand-alone sin FloatingTreeRoot (no rompe)", async () => {
      const user = userEvent.setup();
      render(
        <Tooltip content="solo">
          <button>btn</button>
        </Tooltip>,
      );
      await user.hover(screen.getByRole("button"));
      expect(document.querySelector(".ig-tooltip")).not.toBeNull();
      await user.keyboard("{Escape}");
      expect(document.querySelector(".ig-tooltip")).toBeNull();
    });

    it("funciona dentro de FloatingTreeRoot (cierra con Escape)", async () => {
      const user = userEvent.setup();
      render(
        <FloatingTreeRoot>
          <Tooltip content="con tree">
            <button>btn</button>
          </Tooltip>
        </FloatingTreeRoot>,
      );
      await user.hover(screen.getByRole("button"));
      expect(document.querySelector(".ig-tooltip")).not.toBeNull();
      await user.keyboard("{Escape}");
      expect(document.querySelector(".ig-tooltip")).toBeNull();
    });

    it("aria-describedby sigue conectando al sr-only span dentro de tree", () => {
      render(
        <FloatingTreeRoot>
          <Tooltip content="describelo">
            <button>btn</button>
          </Tooltip>
        </FloatingTreeRoot>,
      );
      const btn = screen.getByRole("button");
      const id = btn.getAttribute("aria-describedby") ?? "";
      expect(id).toBeTruthy();
      expect(document.getElementById(id)).toHaveTextContent("describelo");
    });

    // Codex P1 review (PR #62): el claim de cascade dismiss requiere
    // que `useDismiss` propague el evento por el tree. FUI lo controla
    // con `bubbles: { escapeKey: true }`. Sin la prop explícita el
    // bubble NO ocurre y la integración con FloatingTreeRoot no aporta
    // cascade. Este test monta un ancestor sintético (otro float con
    // `useFloating` + `useDismiss` registrado como FloatingNode padre
    // del Tooltip) y verifica que cuando se presiona Escape sobre el
    // Tooltip, el ancestor también recibe `onOpenChange(false)` en
    // cascada — comportamiento que rompería sin `bubbles.escapeKey`.
    it("Escape en Tooltip cierra ancestor floating en cascada (H-01)", async () => {
      const onAncestorClose = vi.fn();

      function SyntheticAncestor({ children }: { children: ReactNode }) {
        const [open, setOpen] = useState(true);
        const nodeId = useFloatingNodeId();
        const { context } = useFloating({
          // exactOptionalPropertyTypes: useFloatingNodeId() es
          // `string | undefined`; spread condicional para no pasar
          // undefined explícito (consistente con Tooltip.tsx).
          ...(nodeId !== undefined ? { nodeId } : {}),
          open,
          onOpenChange: (next) => {
            setOpen(next);
            if (!next) onAncestorClose();
          },
        });
        useDismiss(context, {
          outsidePress: false,
          bubbles: { escapeKey: true },
        });
        // `nodeId` aquí está garantizado por estar dentro de
        // <FloatingTreeRoot>; non-null assertion para satisfacer
        // FloatingNode.id que requiere string.
        return <FloatingNode id={nodeId ?? ""}>{children}</FloatingNode>;
      }

      const user = userEvent.setup();
      render(
        <FloatingTreeRoot>
          <SyntheticAncestor>
            <Tooltip content="anidado">
              <button>btn</button>
            </Tooltip>
          </SyntheticAncestor>
        </FloatingTreeRoot>,
      );

      await user.hover(screen.getByRole("button"));
      expect(document.querySelector(".ig-tooltip")).not.toBeNull();
      await user.keyboard("{Escape}");
      // Tooltip se cierra.
      expect(document.querySelector(".ig-tooltip")).toBeNull();
      // Ancestor también se cerró en cascada (recibió bubble dismiss
      // por estar registrado como FloatingNode padre del Tooltip).
      expect(onAncestorClose).toHaveBeenCalled();
    });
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
