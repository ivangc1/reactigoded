import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  Table,
  TableHead,
  TableBody,
  TableFoot,
  TableRow,
  TableHeaderCell,
  TableCell,
  TableCaption,
  type TableProps,
} from "./index";

describe("Table", () => {
  it("aplica la clase base ig-table", () => {
    render(
      <Table data-testid="t">
        <TableBody>
          <TableRow>
            <TableCell>x</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByTestId("t")).toHaveClass("ig-table");
  });

  it("aplica modificadores como clases", () => {
    render(
      <Table
        data-testid="t"
        striped
        hover
        bordered
        size="sm"
        layout="fixed"
      >
        <TableBody>
          <TableRow>
            <TableCell>x</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByTestId("t")).toHaveClass(
      "ig-table",
      "ig-table-striped",
      "ig-table-hover",
      "ig-table-bordered",
      "ig-table-sm",
      "ig-table-fixed",
    );
  });

  it("`scrollable` la mete en una caja a la que llega el teclado", () => {
    render(<Table scrollable />);
    const caja = screen.getByRole("region");
    expect(caja).toContainElement(screen.getByRole("table"));
    expect(caja).toHaveClass("ig-table-scroll-region");
    expect(caja).toHaveAttribute("tabindex", "0");
  });

  it.each<[TableProps, string]>([
    [{}, "Tabla con desplazamiento horizontal"],
    [{ "aria-label": "Pedidos" }, "Pedidos"],
    [{ "aria-labelledby": "titulo" }, "Pedidos de mayo"],
    [{ "aria-labelledby": "titulo", scrollAreaLabel: "Pedidos, a lo ancho" }, "Pedidos, a lo ancho"],
  ])("con %o, la caja se llama «%s»", (props, nombre) => {
    render(
      <>
        <h2 id="titulo">Pedidos de mayo</h2>
        <Table scrollable {...props} />
      </>,
    );
    expect(screen.getByRole("region")).toHaveAccessibleName(nombre);
  });

  it("renderiza thead/tbody/tfoot/caption con etiquetas correctas", () => {
    render(
      <Table>
        <TableCaption side="top">titulo</TableCaption>
        <TableHead>
          <TableRow>
            <TableHeaderCell>H</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>D</TableCell>
          </TableRow>
        </TableBody>
        <TableFoot>
          <TableRow>
            <TableCell>F</TableCell>
          </TableRow>
        </TableFoot>
      </Table>,
    );
    expect(screen.getByText("titulo").tagName).toBe("CAPTION");
    expect(screen.getByText("titulo")).toHaveClass("ig-table-caption-top");
    expect(screen.getByText("H").tagName).toBe("TH");
    expect(screen.getByText("D").tagName).toBe("TD");
    expect(screen.getByText("F").tagName).toBe("TD");
    expect(screen.getByText("D").closest("tbody")).not.toBeNull();
    expect(screen.getByText("H").closest("thead")).not.toBeNull();
    expect(screen.getByText("F").closest("tfoot")).not.toBeNull();
  });

  it("propaga atributos de celda como colSpan/scope, sin clases de más", () => {
    render(
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell scope="col">N</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell colSpan={2} align="start">span</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole("columnheader").outerHTML).toBe('<th scope="col">N</th>');
    expect(screen.getByRole("cell").outerHTML).toBe('<td colspan="2">span</td>');
  });
});
