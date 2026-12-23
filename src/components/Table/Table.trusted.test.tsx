/** `Table` con el CSS del navegador. */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "./index";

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
