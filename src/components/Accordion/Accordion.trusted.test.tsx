/**
 * Accordion con teclado y puntero reales, su CSS y el árbol de accesibilidad de
 * Chromium.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { arbolDe } from "@/test/accesibilidad";
import { contrasteDelTexto, delSistema } from "@/test/colores";
import { conReset } from "@/test/reset";
import {
  Accordion,
  AccordionContent,
  AccordionTrigger,
  AccordionItem,
  type AccordionProps,
} from "./index";

const boton = (name: string) => screen.getByRole("button", { name });

function Preguntas(props: AccordionProps) {
  return (
    <Accordion {...props}>
      {["Envío", "Pago", "Datos"].map((titulo) => (
        <AccordionItem key={titulo} value={titulo}>
          <AccordionTrigger>{titulo}</AccordionTrigger>
          <AccordionContent>{`Texto de ${titulo}`}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

describe("Accordion: la cabecera abierta que no se puede cerrar", () => {
  it("lo dice al lector de pantalla y con el cursor, y las demás no", async () => {
    render(<Preguntas defaultValue="Envío" collapsible={false} />);
    expect(await arbolDe(boton("Envío"))).toEqual([
      'button "Envío" disabled focusable expanded controls',
    ]);
    expect(await arbolDe(boton("Pago"))).toEqual(['button "Pago" focusable']);
    expect(getComputedStyle(boton("Envío")).cursor).toBe("default");
    expect(getComputedStyle(boton("Pago")).cursor).toBe("pointer");
  });

  it("recibe el foco con Tab y con las flechas, y pulsarla no hace nada", async () => {
    const onValueChange = vi.fn();
    render(<Preguntas defaultValue="Envío" collapsible={false} onValueChange={onValueChange} />);
    await userEvent.tab();
    expect(boton("Envío")).toHaveFocus();
    await userEvent.keyboard("{Enter} ");
    // Sin `force`, Playwright espera a que deje de estar deshabilitada.
    await userEvent.click(boton("Envío"), { force: true });
    expect(screen.getByText("Texto de Envío")).toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();

    await userEvent.keyboard("{ArrowDown}");
    expect(boton("Pago")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(boton("Envío")).toHaveFocus();
    await userEvent.keyboard("{End}{Home}");
    expect(boton("Envío")).toHaveFocus();
  });
});

it("una cabecera cerrada con aria-disabled se ve apagada, también con el puntero encima, y su foco no", async () => {
  render(
    <>
      <style>{"* { transition: none !important }"}</style>
      <Accordion>
        <AccordionItem value="Pago">
          <AccordionTrigger aria-disabled>Pago</AccordionTrigger>
        </AccordionItem>
      </Accordion>
    </>,
  );
  const aspecto = () => {
    const { backgroundColor, color, cursor, opacity } = getComputedStyle(boton("Pago"));
    return { backgroundColor, color, cursor, opacity };
  };
  const apagada = {
    backgroundColor: delSistema("var(--ig-bg-surface)"),
    color: delSistema("var(--ig-text-disabled)"),
    cursor: "not-allowed",
    opacity: "1",
  };
  expect(aspecto()).toEqual(apagada);
  await userEvent.hover(boton("Pago"), { force: true });
  expect(boton("Pago").matches(":hover")).toBe(true);
  expect(aspecto()).toEqual(apagada);
  expect(contrasteDelTexto(boton("Pago"))).toBeGreaterThanOrEqual(3);
});

it("las flechas, Inicio y Fin se saltan las cabeceras que esconde tu CSS", async () => {
  render(
    <>
      <style>{".oculta { display: none }"}</style>
      <Accordion>
        {["Cesta", "Envío", "Datos", "Pago", "Dudas"].map((titulo, i) => (
          <AccordionItem key={titulo} value={titulo} className={i % 2 === 0 ? "oculta" : undefined}>
            <AccordionTrigger>{titulo}</AccordionTrigger>
          </AccordionItem>
        ))}
      </Accordion>
    </>,
  );
  boton("Envío").focus();
  for (const [tecla, destino] of [["ArrowDown", "Pago"], ["ArrowDown", "Envío"], ["ArrowUp", "Pago"], ["Home", "Envío"], ["End", "Pago"]] as const) {
    await userEvent.keyboard(`{${tecla}}`);
    expect(boton(destino)).toHaveFocus();
  }
});

describe("Accordion: las cabeceras son encabezados", () => {
  afterEach(() => {
    conReset(true);
  });

  it("el lector de pantalla recibe un encabezado de su nivel con el botón dentro", async () => {
    render(<Preguntas headingLevel={2} />);
    expect(await arbolDe(screen.getByRole("heading", { name: "Pago" }))).toEqual([
      'heading "Pago" level=2',
      'button "Pago" focusable',
    ]);
  });

  /** Sitio, tamaño y letra de cada cabecera y de cada panel abierto. */
  function aspecto(testId: string) {
    const raiz = screen.getByTestId(testId);
    const { x, y } = raiz.getBoundingClientRect();
    return [raiz, ...raiz.querySelectorAll(".ig-accordion-trigger, .ig-accordion-content")].map(
      (el) => {
        const caja = el.getBoundingClientRect();
        const { font, letterSpacing, color, textAlign } = getComputedStyle(el);
        return {
          caja: [caja.x - x, caja.y - y, caja.width, caja.height],
          letra: [font, letterSpacing, color, textAlign],
        };
      },
    );
  }

  it.each([
    ["con reset.css", true, ""],
    ["sin reset.css", false, ""],
    [
      "con el reset de Bootstrap, donde el botón hereda la letra",
      false,
      "h1, h3, h6 { font-weight: 500; line-height: 1.2 } button { font: inherit }",
    ],
  ])("el encabezado no cambia el aspecto en nada, %s", (_, reset, otroReset) => {
    conReset(reset);
    render(
      <>
        <style>{otroReset}</style>
        <Preguntas data-testid="suelto" headingLevel={null} defaultValue="Pago" />
        <Preguntas data-testid="h1" headingLevel={1} defaultValue="Pago" />
        <Preguntas data-testid="h3" defaultValue="Pago" />
        <Preguntas data-testid="h6" headingLevel={6} defaultValue="Pago" />
      </>,
    );
    expect(aspecto("suelto")).toHaveLength(5);
    for (const nivel of ["h1", "h3", "h6"]) expect(aspecto(nivel)).toEqual(aspecto("suelto"));
  });

  it("tampoco si el item es una fila flex del consumer: el botón la sigue llenando", () => {
    const fila = { style: { display: "flex", width: 400 } };
    render(
      <>
        {([null, 3] as const).map((nivel) => (
          <Accordion key={nivel} headingLevel={nivel}>
            <AccordionItem value="Uno" {...fila}>
              <AccordionTrigger>Uno</AccordionTrigger>
            </AccordionItem>
          </Accordion>
        ))}
      </>,
    );
    const anchos = screen.getAllByRole("button").map((b) => b.getBoundingClientRect().width);
    expect(anchos).toEqual([400, 400]);
  });
});

