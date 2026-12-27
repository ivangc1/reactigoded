import { describe, it, expect, vi, afterEach, onTestFinished } from "vitest";
import { createRef, StrictMode, useEffect, useRef, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/Dialog";
import { Toast, type ToastVariant } from "./Toast";
import { ToastProvider, type ToastProviderProps } from "./ToastProvider";
import { useToast } from "./ToastContext";

describe("Toast — primitivo", () => {
  it("aplica ig-toast y NO añade clase de variant cuando variant=neutral", () => {
    const { container } = render(<Toast title="x" />);
    const node = container.querySelector(".ig-toast");
    expect(node).not.toBeNull();
    expect(node?.className).not.toMatch(
      /ig-toast-(success|warning|danger|info|brand|secondary|neutral)/,
    );
  });

  it("aplica clase de variant cuando es != neutral", () => {
    const { container } = render(<Toast variant="success" title="x" />);
    expect(container.querySelector(".ig-toast")).toHaveClass(
      "ig-tone-success",
    );
  });

  it.each(["danger", "warning"] as const)(
    "%s usa role=alert, sin repetirlo con aria-live",
    (variant) => {
      render(<Toast variant={variant} title="x" />);
      expect(screen.getByRole("alert")).toHaveClass("ig-toast");
      expect(screen.getByRole("alert")).not.toHaveAttribute("aria-live");
    },
  );

  it("usa role=status y aria-live=polite en variants no críticos", () => {
    render(<Toast variant="success" title="x" data-testid="t" />);
    expect(screen.getByTestId("t")).toHaveAttribute("role", "status");
    expect(screen.getByTestId("t")).toHaveAttribute("aria-live", "polite");
  });

  it("tu `role` y tu `aria-live` ganan: con otro rol ya no es una región viva", () => {
    const { rerender } = render(<Toast variant="danger" role="note" title="x" />);
    expect(screen.getByRole("note")).not.toHaveAttribute("aria-live");
    rerender(<Toast role="note" title="x" />);
    expect(screen.getByRole("note")).not.toHaveAttribute("aria-live");
    rerender(<Toast aria-live="off" title="x" />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "off");
  });

  it("muestra icono por defecto del variant y permite override / ocultar", () => {
    const { rerender, container } = render(
      <Toast variant="success" title="ok" />,
    );
    expect(container.querySelector(".ig-toast-icon")?.textContent).toBe("✓");

    rerender(<Toast variant="success" title="ok" icon="🎉" />);
    expect(container.querySelector(".ig-toast-icon")?.textContent).toBe("🎉");

    rerender(<Toast variant="success" title="ok" icon={false} />);
    expect(container.querySelector(".ig-toast-icon")).toBeNull();
  });

  it.each([
    ["success", "✓"],
    ["warning", "⚠︎"],
    ["danger", "✕"],
    ["info", "ℹ︎"],
    ["brand", "★"],
    ["secondary", "•"],
  ] as const)(
    "el icono de %s es %s",
    (variant, expected) => {
      const { container } = render(<Toast variant={variant} title="x" />);
      expect(container.querySelector(".ig-toast-icon")?.textContent).toBe(expected);
    },
  );

  it("neutral variant no muestra icono salvo override explícito", () => {
    const { container, rerender } = render(<Toast title="ok" />);
    expect(container.querySelector(".ig-toast-icon")).toBeNull();
    rerender(<Toast title="ok" icon="ℹ" />);
    expect(container.querySelector(".ig-toast-icon")?.textContent).toBe("ℹ");
  });

  it("pinta el título y, en `children`, el mensaje", () => {
    render(<Toast title="Guardado">Cambios persistidos</Toast>);
    expect(screen.getByText("Guardado")).toHaveClass("ig-toast-title");
    expect(screen.getByText("Cambios persistidos")).toHaveClass(
      "ig-toast-message",
    );
  });

  it("un `0` se pinta; de lo que React no pinta no queda ni el hueco", () => {
    const { container, rerender } = render(<Toast icon={0} title={0}>{0}</Toast>);
    const partes = () =>
      [...container.querySelectorAll(".ig-toast-icon, .ig-toast-title, .ig-toast-message")].map(
        (parte) => parte.textContent,
      );
    expect(partes()).toEqual(["0", "0", "0"]);
    rerender(<Toast variant="success" icon="" title={false}>{null}</Toast>);
    expect(partes()).toEqual([]);
  });

  it("la × sale si hay `onDismiss` que la atienda, salvo con `dismissible={false}`", () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<Toast title="x" onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onDismiss).toHaveBeenCalledExactlyOnceWith();

    rerender(<Toast title="x" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    rerender(<Toast title="x" onDismiss={onDismiss} dismissible={false} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("ToastProvider — cola y portal", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function ToastTrigger({
    options,
    label = "lanzar",
  }: {
    options: Parameters<ReturnType<typeof useToast>["toast"]>[0];
    label?: string;
  }) {
    const { toast } = useToast();
    return <button onClick={() => toast(options)}>{label}</button>;
  }

  it("toast() añade un toast al container", () => {
    render(
      <ToastProvider>
        <ToastTrigger options={{ title: "Hola", variant: "success", className: "tuya" }} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /lanzar/i }));
    expect(screen.getByText("Hola")).toBeInTheDocument();
    expect(screen.getByText("Hola").closest(".ig-toast")).toHaveClass("ig-toast ig-tone-success tuya", { exact: true });
  });

  it("aplica clase de posición al container", () => {
    render(<ToastProvider position="bottom-center" />);
    expect(document.querySelector(".ig-toast-container")).toHaveClass(
      "ig-toast-container-bottom-center",
    );
  });

  it("auto-dismiss tras duration ms", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider defaultDuration={1000}>
        <ToastTrigger options={{ title: "Tic" }} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /lanzar/i }));
    expect(screen.getByText("Tic")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(999); });
    expect(screen.getByText("Tic")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.queryByText("Tic")).not.toBeInTheDocument();
  });

  it.each([0, Infinity, 30 * 24 * 3600 * 1000])("con `duration: %s` no se cierra solo", (duration) => {
    vi.useFakeTimers();
    render(
      <ToastProvider defaultDuration={1000}>
        <ToastTrigger options={{ title: "Persistente", duration }} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /lanzar/i }));
    act(() => { vi.advanceTimersByTime(10000); });
    expect(screen.getByText("Persistente")).toBeInTheDocument();
  });

  it("devuelve el id del toast, aunque el objeto traiga el suyo", () => {
    const pedido = { id: "7", title: "Listo", duration: 0 };
    function Pedidos() {
      const { toast, dismiss } = useToast();
      const ids = useRef<string[]>([]);
      return (
        <>
          <button onClick={() => { ids.current.push(toast(pedido)); }}>lanzar</button>
          <button onClick={() => { dismiss(ids.current.shift()!); }}>cerrar el primero</button>
        </>
      );
    }
    render(
      <ToastProvider>
        <Pedidos />
      </ToastProvider>,
    );
    const pulsar = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    pulsar("lanzar");
    pulsar("lanzar");
    pulsar("cerrar el primero");
    expect(screen.getAllByText("Listo")).toHaveLength(1);
    pulsar("cerrar el primero");
    expect(screen.queryByText("Listo")).not.toBeInTheDocument();
  });

  it("click en × cierra y dispara onDismiss", () => {
    const onDismiss = vi.fn();
    render(
      <ToastProvider defaultDuration={0}>
        <ToastTrigger options={{ title: "Hola", onDismiss }} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /lanzar/i }));
    fireEvent.click(screen.getByRole("button", { name: /cerrar/i }));
    expect(screen.queryByText("Hola")).not.toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("dismissAll cierra todos los toasts", () => {
    function Harness() {
      const { toast, dismissAll } = useToast();
      return (
        <>
          <button onClick={() => toast({ title: "Toast-A", duration: 0 })}>
            lanzarA
          </button>
          <button onClick={() => toast({ title: "Toast-B", duration: 0 })}>
            lanzarB
          </button>
          <button onClick={dismissAll}>clear</button>
        </>
      );
    }
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "lanzarA" }));
    fireEvent.click(screen.getByRole("button", { name: "lanzarB" }));
    expect(screen.getByText("Toast-A")).toBeInTheDocument();
    expect(screen.getByText("Toast-B")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "clear" }));
    expect(screen.queryByText("Toast-A")).not.toBeInTheDocument();
    expect(screen.queryByText("Toast-B")).not.toBeInTheDocument();
  });

  it("se pinta en `document.body` o donde diga `container`: un nodo o una ref que se monta a la vez", () => {
    const ref = createRef<HTMLDivElement>();
    const app = (container?: ToastProviderProps["container"]) => (
      <StrictMode>
        <div ref={ref}>
          <ToastProvider container={container}>
            <ToastTrigger options={{ title: "Portal", duration: 0 }} />
          </ToastProvider>
        </div>
      </StrictMode>
    );
    const { rerender } = render(app(ref));
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    const region = () => screen.getByText("Portal").closest(".ig-toast-container");
    expect(region()?.parentElement).toBe(ref.current);
    rerender(app(null));
    // En `body` va en un nodo propio, que se muda si se abre un `Dialog`.
    expect(region()?.parentElement?.parentElement).toBe(document.body);
    rerender(app(ref.current));
    expect(region()?.parentElement).toBe(ref.current);
    rerender(app());
    expect(region()?.parentElement?.parentElement).toBe(document.body);
  });
});

