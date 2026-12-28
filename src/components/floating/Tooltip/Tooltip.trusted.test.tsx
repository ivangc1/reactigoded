/**
 * Tooltip con puntero y teclado reales (WCAG 1.4.13, contenido al pasar el
 * puntero o al recibir el foco): el puntero puede ir del botón a la burbuja sin
 * que se cierre, la burbuja aguanta mientras siga encima el puntero o el botón
 * tenga el foco, y Escape la quita sin mover ninguno de los dos.
 *
 * Es cosa de geometría y de a qué elemento le toca el puntero: happy-dom no
 * calcula cajas ni aplica `inert`, y un evento sintético llega a la burbuja
 * aunque el puntero no pueda.
 */
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { page, userEvent } from "vitest/browser";
import { Dialog, DialogContent, DialogTrigger } from "@/components/Dialog";
import { arbolDe } from "@/test/accesibilidad";
import { apilar, contraste, contrasteDelTexto, delSistema, pintado } from "@/test/colores";
import { trozos } from "@/test/trozos";
import { Tooltip } from "./Tooltip";

function Ejemplo({ content }: { content: ReactNode }) {
  return (
    <div style={{ padding: 120 }}>
      <Tooltip content={content}>
        <button type="button">Eliminar</button>
      </Tooltip>
      <button type="button">Otro</button>
    </div>
  );
}

/** Un componente tuyo que a veces no pinta su botón. */
function Eliminar({ esta, ...props }: ComponentProps<"button"> & { esta: boolean }) {
  return esta && <button type="button" {...props}>Eliminar</button>;
}

const boton = (name: string) => screen.getByRole("button", { name });
const burbuja = () => document.querySelector<HTMLElement>(".ig-tooltip");

/** La burbuja, ya colocada encima del botón «Eliminar». */
async function burbujaColocada(): Promise<HTMLElement> {
  await waitFor(() => {
    const abajo = boton("Eliminar").getBoundingClientRect().top - 8;
    // Va en un píxel entero, y el botón puede no estarlo.
    expect(Math.abs((burbuja()?.getBoundingClientRect().bottom ?? NaN) - abajo)).toBeLessThan(1);
  });
  return burbuja()!;
}

const centro = (el: Element) => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

