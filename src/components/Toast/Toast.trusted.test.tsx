/**
 * ToastProvider con teclado y puntero reales: la cuenta atrás se pausa
 * mientras el puntero está sobre un toast o el foco está dentro (WCAG 2.2.1),
 * y al cerrar el toast que tenía el foco, este no se pierde en `<body>` (WCAG
 * 2.4.3): con teclado pasa al «Cerrar» del toast vecino; sin vecinos, o con el
 * puntero, vuelve a donde estaba.
 *
 * La entrada es de verdad, el reloj no: así ningún toast caduca mientras llega
 * el puntero en una máquina lenta, y la pausa se comprueba sin esperarla. No es
 * exacto (`userEvent` y `expect.poll` lo adelantan 50 ms en cada intento): los
 * tiempos llevan margen de sobra, y los exactos están en `Toast.test.tsx`.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { cdp, page, userEvent } from "vitest/browser";
import { AlertDialog, AlertDialogClose, AlertDialogContent } from "@/components/AlertDialog";
import { Chip } from "@/components/Chip";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/Dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Tooltip } from "@/components/floating/Tooltip";
import { contrasteDelTexto } from "@/test/colores";
import { fotografiar } from "@/test/foto";
import { Toast } from "./Toast";
import { ToastProvider, type ToastPosition } from "./ToastProvider";
import { useToast, type ToastOptions } from "./ToastContext";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
});

const POSICIONES: ToastPosition[] = [
  "top-right",
  "top-left",
  "bottom-right",
  "bottom-left",
  "top-center",
  "bottom-center",
];

/** Un campo, un botón que lanza toasts y otro botón después. */
function Lanzador({ opciones = [{}] }: { opciones?: ToastOptions[] }) {
  const { toast } = useToast();
  const n = useRef(0);
  return (
    <>
      <input aria-label="Nota" />
      <button
        type="button"
        onClick={() => {
          for (const o of opciones) {
            n.current += 1;
            toast({ title: `Aviso ${String(n.current)}`, ...o });
          }
        }}
      >
        Lanzar
      </button>
      <button type="button">Siguiente</button>
    </>
  );
}

/** Lanza uno al montarse. */
function Avisa() {
  const { toast } = useToast();
  const lanzado = useRef(false);
  useEffect(() => {
    if (lanzado.current) return;
    lanzado.current = true;
    toast({ title: "Aviso 1" });
  }, [toast]);
  return null;
}

const boton = (name: string) => screen.getByRole("button", { name });
const cerrares = () => screen.getAllByRole("button", { name: "Cerrar" });

const esperarToasts = (cuantos: number) =>
  expect.poll(() => screen.queryAllByText(/^Aviso/).length).toBe(cuantos);

/** Espera a que haya `cuantas` cuentas atrás en marcha: en pausa, ninguna. */
const esperarCuentasAtras = (cuantas: number) =>
  expect.poll(() => vi.getTimerCount()).toBe(cuantas);

function pasarSegundos(s: number): void {
  act(() => {
    vi.advanceTimersByTime(s * 1000);
  });
}

/** Lanza los toasts con Enter y entra con Tab en el «Cerrar» del primero. */
async function lanzarYEntrarConTeclado(cuantos = 1): Promise<void> {
  boton("Lanzar").focus();
  await userEvent.keyboard("{Enter}");
  await esperarToasts(cuantos);
  await userEvent.tab(); // Siguiente
  await userEvent.tab(); // «Cerrar» del primer toast
  expect(cerrares()[0]).toHaveFocus();
}