describe("ToastProvider — closeLabel", () => {
  function Lanzar() {
    const { toast } = useToast();
    return <button onClick={() => toast({ title: "Aviso" })}>lanzar</button>;
  }

  it("es el nombre del botón de todos sus toasts, y cambia en los que ya están", () => {
    const app = (closeLabel?: string) => (
      <ToastProvider closeLabel={closeLabel}>
        <Lanzar />
      </ToastProvider>
    );
    const { rerender } = render(app("Close"));
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    expect(screen.getAllByRole("button", { name: "Close" })).toHaveLength(2);
    rerender(app("Fermer"));
    expect(screen.getAllByRole("button", { name: "Fermer" })).toHaveLength(2);
    rerender(app());
    expect(screen.getAllByRole("button", { name: "Cerrar" })).toHaveLength(2);
  });
});

describe("ToastProvider — quién anuncia los toasts", () => {
  function Lanzar({ variant }: { variant?: ToastVariant | undefined }) {
    const { toast } = useToast();
    return (
      <button onClick={() => toast({ title: "Aviso", variant })}>lanzar</button>
    );
  }
  const contenedor = () => document.querySelector(".ig-toast-container");
  const lanzar = () => {
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    return screen.getByText("Aviso").closest(".ig-toast");
  };

  it("el contenedor es la región viva antes de que llegue ninguno, y entran en ese nodo", () => {
    render(
      <ToastProvider>
        <Lanzar />
      </ToastProvider>,
    );
    const region = contenedor();
    expect(region).toBeEmptyDOMElement();
    expect(region).toHaveAttribute("aria-live", "polite");
    // Un `status` siempre presente se colaría en los `getByRole` de la app.
    expect(region).not.toHaveAttribute("role");
    expect(lanzar()?.parentElement).toBe(region);
  });

  it("también viniendo del servidor, donde va en línea y no en un portal", () => {
    const app = (
      <ToastProvider>
        <Lanzar />
      </ToastProvider>
    );
    const container = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => { container.remove(); });
    container.innerHTML = renderToString(app);
    expect(contenedor()?.parentElement).toBe(container);
    expect(contenedor()).toHaveAttribute("aria-live", "polite");
    render(app, { container, hydrate: true });
    const region = contenedor();
    expect(region?.parentElement?.parentElement).toBe(document.body);
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(lanzar()?.parentElement).toBe(region);
  });

  it.each([undefined, "neutral", "success", "info", "brand", "secondary"] as const)(
    "variant=%s va sin rol ni aria-live: lo anuncia el contenedor",
    (variant) => {
      render(
        <ToastProvider>
          <Lanzar variant={variant} />
        </ToastProvider>,
      );
      const toast = lanzar();
      expect(toast).not.toHaveAttribute("role");
      expect(toast).not.toHaveAttribute("aria-live");
    },
  );

  it.each(["danger", "warning"] as const)(
    "variant=%s se anuncia solo, con role=alert y sin aria-live",
    (variant) => {
      render(
        <ToastProvider>
          <Lanzar variant={variant} />
        </ToastProvider>,
      );
      const toast = lanzar();
      expect(toast).toHaveAttribute("role", "alert");
      expect(toast).not.toHaveAttribute("aria-live");
    },
  );
});

