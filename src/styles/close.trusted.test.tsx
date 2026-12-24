/** La × de cerrar (`ig-close`) es la misma en todos: que se lea, se acierte y se coloque esté donde esté. */
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Alert } from "@/components/Alert";
import { Chip } from "@/components/Chip";
import { Dialog, DialogClose, DialogContent, DialogHeader } from "@/components/Dialog";
import { Toast } from "@/components/Toast";
import { diferencias, ver } from "@/test/aspecto";
import { contrasteDelTexto } from "@/test/colores";

const SEIS = ["brand", "secondary", "success", "warning", "danger", "info"] as const;
const CON_COLOR = ["neutral", ...SEIS] as const;
const nada = () => {};

/** Una por cada fondo en el que puede caer. */
const SITIOS: Record<string, ReactElement[]> = {
  "un aviso": CON_COLOR.map((variant) => <Alert key={variant} variant={variant} dismissible>Hola</Alert>),
  "un toast": [<Toast key="a" dismissible>Hola</Toast>],
  "un diálogo": [
    <Dialog key="a" defaultOpen>
      <DialogContent aria-label="Hola">
        <DialogHeader>
          <DialogClose />
        </DialogHeader>
      </DialogContent>
    </Dialog>,
  ],
  "una etiqueta": CON_COLOR.map((variant) => <Chip key={variant} variant={variant} onRemove={nada}>Hola</Chip>),
  "una etiqueta elegida": CON_COLOR.map((variant) => (
    <Chip key={variant} variant={variant} selectable selected onRemove={nada}>
      Hola
    </Chip>
  )),
  "un panel tuyo": ["ig-bg-surface", "ig-bg-elevated", "ig-bg-muted", ...SEIS.map((color) => `ig-bg-${color} ig-text-on-${color}`)].map((clases) => (
    <div key={clases} className={clases}>
      <button type="button" className="ig-close" aria-label="Cerrar">
        ×
      </button>
    </div>
  )),
};

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

describe.each(["light", "dark"])("tema %s", (tema) => {
  it.each(Object.entries(SITIOS))("en %s se lee, también con el puntero encima", async (_, piezas) => {
    document.documentElement.dataset["theme"] = tema;
    render(
      <div style={{ backgroundColor: "var(--ig-bg-base)", color: "var(--ig-text-body)" }}>
        <style>{"* { transition: none !important; animation: none !important }"}</style>
        {piezas}
      </div>,
    );
    const equis = screen.getAllByRole("button", { name: /^(?:Cerrar|Eliminar Hola)$/ });
    expect(equis).toHaveLength(piezas.length);
    for (const [i, x] of equis.entries()) {
      const { backgroundColor } = getComputedStyle(x);
      expect.soft(contrasteDelTexto(x), `la ${String(i)}`).toBeGreaterThan(4.5);
      await userEvent.hover(x);
      expect.soft(getComputedStyle(x).backgroundColor, `la ${String(i)}`).not.toBe(backgroundColor);
      expect.soft(contrasteDelTexto(x), `la ${String(i)}, con el puntero encima`).toBeGreaterThan(4.5);
    }
  });
});

it.each([
  ["ig-close", {}, 24],
  ["ig-close ig-close-sm", {}, 24],
  ["ig-close ig-close-lg", {}, 32],
  ["ig-close", { "--ig-close-size": "10px" }, 24],
])("%s %o se pulsa en %i px", (className, style, lado) => {
  render(<button type="button" className={className} style={{ position: "absolute", top: 50, left: 50, ...style }}>×</button>);
  const x = screen.getByRole("button");
  const { left, top, width, height } = x.getBoundingClientRect();
  const [cx, cy] = [left + width / 2, top + height / 2];
  const da = (lejos: number) =>
    [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx = 0, dy = 0]) => document.elementFromPoint(cx + dx * lejos, cy + dy * lejos) === x);
  expect(da(lado / 2 - 1)).toEqual([true, true, true, true]);
  // La letra sobresale de su línea un par de píxeles, y también se pulsa.
  expect(da(lado / 2 + 4)).toEqual([false, false, false, false]);
});

it("la de una etiqueta es igual dentro de un aviso", () => {
  const etiqueta = <Chip variant="info" onRemove={nada}>Hola</Chip>;
  const enUnAviso = ver(<Alert variant="info">{etiqueta}</Alert>).filter((linea) => linea.startsWith("button."));
  const sola = ver(etiqueta).filter((linea) => linea.startsWith("button."));
  expect(sola.length).toBeGreaterThan(300);
  expect(diferencias(enUnAviso, sola)).toEqual([]);
});