/** Lleva el puntero a un punto de la ventana, haya lo que haya ahí. */
async function apuntar({ x, y }: { x: number; y: number }): Promise<void> {
  const { left, top } = document.body.getBoundingClientRect();
  await userEvent.hover(document.body, {
    position: { x: x - left, y: y - top },
    force: true,
  });
}
const FUERA = { x: 5, y: 5 };

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("Tooltip: contenido al pasar el puntero o al recibir el foco", () => {
  it("el puntero pasa del botón a la burbuja, sin prisa, y no se cierra hasta que sale de ella", async () => {
    render(<Ejemplo content="Borra el archivo sin pasar por la papelera" />);
    await userEvent.hover(boton("Eliminar"));
    const globo = await burbujaColocada();
    const { x, y } = centro(boton("Eliminar"));

    // Los 8 px que hay entre los dos.
    await apuntar({ x, y: boton("Eliminar").getBoundingClientRect().top - 4 });
    await pausa(100);
    expect(burbuja()).toBe(globo);

    await apuntar({ x, y: centro(globo).y });
    expect(document.elementFromPoint(x, centro(globo).y)).toBe(globo);
    await pausa(100);
    expect(burbuja()).toBe(globo);

    // Y de vuelta al botón.
    await apuntar({ x, y });
    expect(burbuja()).toBe(globo);
    await apuntar({ x, y: centro(globo).y });
    await apuntar(FUERA);
    await expect.poll(burbuja).toBeNull();
  });

  it("sin nada que decir no sale, ni después, cuando ya lo hay y el puntero se ha ido", async () => {
    const { rerender } = render(<Ejemplo content={false} />);
    const sigueSinSalir = async () => {
      await pausa(100);
      expect(burbuja()).toBeNull();
    };
    await userEvent.hover(boton("Eliminar"));
    await sigueSinSalir();
    await apuntar(FUERA);
    rerender(<Ejemplo content="Falta el nombre" />);
    await sigueSinSalir();

    // Y si se queda sin nada mientras se ve, igual.
    await userEvent.hover(boton("Eliminar"));
    await burbujaColocada();
    rerender(<Ejemplo content={<></>} />);
    expect(burbuja()).toBeNull();
    await apuntar(FUERA);
    rerender(<Ejemplo content="Falta el nombre" />);
    await sigueSinSalir();
  });

  it.each([
    ["el puntero", () => userEvent.hover(boton("Eliminar"))],
    ["el foco", () => userEvent.tab()],
  ])("si React quita su botón, abierta con %s, se va con él y no vuelve sola", async (_, abre) => {
    const app = (esta: boolean) => (
      <div style={{ padding: 120 }}>
        <Tooltip content="Borra el archivo sin pasar por la papelera"><Eliminar esta={esta} /></Tooltip>
      </div>
    );
    const { rerender } = render(app(true));
    await apuntar(FUERA);
    await abre();
    await burbujaColocada();
    rerender(app(false));
    expect(burbuja()).toBeNull();
    await apuntar(FUERA);
    rerender(app(true));
    await pausa(100);
    expect(burbuja()).toBeNull();
  });

  it("Escape la quita con el puntero encima", async () => {
    render(<Ejemplo content="Borra el archivo sin pasar por la papelera" />);
    await userEvent.hover(boton("Eliminar"));
    await apuntar(centro(await burbujaColocada()));
    expect(burbuja()).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect.poll(burbuja).toBeNull();
  });

  it("con el foco en el botón, sigue aunque el puntero pase por encima y se vaya", async () => {
    render(<Ejemplo content="Borra el archivo sin pasar por la papelera" />);
    await apuntar(FUERA);
    await userEvent.tab();
    expect(boton("Eliminar")).toHaveFocus();
    const globo = await burbujaColocada();
    await apuntar(centro(boton("Eliminar")));
    await apuntar(FUERA);
    await pausa(100);
    expect(burbuja()).toBe(globo);
    await userEvent.tab();
    await expect.poll(burbuja).toBeNull();
  });

  // El nodo del que cuelga es un `<div>` más de `body`, y contaba en su `gap`: el botón se iba de
  // debajo del puntero, y la ayuda se cerraba.
  it("con `body` en rejilla, sale sin mover lo demás", async () => {
    render(
      <>
        <style>{"body { display: grid; gap: 80px; align-content: center; height: 100vh }"}</style>
        <Ejemplo content="Borra el archivo sin pasar por la papelera" />
      </>,
    );
    const { top } = boton("Eliminar").getBoundingClientRect();
    await userEvent.hover(boton("Eliminar"));
    const globo = await burbujaColocada();
    await pausa(100);
    expect(burbuja()).toBe(globo);
    expect(boton("Eliminar").getBoundingClientRect().top).toBe(top);
  });

  it("su contenido sigue sin recibir el foco ni el puntero", async () => {
    render(
      <Ejemplo
        content={
          <>
            Ver <button type="button">ayuda</button>
          </>
        }
      />,
    );
    await userEvent.tab();
    const globo = await burbujaColocada();
    const { x, y } = centro(globo.querySelector("button")!);
    expect(document.elementFromPoint(x, y)).toBe(globo);
    expect(globo).not.toHaveAttribute("tabindex");
    await userEvent.tab();
    expect(boton("Otro")).toHaveFocus();
  });
});

describe("en un móvil", () => {
  beforeEach(() => page.viewport(320, 480));
  afterEach(() => page.viewport(1280, 800));

  it.each([
    ["una frase", "Se borra para siempre, con todos sus comentarios y sin pasar por la papelera"],
    ["una palabra larga", "https://ejemplo.es/proyectos/boreal/informes/trimestrales/2026/tercero"],
  ])("%s cabe entera, en varias líneas", async (_, content) => {
    render(<Ejemplo content={content} />);
    await userEvent.tab();
    const globo = await burbujaColocada();
    const { left, right } = globo.getBoundingClientRect();
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(document.documentElement.clientWidth);
    expect(globo.scrollWidth).toBeLessThanOrEqual(globo.clientWidth);
  });
});

it("en una fila, un atajo de teclas no se parte para hacerle sitio al texto", async () => {
  const fila = <span style={{ display: "flex", gap: 8 }}>{"Se borra para siempre. ".repeat(4)}<kbd>Intro</kbd></span>;
  render(<Ejemplo content={fila} />);
  await userEvent.tab();
  const globo = await burbujaColocada();
  expect(trozos(globo.querySelector("kbd")!.firstChild as Text).palabras).toEqual([1]);
});