describe("ToastProvider — maxToasts y dedupeBy", () => {
  // Buttons con prefijo 'btn-' para no colisionar con title del toast.
  function MultiTrigger() {
    const { toast } = useToast();
    return (
      <>
        <button onClick={() => toast({ title: "title-A" })}>btn-A</button>
        <button onClick={() => toast({ title: "title-B" })}>btn-B</button>
        <button onClick={() => toast({ title: "title-C" })}>btn-C</button>
      </>
    );
  }

  it("maxToasts={2}: tras 3 toast() solo 2 visibles, FIFO drop", () => {
    render(
      <ToastProvider maxToasts={2}>
        <MultiTrigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "btn-A" }));
    fireEvent.click(screen.getByRole("button", { name: "btn-B" }));
    fireEvent.click(screen.getByRole("button", { name: "btn-C" }));
    // title-A debe haberse desmontado (FIFO), title-B y title-C visibles.
    expect(screen.queryByText("title-A")).not.toBeInTheDocument();
    expect(screen.getByText("title-B")).toBeInTheDocument();
    expect(screen.getByText("title-C")).toBeInTheDocument();
  });

  it("maxToasts dispara onDismiss del toast dropeado", () => {
    const onDismissA = vi.fn();
    function CustomTrigger() {
      const { toast } = useToast();
      return (
        <>
          <button
            onClick={() =>
              toast({ title: "title-A", onDismiss: onDismissA, duration: 0 })
            }
          >
            btn-A
          </button>
          <button onClick={() => toast({ title: "title-B", duration: 0 })}>
            btn-B
          </button>
        </>
      );
    }
    render(
      <ToastProvider maxToasts={1}>
        <CustomTrigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "btn-A" }));
    expect(onDismissA).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "btn-B" }));
    // title-A fue evictado por maxToasts=1 → onDismiss disparado.
    expect(onDismissA).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("title-A")).not.toBeInTheDocument();
    expect(screen.getByText("title-B")).toBeInTheDocument();
  });

  it("dedupeBy: segundo toast con misma key se ignora, devuelve id existente", () => {
    let firstId = "";
    let secondId = "";
    function DedupeTrigger() {
      const { toast } = useToast();
      return (
        <>
          <button
            onClick={() => {
              firstId = toast({ title: "Save", variant: "success" });
            }}
          >
            first
          </button>
          <button
            onClick={() => {
              secondId = toast({ title: "Save", variant: "success" });
            }}
          >
            second
          </button>
        </>
      );
    }
    render(
      <ToastProvider
        dedupeBy={(t) =>
          // En los tests usamos title:string. ReactNode genérico no es
          // safe para template-stringificar, así que type-narrow.
          `${t.variant ?? ""}:${typeof t.title === "string" ? t.title : ""}`
        }
      >
        <DedupeTrigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "first" }));
    fireEvent.click(screen.getByRole("button", { name: "second" }));
    // Solo un toast visible.
    expect(screen.getAllByText("Save")).toHaveLength(1);
    // Y secondId === firstId (no hubo nueva inserción, devolvió existing).
    expect(secondId).toBe(firstId);
    expect(firstId).toBeTruthy();
  });

  it("dedupeBy: si el de antes se cierra en el mismo clic, el nuevo entra", () => {
    let firstId = "";
    let secondId = "";
    function ReplaceTrigger() {
      const { toast, dismiss } = useToast();
      return (
        <>
          <button
            onClick={() => {
              firstId = toast({ title: "Welcome" });
            }}
          >
            first
          </button>
          <button
            onClick={() => {
              dismiss(firstId);
              secondId = toast({ title: "Welcome" });
            }}
          >
            replace
          </button>
        </>
      );
    }
    render(
      <ToastProvider
        dedupeBy={(t) => (typeof t.title === "string" ? t.title : "")}
      >
        <ReplaceTrigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "first" }));
    fireEvent.click(screen.getByRole("button", { name: "replace" }));
    // Debe haber un toast "Welcome" visible (el nuevo, no el original).
    expect(screen.getAllByText("Welcome")).toHaveLength(1);
    // El segundo id NO debe ser el del primero (no fue dedupe-skip).
    expect(secondId).not.toBe(firstId);
    expect(secondId).toBeTruthy();
  });

  it("con otro `dedupeBy`, `toast()` es la misma función y usa el nuevo", () => {
    const efecto = vi.fn();
    function Aviso() {
      const { toast } = useToast();
      useEffect(() => {
        efecto();
        toast({ title: "Del efecto", duration: 0 });
      }, [toast]);
      return <button onClick={() => toast({ title: "Del botón" })}>lanzar</button>;
    }
    const { rerender } = render(
      <ToastProvider dedupeBy={() => "todos iguales"}>
        <Aviso />
      </ToastProvider>,
    );
    rerender(
      <ToastProvider dedupeBy={(t) => (typeof t.title === "string" ? t.title : "")}>
        <Aviso />
      </ToastProvider>,
    );
    expect(efecto).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    expect(screen.getByText("Del botón")).toBeInTheDocument();
  });

  it("dedupeBy: claves distintas no se fusionan", () => {
    function VariedTrigger() {
      const { toast } = useToast();
      return (
        <>
          <button onClick={() => toast({ title: "A" })}>btn-a</button>
          <button onClick={() => toast({ title: "B" })}>btn-b</button>
        </>
      );
    }
    render(
      <ToastProvider
        dedupeBy={(t) => (typeof t.title === "string" ? t.title : "")}
      >
        <VariedTrigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "btn-a" }));
    fireEvent.click(screen.getByRole("button", { name: "btn-b" }));
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
  });
});