describe("ToastProvider: pausa de la cuenta atrás", () => {
  it("se pausa con el puntero encima y, al salir, corre lo que quedaba", async () => {
    render(
      <ToastProvider defaultDuration={60_000}>
        <Lanzador />
      </ToastProvider>,
    );
    await userEvent.click(boton("Lanzar"));
    await esperarCuentasAtras(1);
    pasarSegundos(40);
    const aviso = screen.getByText("Aviso 1");
    await userEvent.hover(aviso);
    await esperarCuentasAtras(0);
    pasarSegundos(600);
    expect(aviso).toBeInTheDocument();
    await userEvent.unhover(aviso);
    await esperarCuentasAtras(1);
    pasarSegundos(10);
    expect(aviso).toBeInTheDocument();
    pasarSegundos(10);
    expect(aviso).not.toBeInTheDocument();
  });

  it("se pausa con el foco dentro y, al salir, corre lo que quedaba", async () => {
    render(
      <ToastProvider defaultDuration={60_000}>
        <Lanzador />
      </ToastProvider>,
    );
    await lanzarYEntrarConTeclado();
    await esperarCuentasAtras(0);
    pasarSegundos(600);
    const aviso = screen.getByText("Aviso 1");
    await userEvent.tab({ shift: true });
    expect(boton("Siguiente")).toHaveFocus();
    await esperarCuentasAtras(1);
    pasarSegundos(50);
    expect(aviso).toBeInTheDocument();
    pasarSegundos(10);
    expect(aviso).not.toBeInTheDocument();
  });
});

describe("ToastProvider: adónde va el foco al cerrar el toast que lo tenía", () => {
  it("con teclado y sin más toasts, vuelve a donde estaba antes de entrar", async () => {
    render(
      <ToastProvider>
        <Lanzador />
      </ToastProvider>,
    );
    await lanzarYEntrarConTeclado();
    await userEvent.keyboard("{Enter}");
    await esperarToasts(0);
    expect(boton("Siguiente")).toHaveFocus();
  });

  it("con teclado y más toasts, pasa al «Cerrar» del vecino, no a otra × ni a su acción, y al acabar vuelve", async () => {
    render(
      <ToastProvider>
        <Lanzador
          opciones={[
            {},
            { message: <><Chip onRemove={() => {}}>Ana</Chip> <button type="button">Deshacer</button></> },
            {},
          ]}
        />
      </ToastProvider>,
    );
    await lanzarYEntrarConTeclado(3);
    const [, segundo, tercero] = cerrares();
    await userEvent.keyboard("{Enter}");
    await esperarToasts(2);
    expect(segundo).toHaveFocus();
    // En el último, el vecino es el anterior.
    await userEvent.tab();
    expect(tercero).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await esperarToasts(1);
    expect(segundo).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await esperarToasts(0);
    expect(boton("Siguiente")).toHaveFocus();
  });

  it("con teclado, pasa al vecino aunque otro tenga su ayuda a la vista", async () => {
    const deshacer = <Tooltip content="Vuelve a ponerlo"><button type="button">Deshacer</button></Tooltip>;
    render(<ToastProvider><Lanzador opciones={[{}, { message: deshacer }, {}]} /></ToastProvider>);
    await lanzarYEntrarConTeclado(3);
    const [, segundo, tercero] = cerrares();
    await userEvent.keyboard("{Tab}{Tab}{Tab}");
    expect(tercero).toHaveFocus();
    await userEvent.hover(boton("Deshacer"));
    await expect.poll(() => screen.queryByRole("tooltip")).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    await esperarToasts(2);
    expect(segundo).toHaveFocus();
  });

  it("con el puntero, vuelve al campo donde se escribía y la cola sigue corriendo", async () => {
    render(
      <ToastProvider>
        <Lanzador opciones={[{ duration: 60_000 }, { duration: 0 }]} />
      </ToastProvider>,
    );
    const nota = screen.getByRole("textbox", { name: "Nota" });
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(2);
    await userEvent.click(nota);
    await userEvent.keyboard("ho");
    await userEvent.click(cerrares()[1]!);
    await esperarToasts(1);
    expect(nota).toHaveFocus();
    await userEvent.keyboard("la");
    expect(nota).toHaveValue("hola");
    await esperarCuentasAtras(1);
    pasarSegundos(60);
    await esperarToasts(0);
  });

  it("si no había nada enfocado, no salta al sitio de una visita anterior", async () => {
    render(
      <ToastProvider>
        <Lanzador />
      </ToastProvider>,
    );
    await lanzarYEntrarConTeclado();
    await userEvent.click(document.body);
    expect(document.body).toHaveFocus();
    await userEvent.click(cerrares()[0]!);
    await esperarToasts(0);
    expect(document.body).toHaveFocus();
  });

  it("respeta el foco si `onDismiss` lo mueve", async () => {
    render(
      <ToastProvider>
        <Lanzador
          opciones={[
            {
              onDismiss: () => {
                screen.getByRole("textbox", { name: "Nota" }).focus();
              },
            },
            {},
          ]}
        />
      </ToastProvider>,
    );
    await lanzarYEntrarConTeclado(2);
    await userEvent.keyboard("{Enter}");
    await esperarToasts(1);
    expect(screen.getByRole("textbox", { name: "Nota" })).toHaveFocus();
  });

  it("respeta el foco de lo que aparece al cerrar", async () => {
    function ConDetalle() {
      const { toast } = useToast();
      const [detalle, setDetalle] = useState(false);
      return (
        <>
          <button
            type="button"
            onClick={() => {
              toast({
                title: "Aviso",
                onDismiss: () => {
                  setDetalle(true);
                },
              });
            }}
          >
            Lanzar
          </button>
          <button type="button">Siguiente</button>
          {detalle && <input aria-label="Detalle" ref={(n) => n?.focus()} />}
        </>
      );
    }
    render(
      <ToastProvider>
        <ConDetalle />
      </ToastProvider>,
    );
    await lanzarYEntrarConTeclado();
    await userEvent.keyboard("{Enter}");
    await esperarToasts(0);
    expect(screen.getByRole("textbox", { name: "Detalle" })).toHaveFocus();
  });
});