describe("Accordion: un acordeón dentro del panel de otro", () => {
  it("las flechas de cada uno recorren solo sus cabeceras", async () => {
    render(
      <Accordion defaultValue="Uno">
        <AccordionItem value="Uno">
          <AccordionTrigger>Uno</AccordionTrigger>
          <AccordionContent>
            <Preguntas defaultValue="Envío" />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="Dos">
          <AccordionTrigger>Dos</AccordionTrigger>
          <AccordionContent>Texto de Dos</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    boton("Uno").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(boton("Dos")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(boton("Uno")).toHaveFocus();

    boton("Datos").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(boton("Envío")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(boton("Datos")).toHaveFocus();
  });
});

it("una palabra que no cabe se parte, sin sacar la flecha", () => {
  render(
    <Accordion style={{ width: 200 }}>
      <AccordionItem value="largo">
        <AccordionTrigger>Desoxirribonucleotidiltransferasas</AccordionTrigger>
      </AccordionItem>
    </Accordion>,
  );
  const cabecera = screen.getByRole("button");
  expect(cabecera.scrollWidth).toBe(cabecera.clientWidth);
});

it("dentro de otro abierto, lo cerrado se ve cerrado", () => {
  const dentro = (
    <Accordion defaultValue="Abierto">
      {["Abierto", "Cerrado"].map((titulo) => (
        <AccordionItem key={titulo} value={titulo}>
          <AccordionTrigger>{titulo}</AccordionTrigger>
          <AccordionContent keepMounted>{`Texto de ${titulo}`}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
  render(
    <>
      <style>{"* { animation: none !important; transition: none !important }"}</style>
      <Accordion defaultValue="Fuera">
        <AccordionItem value="Fuera">
          <AccordionTrigger>Fuera</AccordionTrigger>
          <AccordionContent>{dentro}</AccordionContent>
        </AccordionItem>
      </Accordion>
    </>,
  );
  const flecha = (nombre: string) => getComputedStyle(boton(nombre).querySelector(".ig-accordion-icon")!).transform;
  expect(screen.getByText("Texto de Abierto")).toBeVisible();
  expect(flecha("Abierto")).toBe("matrix(-1, 0, 0, -1, 0, 0)");
  expect(screen.getByText("Texto de Cerrado")).not.toBeVisible();
  expect(flecha("Cerrado")).toBe("none");
});