describe("ToastProvider — toast() dentro de onDismiss", () => {
  function Cola() {
    const { toast, dismissAll } = useToast();
    return (
      <>
        <button
          onClick={() =>
            toast({
              title: "borrado",
              duration: 0,
              onDismiss: () => toast({ title: "desde onDismiss", duration: 0 }),
            })
          }
        >
          borrar
        </button>
        <button onClick={() => toast({ title: "otro", duration: 0 })}>
          otro
        </button>
        <button onClick={dismissAll}>vaciar</button>
      </>
    );
  }
  const titulos = () =>
    [...document.querySelectorAll(".ig-toast-title")].map((n) => n.textContent);
  const pulsar = (name: string) => {
    fireEvent.click(screen.getByRole("button", { name }));
  };

  it.each(["Cerrar", "vaciar"])("se ve al cerrar con «%s»", (boton) => {
    render(
      <ToastProvider>
        <Cola />
      </ToastProvider>,
    );
    pulsar("borrar");
    pulsar(boton);
    expect(titulos()).toEqual(["desde onDismiss"]);
  });

  it("si lo quita maxToasts, entra uno solo y no se repite", () => {
    render(
      <ToastProvider maxToasts={2}>
        <Cola />
      </ToastProvider>,
    );
    pulsar("borrar");
    pulsar("otro");
    pulsar("otro");
    expect(titulos()).toEqual(["otro", "desde onDismiss"]);
  });
});

