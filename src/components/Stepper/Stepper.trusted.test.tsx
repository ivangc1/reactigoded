import type { CSSProperties, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { page, userEvent } from "vitest/browser";
import { delSistema } from "@/test/colores";
import { Button } from "@/components/Button";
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
const cabe = (caso?: string) => {
  const lista = screen.getByRole("list");
  for (const el of [lista.parentElement!, lista]) expect(el.scrollWidth, caso).toBe(el.clientWidth);
};
/** Lo que separa cada caja de la siguiente, a su lado o debajo. En negativo, lo que se pisan. */
const separados = (cajas: DOMRect[]) =>
  cajas.slice(1).map((caja, i) => Math.max(caja.left - cajas[i]!.right, caja.top - cajas[i]!.bottom));
const enVertical = () => {
  const [uno, dos] = screen.getAllByRole("img").map(caja);
  return dos!.top >= uno!.bottom;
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

  it("en una caja donde no caben los círculos, encogen todos lo mismo", async () => {
    await page.viewport(390, 800);
    render(<div style={{ width: 150 }}><Stepper active={1}>{pasosDe(Array<undefined>(12).fill(undefined))}</Stepper></div>);
    const circulos = screen.getAllByRole("img").map(caja);
    expect(circulos[0]!.width).toBeLessThan(30);
    expect(circulos.at(-1)!.right).toBeLessThanOrEqual(caja(screen.getByRole("list")).right + 0.1);
    expect(Math.min(...separados(circulos))).toBeGreaterThan(-0.1);
    for (const { width, height } of circulos) {
      expect(width).toBeCloseTo(circulos[0]!.width, 0);
      expect(height).toBeCloseTo(width, 0);
    }
  });

  describe.each([
    ["una columna centrada", "ig-flex-col ig-items-center", null],
    ["una fila, al lado de un botón", "ig-gap-4", <Button key="b">Salir</Button>],
  ])("en %s", (_sitio, clases, alLado) => {
    it.each([
      ["seis pasos", 16, ["Cesta", "Datos", "Envío", "Pago", "Identificación", "Confirmación"]],
      ["nueve sin etiqueta", 16, Array<undefined>(9).fill(undefined)],
      ["tres sin etiqueta y con la letra al doble", 32, Array<undefined>(3).fill(undefined)],
    ])("caben %s", async (_caso, letra, etiquetas) => {
      await page.viewport(320, 800);
      await letraDelNavegador(letra);
      render(<div className={`ig-p-4 ig-flex ${clases}`}><Stepper active={1}>{pasosDe(etiquetas)}</Stepper>{alLado}</div>);
      cabe();
    });
  });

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

  describe.each([["la letra normal", 16], ["la letra al doble", 32]])("con %s", (_letra, letra) => {
    const DIEZ = ["Cesta", "Datos", "Envío", "Pago", "Identificación", "Confirmación", "Factura", "Extras", "Regalo", "Listo"];
    it.each([["con etiquetas", DIEZ], ["sin ellas", Array<undefined>(10).fill(undefined)]])(
      "ningún círculo pisa a otro, de tres pasos a diez, y la lista cabe: %s",
      async (_caso, etiquetas) => {
        await page.viewport(320, 800);
        await letraDelNavegador(letra);
        const { rerender } = render(<div />);
        for (let n = 3; n <= 10; n++) {
          rerender(<div className="ig-p-4"><Stepper key={n}>{pasosDe(etiquetas.slice(0, n))}</Stepper></div>);
          const caso = `${String(n)} pasos`;
          cabe(caso);
          const circulos = screen.getAllByRole("img").map(caja);
          for (const cajas of [circulos, screen.getAllByRole("button").map(caja)]) {
            expect(Math.min(...separados(cajas)), caso).toBeGreaterThan(-0.1);
          }
          // Encogen todos lo mismo y siguen siendo redondos.
          for (const { width, height } of circulos) {
            expect(width, caso).toBeCloseTo(circulos[0]!.width, 0);
            expect(height, caso).toBeCloseTo(width, 0);
          }
        }
      },
    );
  });

  it("si el círculo encoge, el número cabe en él", async () => {
    await page.viewport(320, 800);
    await letraDelNavegador(32);
    render(<div className="ig-p-4"><Stepper active={0}>{pasosDe(Array<undefined>(10).fill(undefined))}</Stepper></div>);
    for (const circulo of screen.getAllByRole("img")) {
      const numero = document.createRange();
      numero.selectNodeContents(circulo);
      expect(numero.getBoundingClientRect().width).toBeLessThanOrEqual(caja(circulo).width);
    }
  });
});

