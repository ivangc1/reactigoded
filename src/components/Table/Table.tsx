import {
  type HTMLAttributes,
  type Ref,
  type TableHTMLAttributes,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
} from "react";
import { cn } from "@/utils/cn";

export type TableSize = "sm" | "md";
export type TableLayout = "auto" | "fixed";

export interface TableProps extends TableHTMLAttributes<HTMLTableElement> {
  /** Filas alternas con color de fondo. */
  striped?: boolean | undefined;
  /** Destaca la fila del puntero. */
  hover?: boolean | undefined;
  /** Bordes en todas las celdas. */
  bordered?: boolean | undefined;
  /** `"sm"` deja menos aire en las celdas. Por defecto, `"md"`. */
  size?: TableSize | undefined;
  /** `table-layout`: `auto` (defecto del navegador) o `fixed`. */
  layout?: TableLayout | undefined;
  /**
   * Mete la tabla en una caja que se desplaza a lo ancho si no cabe. Déjalo
   * siempre puesto, sin mirar la pantalla: al ponerlo o quitarlo la tabla se monta
   * de nuevo y pierde lo escrito en ella. Si cabe, solo añade una parada de tabulador.
   */
  scrollable?: boolean | undefined;
  /**
   * Cómo llama un lector de pantalla a esa caja. Por defecto, como a la tabla, si
   * tiene `aria-label` o `aria-labelledby`, o «Tabla con desplazamiento horizontal».
   */
  scrollAreaLabel?: string | undefined;
  ref?: Ref<HTMLTableElement> | undefined;
}

/**
 * Table — tabla de datos. Por dentro lleva `TableCaption`, `TableHead`,
 * `TableBody`, `TableFoot`, `TableRow`, `TableHeaderCell` y `TableCell`, o las
 * etiquetas de HTML a secas: el aspecto lo pone la clase de `<table>`.
 *
 * @example
 * <Table scrollable aria-labelledby="pedidos">
 *   <TableCaption id="pedidos">Pedidos</TableCaption>
 *   …
 * </Table>
 *
 * @server-safe
 */
export function Table({
  className,
  striped,
  hover,
  bordered,
  size = "md",
  layout,
  scrollable,
  scrollAreaLabel,
  ref,
  ...rest
}: TableProps) {
  const tableClass = cn(
    "ig-table",
    striped && "ig-table-striped",
    hover && "ig-table-hover",
    bordered && "ig-table-bordered",
    size === "sm" && "ig-table-sm",
    layout && `ig-table-${layout}`,
    className,
  );

  const table = <table ref={ref} className={tableClass} {...rest} />;

  if (scrollable) {
    return (
      <div
        role="region"
        aria-label={scrollAreaLabel ?? rest["aria-label"] ?? "Tabla con desplazamiento horizontal"}
        aria-labelledby={scrollAreaLabel ? undefined : rest["aria-labelledby"]}
        // Para desplazarla también con el teclado.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="ig-table-scroll-region"
        hidden={rest.hidden}
      >
        {table}
      </div>
    );
  }
  return table;
}

export interface TableHeadProps
  extends HTMLAttributes<HTMLTableSectionElement> {
  ref?: Ref<HTMLTableSectionElement> | undefined;
}
/** TableHead — sección `<thead>` de la tabla. */
export function TableHead({ ref, ...rest }: TableHeadProps) {
  return <thead ref={ref} {...rest} />;
}

export interface TableBodyProps
  extends HTMLAttributes<HTMLTableSectionElement> {
  ref?: Ref<HTMLTableSectionElement> | undefined;
}
/** TableBody — sección `<tbody>` de la tabla. */
export function TableBody({ ref, ...rest }: TableBodyProps) {
  return <tbody ref={ref} {...rest} />;
}

export interface TableFootProps
  extends HTMLAttributes<HTMLTableSectionElement> {
  ref?: Ref<HTMLTableSectionElement> | undefined;
}
/** TableFoot — sección `<tfoot>` de la tabla. */
export function TableFoot({ ref, ...rest }: TableFootProps) {
  return <tfoot ref={ref} {...rest} />;
}

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  ref?: Ref<HTMLTableRowElement> | undefined;
}
/**
 * TableRow — fila `<tr>`. Con `aria-selected` sale como elegida; que lo diga
 * también una casilla, no solo el color.
 */
export function TableRow({ ref, ...rest }: TableRowProps) {
  return <tr ref={ref} {...rest} />;
}

export type TableCellAlign = "start" | "center" | "end";

export interface TableHeaderCellProps
  extends Omit<ThHTMLAttributes<HTMLTableCellElement>, "align"> {
  /** El de las celdas de su columna. Por defecto, `"start"`. */
  align?: TableCellAlign | undefined;
  ref?: Ref<HTMLTableCellElement> | undefined;
}
/** TableHeaderCell — celda `<th>`. Acepta `scope`, `colSpan`, etc. */
export function TableHeaderCell({
  align = "start",
  className,
  ref,
  ...rest
}: TableHeaderCellProps) {
  return (
    <th
      {...rest}
      ref={ref}
      className={cn(align !== "start" && `ig-table-cell-${align}`, className) || undefined}
    />
  );
}

export interface TableCellProps
  extends Omit<TdHTMLAttributes<HTMLTableCellElement>, "align"> {
  /**
   * Dónde va el texto: `"start"`, donde se empieza a leer (por defecto);
   * `"center"`, o `"end"`, para los importes.
   */
  align?: TableCellAlign | undefined;
  ref?: Ref<HTMLTableCellElement> | undefined;
}
/** TableCell — celda `<td>`. */
export function TableCell({
  align = "start",
  className,
  ref,
  ...rest
}: TableCellProps) {
  return (
    <td
      {...rest}
      ref={ref}
      className={cn(align !== "start" && `ig-table-cell-${align}`, className) || undefined}
    />
  );
}

export type TableCaptionSide = "top" | "bottom";

export interface TableCaptionProps
  extends HTMLAttributes<HTMLTableCaptionElement> {
  /** Posiciona el caption arriba o abajo de la tabla. */
  side?: TableCaptionSide | undefined;
  ref?: Ref<HTMLTableCaptionElement> | undefined;
}
/** TableCaption — `<caption>` de la tabla con prop `side` (top/bottom). */
export function TableCaption({
  className,
  side,
  ref,
  ...rest
}: TableCaptionProps) {
  return (
    <caption
      {...rest}
      ref={ref}
      className={cn(
        "ig-table-caption",
        side && `ig-table-caption-${side}`,
        className,
      )}
    />
  );
}