describe("ToastProvider: ningún toast fuera de la ventana", () => {
  afterEach(() => page.viewport(1280, 800));

  const toasts = () => [...document.querySelectorAll(".ig-toast")];
  /** Si está entero en la ventana, sin desplazar nada. */
  const seVe = (el: Element) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight;
  };
  const lanzar = async (cuantos: number) => {
    act(() => { boton("Lanzar").click(); }); // Sin mover el puntero ni el foco.
    await esperarToasts(cuantos);
  };

  it.each(POSICIONES)(
    "%s: a 320 px caben, también con una palabra larga; con sitio, uno corto mide 300 px",
    async (position) => {
      const largo = "informe_trimestral_definitivo_version_final_corregido_2026.pdf";
      render(
        <ToastProvider position={position} defaultDuration={0}>
          <Lanzador opciones={[{}, { variant: "danger", message: largo }]} />
        </ToastProvider>,
      );
      await page.viewport(320, 640);
      await lanzar(2);
      expect(toasts().map(seVe)).toEqual([true, true]);
      const texto = screen.getByText(largo);
      expect(texto.scrollWidth).toBe(texto.clientWidth);

      await userEvent.click(cerrares()[1]!);
      await esperarToasts(1);
      await page.viewport(1280, 800);
      expect(toasts()[0]!.getBoundingClientRect().width).toBe(300);
    },
  );

  it.each(["top-right", "bottom-right"] as const)(
    "%s: si no caben todos, se ve el último que entra, y a los demás se llega con el teclado",
    async (position) => {
      await page.viewport(1280, 400);
      render(
        <ToastProvider position={position} defaultDuration={0}>
          <Lanzador opciones={Array.from({ length: 10 }, () => ({}))} />
        </ToastProvider>,
      );
      await userEvent.click(boton("Lanzar"));
      await esperarToasts(10);
      expect(seVe(toasts().at(-1)!)).toBe(true);

      await userEvent.tab(); // Siguiente
      await userEvent.tab(); // «Cerrar» del primer toast
      expect(cerrares()[0]).toHaveFocus();
      expect(seVe(toasts()[0]!)).toBe(true);

      // Con el foco dentro no se mueve: se está leyendo ese.
      await lanzar(20);
      expect(seVe(toasts()[0]!)).toBe(true);
      await userEvent.tab({ shift: true });
      await lanzar(30);
      expect(seVe(toasts().at(-1)!)).toBe(true);
    },
  );
});