// WCAG 2.2.1: el usuario tiene que poder leer el toast. El temporizador se
// pausa mientras el puntero está sobre los toasts o el foco dentro, y al
// reanudar corre solo lo que quedaba.
describe("ToastProvider — pausa del temporizador", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function Lanzar({ message }: { message?: ReactNode }) {
    const { toast } = useToast();
    return <button onClick={() => toast({ title: "Tic", message })}>lanzar</button>;
  }

  it("puntero encima: no se cierra; al salir, se cierra cuando se agota lo que quedaba", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider defaultDuration={1000}>
        <Lanzar />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    act(() => { vi.advanceTimersByTime(600); });
    fireEvent.pointerEnter(screen.getByText("Tic"));
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText("Tic")).toBeInTheDocument();
    fireEvent.pointerLeave(screen.getByText("Tic"));
    act(() => { vi.advanceTimersByTime(399); });
    expect(screen.getByText("Tic")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.queryByText("Tic")).not.toBeInTheDocument();
  });

  it("foco dentro: no se cierra; al salir el foco, corre lo que quedaba", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider defaultDuration={1000}>
        <Lanzar />
      </ToastProvider>,
    );
    const lanzar = screen.getByRole("button", { name: "lanzar" });
    fireEvent.click(lanzar);
    act(() => { vi.advanceTimersByTime(300); });
    const cerrar = screen.getByRole("button", { name: "Cerrar" });
    fireEvent.focus(cerrar);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText("Tic")).toBeInTheDocument();
    fireEvent.blur(cerrar, { relatedTarget: lanzar });
    act(() => { vi.advanceTimersByTime(699); });
    expect(screen.getByText("Tic")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.queryByText("Tic")).not.toBeInTheDocument();
  });

  it("con un `Dialog` suyo abierto no se cierra, aunque no tenga el foco ni el puntero; al cerrarlo, corre lo que quedaba", () => {
    vi.useFakeTimers();
    const message = (
      <Dialog>
        <DialogTrigger>Ver</DialogTrigger>
        <DialogContent aria-label="Detalle"><DialogClose>Vale</DialogClose></DialogContent>
      </Dialog>
    );
    render(<ToastProvider defaultDuration={1000}><Lanzar message={message} /></ToastProvider>);
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    act(() => { vi.advanceTimersByTime(600); });
    fireEvent.click(screen.getByRole("button", { name: "Ver" }));
    expect(document.body).toHaveFocus();
    act(() => { vi.advanceTimersByTime(5000); });
    fireEvent.click(screen.getByRole("button", { name: "Vale" }));
    act(() => { vi.advanceTimersByTime(399); });
    expect(screen.getByText("Tic")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.queryByText("Tic")).not.toBeInTheDocument();
  });

  it("un toast lanzado durante la pausa espera a que acabe para empezar a contar", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider defaultDuration={1000}>
        <Lanzar />
      </ToastProvider>,
    );
    const lanzar = screen.getByRole("button", { name: "lanzar" });
    fireEvent.click(lanzar);
    fireEvent.pointerEnter(screen.getByText("Tic"));
    fireEvent.click(lanzar);
    expect(screen.getAllByText("Tic")).toHaveLength(2);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getAllByText("Tic")).toHaveLength(2);
    fireEvent.pointerLeave(screen.getAllByText("Tic")[0]!);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByText("Tic")).not.toBeInTheDocument();
  });

  it("si se quita el toast que está bajo el puntero, los demás siguen su cuenta atrás", () => {
    vi.useFakeTimers();
    function LanzarDos() {
      const { toast, dismiss } = useToast();
      const fijoRef = useRef("");
      return (
        <>
          <button
            onClick={() => {
              toast({ title: "Tic" });
              fijoRef.current = toast({ title: "Fijo", duration: 0 });
            }}
          >
            lanzar
          </button>
          <button onClick={() => { dismiss(fijoRef.current); }}>quitar</button>
        </>
      );
    }
    render(
      <ToastProvider defaultDuration={1000}>
        <LanzarDos />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    fireEvent.pointerEnter(screen.getByText("Fijo"));
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText("Tic")).toBeInTheDocument();
    // El nodo desaparece sin que llegue ningún `pointerleave`.
    fireEvent.click(screen.getByRole("button", { name: "quitar" }));
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByText("Tic")).not.toBeInTheDocument();
  });

  it("si la ventana pierde el foco con un toast enfocado, la pausa sigue", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider defaultDuration={1000}>
        <Lanzar />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "lanzar" }));
    const cerrar = screen.getByRole("button", { name: "Cerrar" });
    act(() => { cerrar.focus(); });
    // Cambiar de ventana manda `blur` sin `relatedTarget` y no cambia el
    // elemento activo.
    fireEvent.blur(cerrar);
    expect(cerrar).toHaveFocus();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByText("Tic")).toBeInTheDocument();
  });

  // happy-dom hace como Safari: no sabe mudar un nodo, y al quitarlo no avisa de que se ha ido
  // el foco.
  it.each([
    { sitio: "la página", raiz: () => document.body },
    {
      sitio: "un shadow root",
      raiz: () => {
        const anfitrion = document.body.appendChild(document.createElement("div"));
        onTestFinished(() => { anfitrion.remove(); });
        return anfitrion.attachShadow({ mode: "open" });
      },
    },
  ])("en $sitio, si se cierra el diálogo que los lleva con el foco en uno, sigue", ({ raiz }) => {
    vi.useFakeTimers();
    const container = raiz().appendChild(document.createElement("div"));
    onTestFinished(() => { container.remove(); });
    const app = (open: boolean) => (
      <ToastProvider defaultDuration={1000}>
        <Lanzar />
        <Dialog open={open}>
          <DialogContent aria-label="Ficha" />
        </Dialog>
      </ToastProvider>
    );
    const { rerender } = render(app(true), { container });
    fireEvent.click(within(container).getByText("lanzar"));
    const cerrar = within(container).getByRole("button", { name: "Cerrar" });
    act(() => { cerrar.focus(); });
    act(() => { vi.advanceTimersByTime(5000); });
    expect(cerrar.closest("dialog")).not.toBeNull();
    rerender(app(false));
    expect(cerrar.closest("dialog")).toBeNull();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(cerrar).not.toBeInTheDocument();
  });
});

