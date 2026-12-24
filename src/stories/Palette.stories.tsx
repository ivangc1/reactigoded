import type { Meta, StoryObj } from "@storybook/react-vite";
import { converter, wcagContrast } from "culori";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/Table";

const meta: Meta = {
  title: "Fundamentos/Paleta",
  parameters: {
    docs: {
      description: {
        component: [
          "Ocho colores. Siete tienen dos tonos: `-lux`, oscuro, para el tema claro, y `-nox`, claro, para el oscuro. Entre los dos cambia la claridad, no el color. El octavo, `fundus`, es el de la página, y va al revés. La última cifra de cada muestra es su contraste con lo que lleva escrito, que es del color de la página; en `fundus`, del color del texto.",
          "En tu CSS usa las variables por función (`--ig-brand`, `--ig-danger`…), que eligen solas el tono de cada tema. Están en [Design Tokens](?path=/docs/fundamentos-design-tokens--docs). En las clases valen también por su nombre: `ig-bg-vitreus`, `ig-tone-cinis`.",
        ].join("\n\n"),
      },
    },
  },
};
export default meta;

const COLORES = [
  { nombre: "vitreus", funcion: "brand", uso: "La marca" },
  { nombre: "axis", funcion: "secondary", uso: "Lo secundario y el foco" },
  { nombre: "laurus", funcion: "success", uso: "Lo que ha ido bien" },
  { nombre: "rutilus", funcion: "warning", uso: "Un aviso" },
  { nombre: "malum", funcion: "danger", uso: "Un error, o lo que no se puede deshacer" },
  { nombre: "kobalium", funcion: "info", uso: "Una explicación" },
  { nombre: "cinis", funcion: "text-body", uso: "El texto" },
  { nombre: "fundus", funcion: "bg-base", uso: "La página" },
];

const oklch = converter("oklch");
const valor = (variable: string) => getComputedStyle(document.documentElement).getPropertyValue(variable).trim();

/** Un tono, y encima lo que se lee en él en su tema. */
function Tono({ nombre, tema }: { nombre: string; tema: "lux" | "nox" }) {
  const color = valor(`--ig-${nombre}-${tema}`);
  const encima = valor(`--ig-${nombre === "fundus" ? "cinis" : "fundus"}-${tema}`);
  const { l = 0, c = 0, h = 0 } = oklch(color) ?? {};
  return (
    <TableCell style={{ background: color, color: encima, fontFamily: "var(--ig-font-mono)" }}>
      <strong>{color}</strong>
      <br />
      {`oklch(${l.toFixed(2)} ${c.toFixed(3)} ${h.toFixed(0)})`}
      <br />
      {`${wcagContrast(color, encima).toFixed(1)}:1`}
    </TableCell>
  );
}

export const Paleta: StoryObj = {
  render: () => (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Color</TableHeaderCell>
          <TableHeaderCell>Tema claro</TableHeaderCell>
          <TableHeaderCell>Tema oscuro</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {COLORES.map(({ nombre, funcion, uso }) => (
          <TableRow key={nombre}>
            <TableHeaderCell scope="row">
              {nombre}
              <br />
              <code>--ig-{funcion}</code>
              <br />
              {uso}
            </TableHeaderCell>
            <Tono nombre={nombre} tema="lux" />
            <Tono nombre={nombre} tema="nox" />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};
