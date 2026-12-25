import type { CSSProperties, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { page, userEvent } from "vitest/browser";
import { delSistema } from "@/test/colores";
import { fotografiar } from "@/test/foto";
import { letraDelNavegador } from "@/test/letra";
import { trozos } from "@/test/trozos";
import { Step, Stepper } from "./index";

afterEach(async () => {
  await page.viewport(1280, 800);
  await letraDelNavegador(16);
});

const caja = (el: Element) => el.getBoundingClientRect();
/** Una mitad de la línea, en la página: la que sale del círculo de un paso o la que le llega. */
const linea = (paso: Element, mitad: "::before" | "::after") => {
  const { left, right, top, height, backgroundColor } = getComputedStyle(paso, mitad);
  const li = caja(paso);
  return {
    desde: li.left + parseFloat(left),
    hasta: li.right - parseFloat(right),
    centro: li.top + parseFloat(top) + parseFloat(height) / 2,
    color: backgroundColor,
  };
};

const ETIQUETAS = ["Datos", "Dirección", "Envío", "Pago", "Confirmación"];
const pasosDe = (etiquetas: ReactNode[]) => etiquetas.map((texto, i) => <Step key={i}>{texto}</Step>);
/** Las etiquetas que no salen enteras. */
const partidas = (etiquetas: string[]) =>
  etiquetas.filter((texto) => trozos(screen.getByText(texto).firstChild as Text).palabras.some((n) => n > 1));
/** La lista, en su sitio, y los pasos, en la lista. */
const cabe = () => {
  const lista = screen.getByRole("list");
  for (const el of [lista.parentElement!, lista]) expect(el.scrollWidth).toBe(el.clientWidth);
};

it.each([
  ["en columnas iguales", 1280, "2rem"],
  ["con otro círculo", 1280, "3rem"],
  ["en un móvil, con columnas distintas", 360, "2rem"],
])("con etiquetas, la línea va de círculo a círculo: %s", async (_caso, ventana, ancho) => {
  await page.viewport(ventana, 800);
  render(
    <Stepper active={1} style={{ "--ig-stepper-dot-size": ancho } as CSSProperties}>
      {pasosDe(ETIQUETAS)}
    </Stepper>,
  );
  const pasos = screen.getAllByRole("listitem");
  const circulos = screen.getAllByRole("img").map(caja);
  circulos.slice(0, -1).forEach((circulo, i) => {
    const sale = linea(pasos[i]!, "::before");
    const llega = linea(pasos[i + 1]!, "::after");
    expect(sale.desde).toBeCloseTo(circulo.right, 0);
    expect(sale.hasta).toBeCloseTo(llega.desde, 1);
    expect(llega.hasta).toBeCloseTo(circulos[i + 1]!.left, 0);
    for (const { centro } of [sale, llega]) expect(centro).toBeCloseTo(circulo.top + circulo.height / 2, 0);
  });
});

it("las dos mitades de una línea son del mismo color, aunque un paso lleve otro", () => {
  render(
    <Stepper active={2} className="ig-tone-brand">
      <Step>Datos</Step>
      <Step className="ig-tone-warning">Envío</Step>
      <Step className="ig-tone-danger">Pago</Step>
      <Step>Confirmación</Step>
    </Stepper>,
  );
  const pasos = screen.getAllByRole("listitem");
  const lineas = [0, 1, 2].map((i) => [linea(pasos[i]!, "::before").color, linea(pasos[i + 1]!, "::after").color]);
  const [hecha, pendiente] = [delSistema("var(--ig-brand)"), delSistema("var(--ig-border-default)")];
  expect(lineas).toEqual([[hecha, hecha], [hecha, hecha], [pendiente, pendiente]]);
});

it.each([
  ["con etiquetas", ["Datos", "Envío", "Pago"]],
  ["sin ellas", [undefined, undefined, undefined]],
])("el fondo de un paso no tapa la línea, ni ella el halo del actual: %s", async (_caso, etiquetas) => {
  render(
    <Stepper active={1} style={{ "--ig-stepper-line": "red", "--ig-stepper-done": "red" } as CSSProperties}>
      {etiquetas.map((texto, i) => (
        <Step key={i} style={{ backgroundColor: "white" }}>{texto}</Step>
      ))}
    </Stepper>,
  );
  const lista = caja(screen.getByRole("list"));
  const color = await fotografiar(screen.getByRole("list"));
  const [uno, dos, tres] = screen.getAllByRole("img").map(caja);
  const en = (x: number) => color(Math.round(x - lista.left), Math.round(dos!.top + dos!.height / 2 - lista.top));
  for (const [desde, hasta] of [[uno!.right, dos!.left], [dos!.right, tres!.left]] as const) {
    for (const parte of [0.25, 0.75]) expect(en(desde + (hasta - desde) * parte)).toEqual([255, 0, 0]);
  }
  // Mide 4 px, a cada lado de su círculo.
  for (const x of [dos!.left - 3, dos!.right + 2]) expect(en(x)).not.toEqual([255, 0, 0]);
});

it("sin etiquetas, los círculos van de lado a lado", () => {
  render(
    <Stepper active={1}>
      <Step />
      <Step />
      <Step />
    </Stepper>,
  );
  const lista = caja(screen.getByRole("list"));
  const circulos = screen.getAllByRole("img").map(caja);
  expect(circulos[0]!.left).toBe(lista.left);
  expect(circulos[2]!.right).toBe(lista.right);
  const { width } = getComputedStyle(screen.getAllByRole("listitem")[0]!, "::before");
  expect(circulos[1]!.left - circulos[0]!.right).toBeCloseTo(parseFloat(width), 0);
});

describe("en un móvil", () => {
  it.each([
    ["cuatro pasos a 320 px", 320, ["Carrito", "Envío", "Pago", "Confirmación"]],
    ["cinco a 360 px", 360, ETIQUETAS],
    ["cuatro de varias palabras a 360 px", 360, ["Tus datos", "Datos de envío", "Método de pago", "Confirmación"]],
  ])("las palabras salen enteras: %s", async (_caso, ventana, etiquetas) => {
    await page.viewport(ventana, 800);
    render(<div className="ig-p-4"><Stepper active={1}>{pasosDe(etiquetas)}</Stepper></div>);
    cabe();
    expect(partidas(etiquetas)).toEqual([]);
  });

  it.each([["", ""], [", también en una rejilla", " ig-grid"]])(
    "si no caben todas, cabe la lista y solo se parten las más largas%s",
    async (_caso, rejilla) => {
      const etiquetas = ["Cesta", "Datos", "Envío", "Pago", "Identificación", "Confirmación"];
      await page.viewport(320, 800);
      render(<div className={`ig-p-4${rejilla}`}><Stepper active={1}>{pasosDe(etiquetas)}</Stepper></div>);
      cabe();
      expect(partidas(etiquetas)).toEqual(["Identificación", "Confirmación"]);
    },
  );

  it("la línea pasa por debajo del anillo de foco, también la mitad que pinta el paso siguiente", async () => {
    await page.viewport(320, 800);
    render(
      <div className="ig-p-4">
        <Stepper defaultActive={0} style={{ "--ig-stepper-line": "red" } as CSSProperties}>
          {pasosDe(["Cesta", "Envío", "Identificación", "Datos", "Pago", "Confirmación"])}
        </Stepper>
      </div>,
    );
    await userEvent.tab();
    await userEvent.tab();
    const boton = screen.getByRole("button", { name: "Paso 2 Envío" });
    expect(boton).toHaveFocus();
    const lista = screen.getByRole("list");
    const color = await fotografiar(lista);
    const circulo = caja(boton.firstElementChild!);
    const enLaLinea = (x: number) => color(Math.round(caja(boton).right - caja(lista).left + x), Math.round(circulo.top + circulo.height / 2 - caja(lista).top));
    // El anillo mide 2 px y va a 2 px del botón.
    expect(enLaLinea(2)).not.toEqual([255, 0, 0]);
    expect(enLaLinea(7)).toEqual([255, 0, 0]);
  });

  it("con la letra al doble también cabe", async () => {
    await page.viewport(320, 800);
    await letraDelNavegador(32);
    render(<div className="ig-p-4"><Stepper active={1}>{pasosDe(["Recibido", "En curso", "Entregado"])}</Stepper></div>);
    cabe();
  });

  it("los pasos no se pisan: siete sin etiqueta", async () => {
    await page.viewport(320, 800);
    render(<div className="ig-p-4"><Stepper defaultActive={0}>{pasosDe(Array<undefined>(7).fill(undefined))}</Stepper></div>);
    cabe();
    const botones = screen.getAllByRole("button").map(caja);
    botones.slice(0, -1).forEach((boton, i) => {
      expect(boton.right).toBeLessThanOrEqual(botones[i + 1]!.left);
    });
  });
});

it.each([
  ["tres pasos en un móvil", 320, ["Recibido", "En curso", "Entregado"]],
  ["cinco en una pantalla ancha", 1280, ETIQUETAS],
])("si hay sitio, las columnas miden lo mismo: %s", async (_caso, ventana, etiquetas) => {
  await page.viewport(ventana, 800);
  render(<div className="ig-p-4"><Stepper active={1}>{pasosDe(etiquetas)}</Stepper></div>);
  const [primera, ...otras] = screen.getAllByRole("listitem").map((paso) => caja(paso).width);
  for (const otra of otras) expect(otra).toBeCloseTo(primera!, 0);
});

it.each([
  ["una columna centrada", (pasos: ReactNode) => <div className="ig-flex ig-flex-col ig-items-center">{pasos}</div>],
  ["una celda", (pasos: ReactNode) => <table><tbody><tr><td>{pasos}</td></tr></tbody></table>],
])("en %s, las palabras salen enteras", (_sitio, en) => {
  render(en(<Stepper active={1}>{pasosDe(ETIQUETAS)}</Stepper>));
  expect(partidas(ETIQUETAS)).toEqual([]);
});

it("en un formulario bloqueado, los pasos no responden", async () => {
  const cambia = vi.fn();
  render(
    <fieldset disabled>
      <Stepper onActiveChange={cambia}>
        <Step>Datos</Step>
        <Step>Pago</Step>
      </Stepper>
    </fieldset>,
  );
  const pago = screen.getByRole("button", { name: "Paso 2 Pago" });
  expect(getComputedStyle(pago).cursor).toBe("not-allowed");
  await userEvent.click(pago, { force: true });
  await userEvent.tab();
  expect(document.body).toHaveFocus();
  expect(cambia).not.toHaveBeenCalled();
});