/** Las regiones vivas de esta página, tal como las recibe un lector de pantalla. */
async function regionesVivas(): Promise<string[]> {
  // Los tests corren en un iframe: hay que pedir el árbol del suyo.
  const { frameTree } = await cdp().send("Page.getFrameTree");
  const marco = frameTree.childFrames?.find((f) => f.frame.url === location.href);
  const { nodes } = await cdp().send("Accessibility.getFullAXTree", {
    ...(marco && { frameId: marco.frame.id }),
  });
  return nodes.flatMap((n) => {
    const live = n.properties?.find((p) => p.name === "live");
    return live ? [`${String(n.role?.value)} ${String(live.value.value)}`] : [];
  });
}

it("el lector de pantalla ve la región antes que los toasts, y solo los alert tienen la suya", async () => {
  render(
    <ToastProvider>
      <Lanzador
        opciones={[{ variant: "success" }, { variant: "danger" }, {}]}
      />
    </ToastProvider>,
  );
  expect(await regionesVivas()).toEqual(["generic polite"]);
  await userEvent.click(boton("Lanzar"));
  await esperarToasts(3);
  expect(await regionesVivas()).toEqual(["generic polite", "alert assertive"]);
});

it("un menú y una ayuda que se abren en un toast no se anuncian otra vez", async () => {
  const message = (
    <Menu>
      <MenuTrigger>Opciones</MenuTrigger>
      <MenuContent>
        <Tooltip content="Lo quita del todo"><MenuItem>Borrar</MenuItem></Tooltip>
      </MenuContent>
    </Menu>
  );
  render(<ToastProvider defaultDuration={0}><Lanzador opciones={[{ message }]} /></ToastProvider>);
  await userEvent.click(boton("Lanzar"));
  await esperarToasts(1);
  boton("Opciones").focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => screen.queryByRole("tooltip")).toBeInTheDocument();
  // Cuelgan de la región, y manda el `aria-live` más cercano.
  for (const role of ["menu", "tooltip"]) {
    const el = screen.getByRole(role);
    expect(document.querySelector(".ig-toast-container")).toContainElement(el);
    expect(el.closest("[aria-live]")).toHaveAttribute("aria-live", "off");
  }
});

it.each(["dark", "light"])("tema %s: la «×» se ve en reposo", (tema) => {
  document.documentElement.dataset.theme = tema;
  render(
    <>
      <style>{"* { animation: none !important }"}</style>
      <Toast title="Guardado" onDismiss={() => {}} />
    </>,
  );
  expect(contrasteDelTexto(screen.getByRole("button"))).toBeGreaterThanOrEqual(4.5);
  document.documentElement.removeAttribute("data-theme");
});