it.each([
  ["seis, en un móvil", 390, 16, 6, false],
  ["siete, a 600 px", 600, 16, 7, true],
  ["siete, a 700 px", 700, 16, 7, false],
  ["ocho, a 700 px", 700, 16, 8, true],
  ["ocho, a 900 px", 900, 16, 8, false],
  ["nueve, a 900 px", 900, 16, 9, true],
  ["nueve, en una pantalla ancha", 1280, 16, 9, false],
  ["tres, en un móvil con la letra muy grande", 360, 24, 3, true],
])("con etiquetas, van en fila o uno debajo de otro según los que sean: %s", async (_caso, ventana, letra, n, vertical) => {
  await page.viewport(ventana, 800);
  await letraDelNavegador(letra);
  render(<Stepper active={1}>{pasosDe(["Cesta", "Datos", "Envío", "Pago", "Extras", "Regalo", "Dudas", "Aviso", "Listo"].slice(0, n))}</Stepper>);
  expect(enVertical()).toBe(vertical);
  // De una manera y de otra, cada paso toca al siguiente: si no, la línea tendría huecos.
  for (const hueco of separados(screen.getAllByRole("listitem").map(caja))) expect(hueco).toBeCloseTo(0, 0);
});

it.each([
  ["ocho pasos en un móvil apaisado", 500, 8],
  ["doce en una tableta", 780, 12],
])("con nombres largos también caben, y enteros: %s", async (_caso, ventana, n) => {
  const etiquetas = ["Datos personales", "Dirección", "Método de pago", "Documentación", "Configuración", "Revisión", "Confirmación", "Seguimiento", "Facturación", "Valoración", "Transporte", "Instalación"].slice(0, n);
  await page.viewport(ventana, 800);
  render(<div className="ig-p-4"><Stepper active={1}>{pasosDe(etiquetas)}</Stepper></div>);
  cabe();
  expect(partidas(etiquetas)).toEqual([]);
});

describe("si no caben todas las palabras, los últimos pasos bajan a otra fila", () => {
  const LARGAS = ["Internacionalización", "Responsabilidades", "Desaprovechamiento", "Establecimientos", "Comercialización", "Restablecimiento", "Profesionalización", "Descentralización", "Electrodomésticos", "Características", "Reconocimientos", "Administraciones"];

  it.each([
    ["tres pasos en un móvil", 360, 3, "ig-p-4"],
    ["cinco", 390, 5, "ig-p-4"],
    ["seis, en una rejilla", 390, 6, "ig-p-4 ig-grid"],
    ["seis, en un móvil apaisado", 600, 6, "ig-p-4"],
    ["siete, en una tableta", 700, 7, "ig-p-4"],
    ["doce, en una pantalla ancha", 1100, 12, "ig-p-4"],
    ["seis, en un diálogo pequeño", 1280, 6, "ig-p-4 ig-w-96"],
  ])("%s", async (_caso, ventana, n, clases) => {
    const etiquetas = LARGAS.slice(0, n);
    await page.viewport(ventana, 800);
    render(<div className={clases}><Stepper active={1}>{pasosDe(etiquetas)}</Stepper></div>);
    cabe();
    expect(partidas(etiquetas)).toEqual([]);
    const pasos = screen.getAllByRole("listitem");
    const cajas = pasos.map(caja);
    expect(Math.min(...separados(cajas))).toBeGreaterThan(-0.1);
    // Baja uno, y no de uno en uno: en la primera fila hay más de un paso.
    const baja = cajas.findIndex(({ top }) => top > cajas[0]!.top);
    expect(baja).toBeGreaterThan(1);
    // La etiqueta de arriba no toca el círculo de abajo, y la línea sale por un lado y entra por el otro.
    const lista = caja(screen.getByRole("list"));
    expect(cajas[baja]!.top - cajas[0]!.bottom).toBeGreaterThan(8);
    expect(linea(pasos[baja - 1]!, "::before").hasta).toBeCloseTo(lista.right, 0);
    expect(linea(pasos[baja]!, "::after").desde).toBeCloseTo(lista.left, 0);
  });

  it.each([["", ""], [", también en una rejilla", " ig-grid"]])(
    "una palabra más ancha que la pantalla se parte, y las demás no%s",
    async (_caso, rejilla) => {
      const ancha = "Internacionalizacionesinternacionalizadasinternacionales";
      await page.viewport(320, 800);
      render(<div className={`ig-p-4${rejilla}`}><Stepper active={1}>{pasosDe(["Cesta", ancha, "Pago"])}</Stepper></div>);
      cabe();
      expect(partidas(["Cesta", ancha, "Pago"])).toEqual([ancha]);
    },
  );
});

