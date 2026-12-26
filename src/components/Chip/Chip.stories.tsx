import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { Chip } from "./Chip";
import { MatrixGrid, VARIANTS_LIST, type Variant } from "@/stories/_matrix";

const meta = {
  title: "Componentes/Chip",
  component: Chip,
  parameters: {
    docs: {
      description: {
        component:
          "Una etiqueta pequeña. Con `selectable` se elige, y con `onRemove` lleva una × que la quita: son dos botones, cada uno con lo suyo. `className` y `style` van al chip entero; con `selectable`, lo demás, al botón que elige.",
      },
    },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["neutral", "brand", "secondary", "success", "warning", "danger", "info"],
    },
    size: { control: "select", options: ["sm", "md", "lg"] },
    selectable: { control: "boolean" },
    selected: { control: "boolean" },
    // Docgen de servidor (Storybook 11): `children` llega tipado como
    // `ReactNode` y el control inferido sería JSON; el arg es texto.
    children: { control: "text" },
    // `ref` no es editable desde Controls.
    ref: { control: false },
  },
  args: { children: "Etiqueta", size: "md" },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Variantes: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-2">
      <Chip variant="brand">Brand</Chip>
      <Chip variant="secondary">Secondary</Chip>
      <Chip variant="success">Success</Chip>
      <Chip variant="warning">Warning</Chip>
      <Chip variant="danger">Danger</Chip>
      <Chip variant="info">Info</Chip>
      <Chip variant="neutral">Neutral</Chip>
    </div>
  ),
};

export const Tallas: Story = {
  args: { children: undefined },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-2">
      <Chip size="sm">Small</Chip>
      <Chip size="md">Medium</Chip>
      <Chip size="lg">Large</Chip>
    </div>
  ),
};

export const SePuedeQuitar: Story = {
  name: "Se puede quitar",
  args: { onRemove: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Eliminar Etiqueta" }));
    await expect(args.onRemove).toHaveBeenCalledOnce();
  },
};

export const Seleccionable: Story = {
  args: { children: undefined },
  render: () => {
    function Demo() {
      const [elegidos, setElegidos] = useState(["React"]);
      return (
        <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-2">
          {["React", "Vue", "Svelte", "Solid"].map((nombre) => (
            <Chip
              key={nombre}
              variant="brand"
              selectable
              selected={elegidos.includes(nombre)}
              onSelectedChange={(elegido) => {
                setElegidos((antes) => (elegido ? [...antes, nombre] : antes.filter((otro) => otro !== nombre)));
              }}
            >
              {nombre}
            </Chip>
          ))}
        </div>
      );
    }
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Vue" }));
    await userEvent.click(canvas.getByRole("button", { name: "React" }));
    const elegidos = canvas.getAllByRole("button", { pressed: true });
    await expect(elegidos.map((chip) => chip.textContent)).toEqual(["Vue"]);
  },
};

export const SeleccionableYSePuedeQuitar: Story = {
  name: "Seleccionable y se puede quitar",
  args: { children: undefined },
  render: () => {
    function Demo() {
      const [ciudades, setCiudades] = useState(["Madrid", "Sevilla", "Bilbao"]);
      const [elegida, setElegida] = useState("Madrid");
      const lista = useRef<HTMLDivElement>(null);
      return (
        <div
          ref={lista}
          tabIndex={-1}
          role="group"
          aria-label="Ciudades"
          className="ig-flex ig-flex-wrap ig-items-center ig-gap-2 ig-rounded ig-focus-ring"
        >
          {ciudades.map((ciudad) => (
            <Chip
              key={ciudad}
              variant="brand"
              selectable
              selected={ciudad === elegida}
              onSelectedChange={(elegido) => {
                setElegida(elegido ? ciudad : "");
              }}
              onRemove={() => {
                setCiudades((antes) => antes.filter((otra) => otra !== ciudad));
                // La × se va con su chip: sin esto, el foco se perdería.
                lista.current?.focus();
              }}
            >
              {ciudad}
            </Chip>
          ))}
        </div>
      );
    }
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const sevilla = canvas.getByRole("button", { name: "Sevilla" });
    await userEvent.click(sevilla);
    await expect(sevilla).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(canvas.getByRole("button", { name: "Eliminar Bilbao" }));
    await expect(canvas.queryByRole("button", { name: "Bilbao" })).not.toBeInTheDocument();
    await expect(sevilla).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByRole("group", { name: "Ciudades" })).toHaveFocus();
  },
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
    <MatrixGrid
      variants={["neutral", ...VARIANTS_LIST]}
      renderRow={(v) => (
        <>
          <Chip variant={v as Variant} size="sm">
            sm
          </Chip>
          <Chip variant={v as Variant}>md</Chip>
          <Chip variant={v as Variant} size="lg">
            lg
          </Chip>
          <Chip variant={v as Variant} onRemove={() => {}}>
            removable
          </Chip>
          <Chip variant={v as Variant} selectable selected>
            selected
          </Chip>
          <Chip variant={v as Variant} selectable disabled>
            disabled
          </Chip>
          <Chip variant={v as Variant} selectable onRemove={() => {}}>
            selectable + removable
          </Chip>
          <Chip variant={v as Variant} selectable selected disabled onRemove={() => {}}>
            selected + removable + disabled
          </Chip>
        </>
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    const chips = canvasElement.querySelectorAll(".ig-chip");
    await expect(chips.length).toBeGreaterThan(20);
  },
};