describe.each([
  ["mudando el nodo", true],
  ["donde no hay `moveBefore`, como en Safari", false],
])("ToastProvider con un `Dialog` abierto, %s", (_, moveBefore) => {
  beforeEach(() => {
    if (moveBefore) return;
    const { prototype } = Element;
    const original = Object.getOwnPropertyDescriptor(prototype, "moveBefore")!;
    Reflect.deleteProperty(prototype, "moveBefore");
    return () => {
      Object.defineProperty(prototype, "moveBefore", original);
    };
  });

  const region = () => document.querySelector<HTMLElement>(".ig-toast-container")!;
  const aviso = () => screen.getByText("Aviso 1").closest<HTMLElement>(".ig-toast")!;
  const encimaDe = () => region().closest("dialog")?.getAttribute("aria-label") ?? null;

  /** Una ficha que se abre, y dentro lo que le pongas y un botón que la cierra. */
  function Ficha({ children }: { children?: ReactNode }) {
    return (
      <Dialog>
        <DialogTrigger>Abrir</DialogTrigger>
        <DialogContent aria-label="Ficha">
          {children}
          <DialogClose>Listo</DialogClose>
        </DialogContent>
      </Dialog>
    );
  }

  it("salen por encima, se oyen y se pueden pulsar, y el diálogo sigue abierto", async () => {
    render(
      <ToastProvider defaultDuration={0}>
        <Ficha>
          <Lanzador />
        </Ficha>
      </ToastProvider>,
    );
    await userEvent.click(boton("Abrir"));
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    expect(await regionesVivas()).toEqual(["generic polite"]);
    // Si algo lo tapara o lo cortara, los clics no llegarían. Y no son en el fondo, que cierra.
    await userEvent.click(screen.getByText("Aviso 1"));
    await userEvent.click(cerrares()[0]!);
    await esperarToasts(0);
    expect(screen.getByRole("dialog", { name: "Ficha" })).toBeVisible();
  });

  it("los que ya había son los mismos al abrirlo y al cerrarlo, y no entran otra vez", async () => {
    render(
      <ToastProvider defaultDuration={0}>
        <Lanzador />
        <Ficha />
      </ToastProvider>,
    );
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    const antes = aviso();
    await Promise.all(antes.getAnimations().map(({ finished }) => finished));
    const entrando = vi.fn();
    antes.addEventListener("animationstart", entrando);

    await userEvent.click(boton("Abrir"));
    expect(encimaDe()).toBe("Ficha");
    expect(aviso()).toBe(antes);
    await userEvent.click(boton("Listo"));
    expect(encimaDe()).toBeNull();
    expect(aviso()).toBe(antes);
    if (moveBefore) expect(entrando).not.toHaveBeenCalled();
  });

  it("con un diálogo encima de otro, van en el de arriba, y vuelven al de abajo", async () => {
    function Borrar() {
      const [abierto, setAbierto] = useState(false);
      return (
        <>
          <button type="button" onClick={() => { setAbierto(true); }}>
            Borrar
          </button>
          <AlertDialog open={abierto} onOpenChange={setAbierto}>
            <AlertDialogContent aria-label="¿Borrar?">
              <Lanzador />
              <AlertDialogClose>No</AlertDialogClose>
            </AlertDialogContent>
          </AlertDialog>
        </>
      );
    }
    render(
      <ToastProvider defaultDuration={0}>
        <Ficha>
          <Borrar />
        </Ficha>
      </ToastProvider>,
    );
    await userEvent.click(boton("Abrir"));
    await userEvent.click(boton("Borrar"));
    expect(encimaDe()).toBe("¿Borrar?");
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    await userEvent.click(boton("No"));
    expect(encimaDe()).toBe("Ficha");
    await userEvent.click(cerrares()[0]!);
    await esperarToasts(0);
  });

  it("el botón de un toast que abre un diálogo recupera el foco al cerrarlo", async () => {
    function App() {
      const [abierto, setAbierto] = useState(false);
      return (
        <>
          <Lanzador
            opciones={[
              { message: <button type="button" onClick={() => { setAbierto(true); }}>Ver</button> },
            ]}
          />
          <Dialog open={abierto} onOpenChange={setAbierto}>
            <DialogContent aria-label="Ficha">
              <DialogClose />
            </DialogContent>
          </Dialog>
        </>
      );
    }
    render(
      <ToastProvider>
        <App />
      </ToastProvider>,
    );
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    // Con el puntero encima y el foco dentro, se para; en el diálogo, corre.
    await userEvent.click(boton("Ver"));
    expect(encimaDe()).toBe("Ficha");
    await userEvent.hover(screen.getByRole("dialog"));
    await esperarCuentasAtras(1);
    await userEvent.keyboard("{Escape}");
    await expect.poll(encimaDe).toBeNull();
    expect(boton("Ver")).toHaveFocus();
    await esperarCuentasAtras(0);
  });

  // Los toasts se mudan al diálogo de encima, y ese lo llevan ellos.
  const conDetalle = (
    <Lanzador
      opciones={[
        {
          message: (
            <Dialog>
              <DialogTrigger>Ver</DialogTrigger>
              <DialogContent aria-label="Detalle"><DialogClose>Vale</DialogClose></DialogContent>
            </Dialog>
          ),
        },
      ]}
    />
  );

  it.each<[string, ficha: string | null, en: (dentro: ReactNode) => ReactNode]>([
    ["en la página", null, (dentro) => dentro],
    [
      "encima de otro",
      "Ficha",
      (dentro) => (
        <Dialog defaultOpen><DialogContent aria-label="Ficha">{dentro}</DialogContent></Dialog>
      ),
    ],
  ])("un diálogo que está en un toast se abre %s, y al cerrarlo todo sigue donde estaba", async (_, ficha, en) => {
    render(<ToastProvider defaultDuration={0}>{en(conDetalle)}</ToastProvider>);
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    await Promise.all(aviso().getAnimations().map(({ finished }) => finished));
    const suFondo = async () => (await fotografiar(aviso()))(20, 4);
    const antes = await suFondo();
    await userEvent.click(boton("Ver"));
    expect(encimaDe()).toBe(ficha);
    // El toast queda detrás, atenuado como todo lo demás.
    await expect.poll(suFondo).not.toEqual(antes);
    await userEvent.click(boton("Vale"));
    expect(screen.queryByRole("dialog", { name: "Detalle" })).not.toBeInTheDocument();
    expect(boton("Ver")).toHaveFocus();
    await userEvent.click(cerrares()[0]!);
    await esperarToasts(0);
  });

  it("y si mientras tanto se cierra el que llevaba los toasts, se queda", async () => {
    const app = (abierta: boolean) => (
      <ToastProvider defaultDuration={0}>
        <Dialog open={abierta}><DialogContent aria-label="Ficha">{conDetalle}</DialogContent></Dialog>
      </ToastProvider>
    );
    const { rerender } = render(app(true));
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    await userEvent.click(boton("Ver"));
    rerender(app(false));
    expect(encimaDe()).toBeNull();
    await userEvent.click(boton("Vale"));
    await userEvent.click(cerrares()[0]!);
    await esperarToasts(0);
  });

  it("un menú abierto en un toast sigue encima de él al abrirse y al cerrarse un diálogo", async () => {
    const message = (
      <div style={{ paddingBottom: 100 }}>
        <Menu>
          <MenuTrigger>Opciones</MenuTrigger>
          <MenuContent><MenuItem>Archivar</MenuItem></MenuContent>
        </Menu>
      </div>
    );
    const app = (abierta: boolean) => (
      <ToastProvider defaultDuration={0}>
        <Lanzador opciones={[{ message }]} />
        <Dialog open={abierta}><DialogContent aria-label="Ficha" /></Dialog>
      </ToastProvider>
    );
    const { rerender } = render(app(false));
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    await userEvent.click(boton("Opciones"));
    for (const abierta of [true, false]) {
      rerender(app(abierta));
      expect(encimaDe()).toBe(abierta ? "Ficha" : null);
      await expect.poll(() => {
        const { left, top } = screen.getByRole("menuitem").getBoundingClientRect();
        return document.elementFromPoint(left + 5, top + 5)?.textContent;
      }).toBe("Archivar");
    }
  });

  it("si el diálogo desaparece de golpe, los toasts se quedan", async () => {
    const app = (conFicha: boolean) => (
      <ToastProvider defaultDuration={0}>
        {conFicha && (
          <Dialog defaultOpen>
            <DialogContent aria-label="Ficha">
              <Lanzador />
            </DialogContent>
          </Dialog>
        )}
      </ToastProvider>
    );
    const { rerender, unmount } = render(app(true));
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    rerender(app(false));
    expect(encimaDe()).toBeNull();
    expect(region().parentElement).not.toHaveAttribute("popover");
    await userEvent.click(cerrares()[0]!);
    await esperarToasts(0);
    unmount();
    expect(document.querySelector(".ig-toast-container")).toBeNull();
  });
});