// Lo demás del foco al cerrar, con teclado y puntero reales, está en
// `Toast.trusted.test.tsx`.
describe("ToastProvider — foco al cerrar", () => {
  it("pasa al siguiente aunque la cola haya cambiado desde que entró el foco", () => {
    function LanzarPorTitulo() {
      const { toast } = useToast();
      return ["A", "B", "C", "D", "E"].map((title) => (
        <button key={title} onClick={() => toast({ title })}>
          lanzar {title}
        </button>
      ));
    }
    const lanzar = (title: string) =>
      fireEvent.click(screen.getByRole("button", { name: `lanzar ${title}` }));
    const cerrarDe = (title: string) =>
      within(
        screen.getByText(title).closest<HTMLElement>(".ig-toast")!,
      ).getByRole("button", { name: "Cerrar" });
    render(
      <ToastProvider defaultDuration={0} maxToasts={4}>
        <LanzarPorTitulo />
      </ToastProvider>,
    );
    ["A", "B", "C", "D"].forEach(lanzar);
    act(() => { cerrarDe("B").focus(); });
    // Entra E y `maxToasts` quita A: B pasa de la segunda posición a la primera.
    lanzar("E");
    expect(screen.queryByText("A")).not.toBeInTheDocument();
    fireEvent.click(cerrarDe("B"));
    expect(cerrarDe("C")).toHaveFocus();
  });
});

describe("ToastProvider — cleanup", () => {
  it("desmontar el provider limpia los timers pendientes", () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearTimeout");

    function Trigger() {
      const { toast } = useToast();
      return (
        <button
          onClick={() => {
            toast({ title: "X", duration: 5000 });
          }}
        >
          go
        </button>
      );
    }

    const { unmount } = render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "go" }));
    clearSpy.mockClear();
    unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
    vi.useRealTimers();
  });
});

describe("useToast fuera de provider", () => {
  it("lanza error al usar el hook sin <ToastProvider>", () => {
    function Boom() {
      useToast();
      return null;
    }
    // Suprime el error de React en consola para mantener el output limpio.
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Boom />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});
