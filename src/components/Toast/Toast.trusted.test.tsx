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
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { cdp, page, userEvent } from "vitest/browser";
import { Dialog, DialogContent } from "@/components/Dialog";
import { contrasteDelTexto } from "@/test/colores";
import { Toast } from "./Toast";
import { ToastProvider } from "./ToastProvider";
import { useToast, type ToastOptions } from "./ToastContext";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
});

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

  it("con teclado y más toasts, pasa al «Cerrar» del vecino, no a su acción, y al acabar vuelve", async () => {
    render(
      <ToastProvider>
        <Lanzador
          opciones={[
            {},
            { message: <button type="button">Deshacer</button> },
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

  it.each(["top-right", "top-left", "bottom-right", "bottom-left", "top-center", "bottom-center"] as const)(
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

it("con un `Dialog` abierto y la ref de `DialogContent` en `container`, sale por encima", async () => {
  function Ficha() {
    const dialogRef = useRef<HTMLDialogElement>(null);
    return (
      <Dialog defaultOpen>
        <DialogContent ref={dialogRef} aria-label="Ficha">
          <ToastProvider container={dialogRef} defaultDuration={0}>
            <Lanzador />
          </ToastProvider>
        </DialogContent>
      </Dialog>
    );
  }
  render(<Ficha />);
  await userEvent.click(boton("Lanzar"));
  await esperarToasts(1);
  // Si algo lo tapara o lo cortara, el clic no llegaría.
  await userEvent.click(cerrares()[0]!);
  await esperarToasts(0);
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