describe("ToastProvider: el aspecto encima de un `Dialog`", () => {
  // El navegador deja seleccionar el texto de un diálogo aunque el de la página no se pueda, y
  // `overlay` dice que está en la capa de arriba.
  const aparte = new Set(["user-select", "overlay"]);
  const estilosDe = (el: Element) => {
    const estilo = getComputedStyle(el);
    return Object.fromEntries(
      [...estilo].filter((p) => !aparte.has(p)).map((p) => [p, estilo.getPropertyValue(p)]),
    );
  };
  const aspecto = () => {
    const region = document.querySelector(".ig-toast-container")!;
    const { backgroundColor, borderWidth } = getComputedStyle(region);
    const toast = document.querySelector(".ig-toast")!;
    return {
      region: { backgroundColor, borderWidth },
      sitio: [region, toast].map((el) => el.getBoundingClientRect().toJSON() as object),
      toast: [toast, ...toast.querySelectorAll("*")].map(estilosDe),
    };
  };

  it("es el de siempre, y el diálogo no los recorta, ni los atenúa, ni los para mientras carga", async () => {
    const app = (abierto: boolean, position?: ToastPosition) => (
      <ToastProvider defaultDuration={0} position={position}>
        <style>{"*, ::before, ::after { animation: none !important; transition: none !important }"}</style>
        <Lanzador opciones={[{ variant: "success", message: "Ya está" }]} />
        <Dialog open={abierto}>
          <DialogContent
            aria-label="Ficha"
            loading
            style={{ textAlign: "center", color: "red", transform: "translateX(2rem)", overflow: "hidden" }}
          />
        </Dialog>
      </ToastProvider>
    );
    const { rerender } = render(app(false));
    await userEvent.click(boton("Lanzar"));
    await esperarToasts(1);
    const region = document.querySelector<HTMLElement>(".ig-toast-container")!;
    const nodo = region.parentElement!;
    const enLaPagina = nodo.cloneNode();
    for (const position of POSICIONES) {
      rerender(app(false, position));
      expect(nodo.cloneNode()).toEqual(enLaPagina);
      const antes = aspecto();
      rerender(app(true, position));
      expect(document.querySelector("dialog > :popover-open > .ig-toast-container")).toBeInTheDocument();
      expect(aspecto(), position).toEqual(antes);
      // La coloca él, y no el diálogo con su `transform`.
      expect(region.offsetParent).toBe(nodo);
    }
    await userEvent.click(cerrares()[0]!);
    await esperarToasts(0);
  });

  it("y sin React, con el contenedor en la capa de arriba, también", () => {
    render(
      <>
        <style>{"* { animation: none !important } ::backdrop { background: red }"}</style>
        <div className="ig-toast-container ig-toast-container-top-right">
          <div className="ig-toast"><div className="ig-toast-content">Ya está</div></div>
        </div>
      </>,
    );
    const antes = aspecto();
    const region = document.querySelector<HTMLElement>(".ig-toast-container")!;
    region.popover = "manual";
    region.showPopover();
    expect(aspecto()).toEqual(antes);
    expect(getComputedStyle(region, "::backdrop").display).toBe("none");
  });

  it("también con el `ToastProvider` dentro de un diálogo que carga", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-label="Ficha" loading>
          <ToastProvider defaultDuration={0}>
            <Avisa />
          </ToastProvider>
        </DialogContent>
      </Dialog>,
    );
    await esperarToasts(1);
    await userEvent.click(cerrares()[0]!);
    await esperarToasts(0);
  });

  it("con un `container` tuyo, no se mueven de ahí", async () => {
    function App() {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <>
          <div ref={ref} data-testid="sitio" />
          <ToastProvider container={ref} defaultDuration={0}>
            <Avisa />
            <Dialog defaultOpen>
              <DialogContent aria-label="Ficha" />
            </Dialog>
          </ToastProvider>
        </>
      );
    }
    render(<App />);
    await esperarToasts(1);
    const region = document.querySelector(".ig-toast-container");
    expect(region?.parentElement).toBe(screen.getByTestId("sitio"));
    expect(document.querySelector("[popover]")).not.toBeInTheDocument();
  });
});
