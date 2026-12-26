/** Lo que depende del navegador: la cascada del CSS, el teclado, el puntero y el árbol de accesibilidad. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { arbolDe } from "@/test/accesibilidad";
import { contraste, contrasteDelTexto, fondo } from "@/test/colores";
import { cn } from "@/utils/cn";
import { Chip } from "./Chip";

const VARIANTES = ["neutral", "brand", "secondary", "success", "warning", "danger", "info"] as const;

/** Se mira el estado final, no el camino. */
const sinTransiciones = <style>{"* { transition: none !important }"}</style>;

const boton = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

it.each(["dark", "light"])("tema %s: el seleccionado se distingue y se lee", async (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <>
      {sinTransiciones}
      {VARIANTES.map((nombre) => (
        <p key={nombre}>
          <Chip variant={nombre} selectable>
            {`Libre ${nombre}`}
          </Chip>
          <Chip variant={nombre} selectable selected onRemove={() => {}} removeLabel={`Quitar ${nombre}`}>
            {`Elegido ${nombre}`}
          </Chip>
        </p>
      ))}
    </>,
  );

  for (const nombre of VARIANTES) {
    const elegido = screen.getByText(`Elegido ${nombre}`);
    const aspa = screen.getByRole("button", { name: `Quitar ${nombre}` });
    const separacion = contraste(fondo(elegido), fondo(screen.getByText(`Libre ${nombre}`)));
    expect.soft(separacion, `${nombre}: se distingue`).toBeGreaterThan(3);
    expect.soft(contrasteDelTexto(elegido), `${nombre}: texto`).toBeGreaterThan(4.5);
    expect.soft(contrasteDelTexto(aspa), `${nombre}: ×`).toBeGreaterThan(4.5);

    await userEvent.hover(elegido);
    expect.soft(contrasteDelTexto(elegido), `${nombre}: texto con el puntero encima`).toBeGreaterThan(4.5);
    expect.soft(contrasteDelTexto(aspa), `${nombre}: × con el puntero encima`).toBeGreaterThan(4.5);
  }
});

it("un texto largo se parte dentro del chip, que no se sale de su caja ni aplasta la ×", () => {
  render(
    <div data-testid="caja" style={{ width: 200 }}>
      <Chip onRemove={() => {}}>Pendiente de que lo revise alguien más</Chip>
      <Chip selectable onRemove={() => {}}>
        informe_trimestral_definitivo_2026.pdf
      </Chip>
    </div>,
  );
  for (const chip of screen.getByTestId("caja").children) {
    const { left, right, width } = chip.getBoundingClientRect();
    expect(width).toBe(200);
    const textos = document.createTreeWalker(chip, NodeFilter.SHOW_TEXT);
    while (textos.nextNode()) {
      const texto = document.createRange();
      texto.selectNodeContents(textos.currentNode);
      for (const trozo of texto.getClientRects()) {
        expect(trozo.left).toBeGreaterThan(left);
        expect(trozo.right).toBeLessThan(right);
      }
    }
    expect(chip.querySelector(".ig-close")!.getBoundingClientRect().width).toBe(16);
  }
});

it.each(["sm", "md", "lg"] as const)("%s: el botón que elige mide lo que el chip", (size) => {
  render(<Chip selectable size={size}>Madrid</Chip>);
  const [elige, chip] = [boton("Madrid"), boton("Madrid").parentElement!].map((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height };
  });
  expect(elige).toEqual(chip);
});