describe("uno debajo de otro", () => {
  it.each(["ltr", "rtl"])("la etiqueta va entera al lado de su círculo, y la línea, de uno a otro: %s", async (dir) => {
    const etiquetas = ["Cesta", "Datos", "Datos del envío y de la factura", "Pago"];
    await page.viewport(320, 800);
    await letraDelNavegador(32);
    render(
      <div className="ig-p-4" dir={dir}>
        <Stepper active={1} style={{ "--ig-stepper-done": "red", "--ig-stepper-line": "blue" } as CSSProperties}>
          {pasosDe(etiquetas)}
        </Stepper>
      </div>,
    );
    cabe();
    expect(partidas(etiquetas)).toEqual([]);
    const circulos = screen.getAllByRole("img").map(caja);
    const mitad = (c: DOMRect) => c.top + c.height / 2;
    etiquetas.forEach((texto, i) => {
      const etiqueta = caja(screen.getByText(texto));
      const circulo = circulos[i]!;
      expect(dir === "ltr" ? etiqueta.left - circulo.right : circulo.left - etiqueta.right).toBeGreaterThan(8);
      expect(mitad(etiqueta)).toBeCloseTo(mitad(circulo), 0);
      expect(circulo.width).toBe(64);
    });
    // Las líneas de una etiqueta larga empiezan todas junto al círculo.
    const larga = document.createRange();
    larga.selectNodeContents(screen.getByText(etiquetas[2]!));
    const lineas = [...larga.getClientRects()].map(({ left, right }) => Math.round(dir === "ltr" ? left : right));
    expect(lineas.length).toBeGreaterThan(1);
    expect(new Set(lineas).size).toBe(1);
    const lista = caja(screen.getByRole("list"));
    const color = await fotografiar(screen.getByRole("list"));
    const centro = Math.round(circulos[0]!.left + circulos[0]!.width / 2 - lista.left);
    const deUnoAOtro = (i: number) => {
      const [desde, hasta] = [Math.ceil(circulos[i]!.bottom - lista.top), Math.floor(circulos[i + 1]!.top - lista.top)];
      // El halo del actual mide 4 px y se mezcla con ella.
      return Array.from({ length: hasta - desde - 12 }, (_, y) => String(color(centro, desde + 6 + y)));
    };
    expect(new Set(deUnoAOtro(0))).toEqual(new Set(["255,0,0"]));
    for (const i of [1, 2]) expect(new Set(deUnoAOtro(i))).toEqual(new Set(["0,0,255"]));
  });

  it("con una palabra que no cabe, cabe la lista", async () => {
    await page.viewport(320, 800);
    await letraDelNavegador(32);
    render(<div className="ig-p-4"><Stepper active={1}>{pasosDe(["Cesta", "Internacionalización", "Pago"])}</Stepper></div>);
    cabe();
  });

  it("se puede pulsar también la etiqueta", async () => {
    await page.viewport(320, 800);
    await letraDelNavegador(32);
    render(<Stepper>{pasosDe(["Cesta", "Datos", "Pago"])}</Stepper>);
    await userEvent.click(screen.getByText("Pago"));
    expect(screen.getByRole("button", { name: "Paso 3 Pago" })).toHaveAttribute("aria-current", "step");
  });
});

it.each([
  ["tres pasos en un móvil", 320, ["Recibido", "En curso", "Entregado"]],
  ["cuatro en una tableta", 700, ["Cesta", "Datos", "Pago", "Confirmación"]],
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

describe("al lado de un texto largo", () => {
  const alLado = (etiquetas: ReactNode[]) => {
    render(
      <div className="ig-flex ig-gap-4" style={{ width: 600 }}>
        <Stepper active={1}>{pasosDe(etiquetas)}</Stepper>
        <p>{"Un texto que ocupa varias líneas y cede el sitio que haga falta. ".repeat(5)}</p>
      </div>,
    );
    cabe();
  };

  it("sus palabras siguen enteras y no lo pisan", () => {
    alLado(ETIQUETAS);
    expect(partidas(ETIQUETAS)).toEqual([]);
  });

  it("sin etiquetas, los círculos no se quedan en nada", () => {
    alLado(Array<undefined>(5).fill(undefined));
    for (const { width } of screen.getAllByRole("img").map(caja)) expect(width).toBeGreaterThan(20);
  });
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