it("cerrada, la ayuda no se lee suelta detrás del botón, ni se copia con él", async () => {
  const { container } = render(<Ejemplo content="Se borra para siempre" />);
  const arbol = await arbolDe(container);
  expect(arbol.filter((nodo) => !nodo.startsWith("generic"))).toEqual([
    'button "Eliminar" focusable describedby',
    'button "Otro" focusable',
  ]);
  const seleccion = getSelection()!;
  seleccion.selectAllChildren(container);
  expect(seleccion.toString()).not.toContain("Se borra");
});

it("aparece en su sitio: su animación se suma a la posición, no la sustituye", async () => {
  render(
    <>
      {/* Parada a la mitad. */}
      <style>
        {".ig-tooltip { animation-play-state: paused !important; animation-delay: -75ms !important }"}
      </style>
      <Ejemplo content="Borra el archivo sin pasar por la papelera" />
    </>,
  );
  await userEvent.hover(boton("Eliminar"));
  await waitFor(() => {
    const globo = burbuja()!;
    const { left, right, top } = boton("Eliminar").getBoundingClientRect();
    expect(Math.abs(centro(globo).x - (left + right) / 2)).toBeLessThan(1);
    // Todavía sube los 2 px del final: va por los 7 de 8.
    const hueco = top - globo.getBoundingClientRect().bottom;
    expect(Math.abs(hueco - 7)).toBeLessThan(1);
    expect(Number(getComputedStyle(globo).opacity)).toBeLessThan(1);
  });
});

// Colgada de `body`, la burbuja queda detrás del diálogo; y sin subir a la capa de arriba, el
// diálogo la recorta.
it("dentro de un Dialog más estrecho que ella se ve entera, también mientras aparece", async () => {
  render(
    <>
      {/* Parado a la mitad. */}
      <style>
        {".ig-dialog { animation-play-state: paused !important; animation-delay: -100ms !important }"}
      </style>
      <Dialog>
        <DialogTrigger>Abrir</DialogTrigger>
        <DialogContent style={{ width: 120 }} aria-label="Ficha">
          <Tooltip content="Borra el archivo sin pasar por la papelera">
            <button type="button">Eliminar</button>
          </Tooltip>
        </DialogContent>
      </Dialog>
    </>,
  );
  boton("Abrir").focus();
  // El diálogo da el foco a su primer botón, y con él sale la burbuja.
  await userEvent.keyboard("{Enter}");
  const globo = await burbujaColocada();
  const { left, right, top, bottom } = globo.getBoundingClientRect();
  const dialogo = screen.getByRole("dialog").getBoundingClientRect();
  expect(left).toBeLessThan(dialogo.left);
  expect(right).toBeGreaterThan(dialogo.right);
  const alto = (top + bottom) / 2;
  expect(document.elementFromPoint(left + 4, alto)).toBe(globo);
  expect(document.elementFromPoint(right - 4, alto)).toBe(globo);
});

describe("Tooltip: en cada variante se lee el texto, y se ve dónde acaba la burbuja", () => {
  afterEach(() => {
    delete document.documentElement.dataset["theme"];
  });

  it.each(["dark", "light"])("tema %s", async (tema) => {
    document.documentElement.dataset["theme"] = tema;
    const textos: Record<string, number> = {};
    const bordes: Record<string, number> = {};
    for (const variant of ["neutral", "brand", "secondary", "success", "warning", "danger", "info"] as const) {
      const { unmount } = render(
        <Tooltip content="Se borra para siempre" variant={variant}>
          <button type="button">Eliminar</button>
        </Tooltip>,
      );
      await userEvent.tab();
      await waitFor(() => {
        expect(burbuja()).toBeInTheDocument();
      });
      await Promise.all(burbuja()!.getAnimations().map((a) => a.finished));
      textos[variant] = contrasteDelTexto(burbuja()!);
      const { borderTopColor, borderTopWidth } = getComputedStyle(burbuja()!);
      const borde = pintado(burbuja()!, borderTopWidth === "0px" ? [] : [borderTopColor]);
      bordes[variant] = Math.min(
        ...["base", "surface", "elevated", "muted", "sunken"].map((fondo) =>
          contraste(borde, apilar([delSistema(`var(--ig-bg-${fondo})`)])),
        ),
      );
      unmount();
    }
    expect(Object.entries(textos).filter(([, ratio]) => ratio < 4.5)).toEqual([]);
    expect(Object.entries(bordes).filter(([, ratio]) => ratio < 3)).toEqual([]);
    expect(Object.keys(textos)).toHaveLength(7);
  });
});