describe("un chip que se elige y además se quita", () => {
  it("son dos botones, y cada uno hace lo suyo donde se pulse", async () => {
    const elegir = vi.fn();
    const quitar = vi.fn();
    render(
      <Chip selectable selected onClick={elegir} onRemove={quitar} removeLabel="Quitar Madrid">
        Madrid
      </Chip>,
    );
    expect(await arbolDe(boton("Madrid"))).toEqual(['button "Madrid" focusable pressed=true']);
    expect(await arbolDe(boton("Quitar Madrid"))).toEqual(['button "Quitar Madrid" focusable']);

    // El borde del chip, y 24 × 24 px para la ×.
    const chip = boton("Madrid").parentElement!.getBoundingClientRect();
    const aspa = boton("Quitar Madrid").getBoundingClientRect();
    const medio = chip.top + chip.height / 2;
    const quien = (x: number, y: number) => document.elementFromPoint(x, y);
    for (const x of [chip.left + 0.5, chip.right - 0.5]) expect(quien(x, medio)).toBe(boton("Madrid"));
    const centro = aspa.left + aspa.width / 2;
    for (const lejos of [-11.5, 11.5]) {
      expect(quien(centro + lejos, medio)).toBe(boton("Quitar Madrid"));
      expect(quien(centro, medio + lejos)).toBe(boton("Quitar Madrid"));
    }
    // Y la caja del otro no entra en ellos: es lo que mira axe.
    expect(centro - boton("Madrid").getBoundingClientRect().right).toBeGreaterThanOrEqual(12);

    await userEvent.click(boton("Madrid"));
    expect([elegir.mock.calls.length, quitar.mock.calls.length]).toEqual([1, 0]);
    await userEvent.click(boton("Quitar Madrid"));
    expect([elegir.mock.calls.length, quitar.mock.calls.length]).toEqual([1, 1]);
  });

  it.each([
    ["con `disabled`", (chip: React.ReactElement) => chip, true],
    ["en un `<fieldset disabled>`", (chip: React.ReactElement) => <fieldset disabled>{chip}</fieldset>, undefined],
  ])("%s no se elige ni se quita", async (_caso, dentroDe, disabled) => {
    const quitar = vi.fn();
    render(
      <>
        {dentroDe(
          <Chip selectable disabled={disabled} onRemove={quitar} removeLabel="Quitar Madrid">
            Madrid
          </Chip>,
        )}
        <button type="button">Después</button>
      </>,
    );
    expect(await arbolDe(boton("Madrid"))).toEqual(['button "Madrid" disabled']);
    expect(await arbolDe(boton("Quitar Madrid"))).toEqual(['button "Quitar Madrid" disabled']);
    await userEvent.tab();
    expect(boton("Después")).toHaveFocus();
  });

  it("se ve como un `<button class=\"ig-chip\">`: también con el foco, elegido y deshabilitado", async () => {
    const estados = [{}, { selected: true }, { disabled: true }, { selected: true, disabled: true }];
    render(
      <>
        {sinTransiciones}
        {VARIANTES.flatMap((nombre) =>
          estados.map((estado, i) => (
            <p key={`${nombre} ${String(i)}`}>
              <button
                type="button"
                disabled={estado.disabled}
                className={cn(
                  "ig-chip ig-chip-selectable",
                  nombre !== "neutral" && `ig-tone-${nombre}`,
                  estado.selected && "ig-chip-selected",
                )}
              >
                Uno
              </button>
              <Chip variant={nombre} selectable {...estado} onRemove={() => {}}>Dos</Chip>
              <Chip variant={nombre} selectable {...estado}>Uno</Chip>
            </p>
          )),
        )}
      </>,
    );
    const aspecto = (el: Element) => {
      const { backgroundColor, borderColor, boxShadow, color, cursor, height, opacity, outline, paddingLeft } = getComputedStyle(el);
      return { backgroundColor, borderColor, boxShadow, color, cursor, height, opacity, outline, paddingLeft };
    };
    const texto = (el: Element) => ({ ...aspecto(el), contraste: contrasteDelTexto(el) });

    const trios = [...document.querySelectorAll("p")].map((p) => [...p.children] as [Element, Element, Element]);
    expect(trios).toHaveLength(28);
    for (const [uno, dos, sinAspa] of trios) {
      expect.soft(aspecto(dos), dos.className).toEqual(aspecto(uno));
      expect.soft(aspecto(sinAspa), sinAspa.className).toEqual(aspecto(uno));
      expect.soft(sinAspa.getBoundingClientRect().width).toBe(uno.getBoundingClientRect().width);
      const [elige, aspa] = [...dos.children] as [HTMLButtonElement, HTMLButtonElement];
      const { color, cursor, contraste: leido } = texto(uno);
      expect.soft(texto(elige), dos.className).toMatchObject({ color, cursor, contraste: leido });
      if (elige.disabled) expect.soft(texto(aspa), dos.className).toMatchObject({ color, contraste: leido });
    }

    // El anillo rodea el chip entero, y solo hay uno.
    const anillo = (el: Element) => {
      const { boxShadow, outline } = getComputedStyle(el);
      return [boxShadow, outline];
    };
    const [uno, dos] = trios[0]!;
    const elige = dos.firstElementChild!;
    const sinAnillo = anillo(elige);
    await userEvent.tab();
    expect(uno).toHaveFocus();
    const alrededor = anillo(uno);
    expect(alrededor).not.toEqual(sinAnillo);
    await userEvent.tab();
    expect(elige).toHaveFocus();
    expect(anillo(dos)).toEqual(alrededor);
    expect(anillo(elige)).toEqual(sinAnillo);
  });
});
