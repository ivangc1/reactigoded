/** `Table` con el CSS del navegador. */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { contraste, contrasteDelTexto, contrasteDentro, delSistema, fondo } from "@/test/colores";
import { conReset } from "@/test/reset";
import { Table, TableBody, TableCell, TableFoot, TableHead, TableHeaderCell, TableRow } from "./index";

afterEach(async () => {
  conReset(true);
  delete document.documentElement.dataset["theme"];
  await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

const lado = (celda: Element): string => getComputedStyle(celda).textAlign;

it("`align` dice dónde va el texto de una celda", () => {
  render(
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Pedido</TableHeaderCell>
          <TableHeaderCell align="center">Estado</TableHeaderCell>
          <TableHeaderCell align="end">Total</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell>A-1001</TableCell>
          <TableCell align="center">Pagado</TableCell>
          <TableCell align="end">1.250 €</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  expect(screen.getAllByRole("columnheader").map(lado)).toEqual(["start", "center", "end"]);
  expect(screen.getAllByRole("cell").map(lado)).toEqual(["start", "center", "end"]);
});

it("`size=\"sm\"` deja menos aire", () => {
  render(
    <>
      <Table data-testid="md"><TableBody><TableRow><TableCell>A-1001</TableCell></TableRow></TableBody></Table>
      <Table data-testid="sm" size="sm"><TableBody><TableRow><TableCell>A-1001</TableCell></TableRow></TableBody></Table>
    </>,
  );
  expect(screen.getByTestId("sm").offsetHeight).toBeLessThan(screen.getByTestId("md").offsetHeight);
});

it.each(["dark", "light"])("tema %s: la fila del puntero y la elegida se distinguen de las rayas, y se leen", async (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <Table striped hover>
      <TableBody>
        <TableRow><TableCell>Con raya</TableCell></TableRow>
        <TableRow><TableCell>Sin raya</TableCell></TableRow>
        <TableRow aria-selected><TableCell>Elegida</TableCell></TableRow>
      </TableBody>
    </Table>,
  );
  const filas = ["Con raya", "Sin raya"].map((texto) => screen.getByText(texto));
  const rayas = filas.map(fondo);
  const seDistingue = (celda: Element) => {
    for (const raya of rayas) expect(contraste(fondo(celda), raya)).toBeGreaterThan(1.1);
    expect(contrasteDelTexto(celda)).toBeGreaterThan(7);
    expect(contrasteDentro(celda, getComputedStyle(celda).borderBottomColor)).toBeGreaterThanOrEqual(3);
  };
  seDistingue(screen.getByText("Elegida"));
  for (const celda of filas) {
    await userEvent.hover(celda);
    seDistingue(celda);
  }
});

it("con colores forzados, la fila elegida lleva un recuadro", async () => {
  await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
  render(<Table><TableBody><TableRow aria-selected /></TableBody></Table>);
  const { outlineStyle, outlineColor } = getComputedStyle(screen.getByRole("row"));
  expect([outlineStyle, outlineColor]).toEqual(["solid", delSistema("Highlight")]);
});

it.each([
  ["con", true],
  ["sin", false],
] as const)("%s reset.css, la cabecera de una fila y la del pie llevan el fondo de su fila", (_caso, reset) => {
  conReset(reset);
  render(
    <Table striped>
      <TableHead><TableRow><TableHeaderCell>Pedido</TableHeaderCell><TableCell /></TableRow></TableHead>
      <TableBody><TableRow><TableHeaderCell scope="row">A-1001</TableHeaderCell><TableCell /></TableRow></TableBody>
      <TableFoot><TableRow><TableHeaderCell scope="row">Total</TableHeaderCell><TableCell /></TableRow></TableFoot>
    </Table>,
  );
  const conElDeSuFila = screen.getAllByRole("row").map(({ children }) => {
    const [cabecera, celda] = [...children].map((hija) => fondo(hija).join());
    return cabecera === celda;
  });
  expect(conElDeSuFila).toEqual([false, true, true]);
});

it("con `layout=\"fixed\"`, una palabra que no cabe se parte en vez de pisar la celda de al lado", () => {
  render(
    <div style={{ width: 280 }}>
      <Table layout="fixed">
        <TableHead><TableRow><TableHeaderCell>{"larguísima".repeat(3)}</TableHeaderCell><TableHeaderCell /></TableRow></TableHead>
        <TableBody><TableRow><TableCell>{"larguísima".repeat(3)}</TableCell><TableCell /></TableRow></TableBody>
      </Table>
    </div>,
  );
  const celdas = [...screen.getAllByRole("columnheader"), ...screen.getAllByRole("cell")];
  expect(celdas.map(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth)).toEqual([false, false, false, false]);
});
