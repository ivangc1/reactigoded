import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  TableCaption,
  TableFoot,
} from "./index";
import { Badge } from "@/components/Badge";
import { Checkbox } from "@/components/Checkbox";

const meta = {
  title: "Componentes/Table",
  component: Table,
  subcomponents: {
    TableCaption,
    TableHead,
    TableBody,
    TableFoot,
    TableRow,
    TableHeaderCell,
    TableCell,
  },
  parameters: {
    docs: {
      description: {
        component:
          "Una tabla. `striped`, `hover` y `bordered` se suman, y con `size=\"sm\"` las filas quedan más juntas. Con `scrollable`, si no cabe se desplaza a lo ancho dentro de su caja, que se llama como la tabla. Por dentro lleva `TableCaption`, `TableHead`, `TableBody`, `TableFoot`, `TableRow`, `TableHeaderCell` y `TableCell`, o las etiquetas de HTML a secas.",
      },
    },
  },
  argTypes: {
    striped: { control: "boolean" },
    hover: { control: "boolean" },
    bordered: { control: "boolean" },
    size: { control: "select", options: ["sm", "md"] },
    layout: { control: "select", options: [undefined, "auto", "fixed"] },
  },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

const SampleRows = () => (
  <>
    <TableRow>
      <TableCell>Juan García</TableCell>
      <TableCell>juan@example.com</TableCell>
      <TableCell>
        <Badge variant="success">Activo</Badge>
      </TableCell>
    </TableRow>
    <TableRow>
      <TableCell>María López</TableCell>
      <TableCell>maria@example.com</TableCell>
      <TableCell>
        <Badge variant="warning">Pendiente</Badge>
      </TableCell>
    </TableRow>
    <TableRow>
      <TableCell>Pedro Ruiz</TableCell>
      <TableCell>pedro@example.com</TableCell>
      <TableCell>
        <Badge variant="danger">Bloqueado</Badge>
      </TableCell>
    </TableRow>
  </>
);

const SampleTable = (props: React.ComponentProps<typeof Table>) => (
  <Table {...props}>
    <TableHead>
      <TableRow>
        <TableHeaderCell>Nombre</TableHeaderCell>
        <TableHeaderCell>Email</TableHeaderCell>
        <TableHeaderCell>Estado</TableHeaderCell>
      </TableRow>
    </TableHead>
    <TableBody>
      <SampleRows />
    </TableBody>
  </Table>
);

export const PorDefecto: Story = { name: "Por defecto", render: (args) => <SampleTable {...args} /> };
export const Striped: Story = {
  args: { striped: true },
  render: (args) => <SampleTable {...args} />,
};
export const Hover: Story = {
  args: { hover: true },
  render: (args) => <SampleTable {...args} />,
};
export const Bordered: Story = {
  args: { bordered: true },
  render: (args) => <SampleTable {...args} />,
};
export const Pequena: Story = {
  name: "Pequeña",
  args: { size: "sm", striped: true },
  render: (args) => <SampleTable {...args} />,
};

export const ConTituloYPie: Story = {
  name: "Con título y pie",
  render: () => (
    <Table striped>
      <TableCaption side="top">Usuarios registrados (Q1 2025)</TableCaption>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Nombre</TableHeaderCell>
          <TableHeaderCell>Email</TableHeaderCell>
          <TableHeaderCell>Estado</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <SampleRows />
      </TableBody>
      <TableFoot>
        <TableRow>
          <TableCell colSpan={3}>Total: 3 usuarios</TableCell>
        </TableRow>
      </TableFoot>
    </Table>
  ),
};

export const ConImportes: Story = {
  name: "Con importes",
  parameters: {
    docs: {
      description: {
        story: "Los importes se comparan mejor con `align=\"end\"`, en la cabecera y en las celdas de su columna.",
      },
    },
  },
  render: () => (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Pedido</TableHeaderCell>
          <TableHeaderCell align="end">Total</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell>A-1001</TableCell>
          <TableCell align="end">1.250,00 €</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>A-1002</TableCell>
          <TableCell align="end">320,00 €</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

const pedidos = ["A-1001", "A-1002", "A-1003"];

const TablaConCasillas = () => {
  const [elegidos, setElegidos] = useState(["A-1002"]);
  return (
    <Table hover>
      <TableHead>
        <TableRow>
          <TableHeaderCell>
            <span className="ig-sr-only">Elegido</span>
          </TableHeaderCell>
          <TableHeaderCell>Pedido</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {pedidos.map((pedido) => {
          const elegido = elegidos.includes(pedido);
          return (
            <TableRow key={pedido} aria-selected={elegido}>
              <TableCell>
                <Checkbox
                  aria-label={`Elegir ${pedido}`}
                  checked={elegido}
                  onChange={() => {
                    setElegidos(elegido ? elegidos.filter((otro) => otro !== pedido) : [...elegidos, pedido]);
                  }}
                />
              </TableCell>
              <TableHeaderCell scope="row">{pedido}</TableHeaderCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};

export const FilasElegidas: Story = {
  name: "Filas elegidas",
  parameters: {
    docs: {
      description: {
        story: "Una fila con `aria-selected` sale como elegida. Que no lo diga solo el color: aquí, también la casilla.",
      },
    },
  },
  render: () => <TablaConCasillas />,
};

export const Scrollable: Story = {
  args: { scrollable: true, hover: true, "aria-label": "Clientes" },
  render: (args) => (
    <div className="ig-story-stack ig-story-stack--md">
      <Table {...args}>
        <TableHead>
          <TableRow>
            <TableHeaderCell>ID</TableHeaderCell>
            <TableHeaderCell>Nombre</TableHeaderCell>
            <TableHeaderCell>Email</TableHeaderCell>
            <TableHeaderCell>País</TableHeaderCell>
            <TableHeaderCell>Plan</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>001</TableCell>
            <TableCell>Juan García</TableCell>
            <TableCell>juan@example.com</TableCell>
            <TableCell>España</TableCell>
            <TableCell>Pro</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>002</TableCell>
            <TableCell>María López</TableCell>
            <TableCell>maria@example.com</TableCell>
            <TableCell>México</TableCell>
            <TableCell>Free</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
};

export const AllStates: Story = {
  name: "Todos los estados",
  tags: ["!autodocs"],
  parameters: {
    layout: "padded",
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
      },
    },
  },
  render: () => (
    <Table bordered striped hover>
      <TableCaption side="top">Pedidos recientes</TableCaption>
      <TableHead>
        <TableRow>
          <TableHeaderCell>ID</TableHeaderCell>
          <TableHeaderCell>Cliente</TableHeaderCell>
          <TableHeaderCell>Estado</TableHeaderCell>
          <TableHeaderCell align="end">Total</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell>#001</TableCell>
          <TableCell>Acme</TableCell>
          <TableCell>
            <Badge variant="success">OK</Badge>
          </TableCell>
          <TableCell align="end">1.250 €</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>#002</TableCell>
          <TableCell>Globex</TableCell>
          <TableCell>
            <Badge variant="warning">Pendiente</Badge>
          </TableCell>
          <TableCell align="end">320 €</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>#003</TableCell>
          <TableCell>Initech</TableCell>
          <TableCell>
            <Badge variant="danger">Cancelado</Badge>
          </TableCell>
          <TableCell align="end">0 €</TableCell>
        </TableRow>
      </TableBody>
      <TableFoot>
        <TableRow>
          <TableHeaderCell colSpan={3}>Total</TableHeaderCell>
          <TableHeaderCell align="end">1.570 €</TableHeaderCell>
        </TableRow>
      </TableFoot>
    </Table>
  ),
  play: async ({ canvasElement }) => {
    const rows = canvasElement.querySelectorAll("tr");
    await expect(rows.length).toBeGreaterThanOrEqual(5);
    const badges = canvasElement.querySelectorAll(".ig-badge");
    await expect(badges.length).toBe(3);
  },
};
