import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "./index";

const meta = {
  title: "Componentes/Accordion",
  component: Accordion,
  subcomponents: { AccordionItem, AccordionTrigger, AccordionContent },
  parameters: {
    docs: {
      description: {
        component:
          "Secciones colapsables compuestas: `Accordion` + `AccordionItem` + `AccordionTrigger` + `AccordionContent`. Modo `single` (uno abierto, que se cierra al volver a pulsarlo; con `collapsible={false}` no, y su botón lleva `aria-disabled`) o `multiple`. Cada cabecera es un encabezado (`<h3>`; `headingLevel` cambia el nivel o, con `null`, lo quita) con un botón dentro. El botón lleva `aria-expanded` y `aria-controls`; el panel, `role=\"region\"`. ↑ y ↓ pasan de un botón a otro, e Inicio y Fin, a los extremos; los que tienen `disabled` se saltan.",
      },
    },
  },
  // `AccordionProps` es una unión (single | multiple) con JSDoc distinto en
  // cada rama; el docgen de servidor (Storybook 11) solo muestra el de una.
  // Estas descripciones cubren los dos modos.
  argTypes: {
    type: {
      control: "radio",
      options: ["single", "multiple"],
      description:
        'Modo: `"single"` (por defecto), solo un item abierto a la vez; `"multiple"`, cualquier número de items abiertos.',
    },
    collapsible: { control: "boolean" },
    headingLevel: { control: "select", options: [1, 2, 3, 4, 5, 6, null] },
    value: {
      description:
        'Item(s) abierto(s) (modo controlado): `string | null` con `type="single"`, `string[]` con `type="multiple"`.',
    },
    defaultValue: {
      description:
        'Item(s) abierto(s) al inicio (modo no controlado): `string | null` con `type="single"`, `string[]` con `type="multiple"`.',
    },
    onValueChange: {
      description:
        'Callback al cambiar los items abiertos: recibe `string | null` con `type="single"` y `string[]` con `type="multiple"`.',
    },
  },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = {
  args: { type: "single", defaultValue: "a" },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="a">
        <AccordionTrigger>¿Qué es reactigoded?</AccordionTrigger>
        <AccordionContent>
          Una librería de componentes React tipados con un design system propio.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>¿Cómo se instala?</AccordionTrigger>
        <AccordionContent>Con `npm install reactigoded`.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionTrigger>¿Necesita Tailwind?</AccordionTrigger>
        <AccordionContent>
          No, tiene su propio CSS (`igoded-design.css`).
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const SiempreUnoAbierto: Story = {
  args: { type: "single", defaultValue: "envio", collapsible: false },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="envio">
        <AccordionTrigger>Envío</AccordionTrigger>
        <AccordionContent>En dos días. Se cierra al abrir otra.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="pago">
        <AccordionTrigger>Pago</AccordionTrigger>
        <AccordionContent>Con tarjeta o por transferencia.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Multiple: Story = {
  args: { type: "multiple", defaultValue: ["a", "c"] },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="a">
        <AccordionTrigger>Sección 1</AccordionTrigger>
        <AccordionContent>Contenido de la primera sección.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Sección 2</AccordionTrigger>
        <AccordionContent>Contenido de la segunda sección.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionTrigger>Sección 3</AccordionTrigger>
        <AccordionContent>Contenido de la tercera sección.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const ConDisabled: Story = {
  render: () => (
    <Accordion defaultValue="a">
      <AccordionItem value="a">
        <AccordionTrigger>Disponible</AccordionTrigger>
        <AccordionContent>Este item está activo.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b" disabled>
        <AccordionTrigger>No disponible</AccordionTrigger>
        <AccordionContent>No se llega aquí.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionTrigger>También disponible</AccordionTrigger>
        <AccordionContent>Y este también.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Controlado: Story = {
  render: () => {
    const ControlledExample = () => {
      const [value, setValue] = useState<string | null>("b");
      return (
        <div className="ig-story-stack ig-story-stack--full">
          <div>
            Abierto: <strong>{value ?? "ninguno"}</strong>
          </div>
          <Accordion value={value} onValueChange={setValue}>
            <AccordionItem value="a">
              <AccordionTrigger>Item A</AccordionTrigger>
              <AccordionContent>Contenido A</AccordionContent>
            </AccordionItem>
            <AccordionItem value="b">
              <AccordionTrigger>Item B</AccordionTrigger>
              <AccordionContent>Contenido B</AccordionContent>
            </AccordionItem>
            <AccordionItem value="c">
              <AccordionTrigger>Item C</AccordionTrigger>
              <AccordionContent>Contenido C</AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      );
    };
    return <ControlledExample />;
  },
};

export const Icono: Story = {
  render: () => (
    <Accordion defaultValue="a">
      <AccordionItem value="a">
        <AccordionTrigger icon={false}>Sin icono</AccordionTrigger>
        <AccordionContent>La flecha se quita con {"`icon={false}`"}.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger icon="+">Con otro icono</AccordionTrigger>
        <AccordionContent>Vale cualquier nodo, y gira igual que la flecha.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Interaction: Story = {
  args: { type: "single" },
  parameters: {
    docs: {
      description: {
        story:
          "Pulsar una cabecera abre su panel y le pone `aria-expanded=\"true\"`. ↓ lleva el foco a la siguiente.",
      },
    },
  },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="a">
        <AccordionTrigger>Pregunta A</AccordionTrigger>
        <AccordionContent>Respuesta A</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Pregunta B</AccordionTrigger>
        <AccordionContent>Respuesta B</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const botonA = canvas.getByRole("button", { name: "Pregunta A" });
    const botonB = canvas.getByRole("button", { name: "Pregunta B" });
    await expect(botonA).toHaveAttribute("aria-expanded", "false");

    // Click expande.
    await userEvent.click(botonA);
    await expect(botonA).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText("Respuesta A")).toBeInTheDocument();

    // ↓ desde A mueve foco a B.
    botonA.focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(botonB).toHaveFocus();
  },
};

export const AllStates: Story = {
  parameters: {
    layout: "padded",
    docs: { disable: true },
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
      },
    },
  },
  render: () => (
    <div style={{ display: "grid", gap: "2rem", maxWidth: 600 }}>
      <div>
        <strong>Single</strong>
        <Accordion defaultValue="a">
          <AccordionItem value="a">
            <AccordionTrigger>Pregunta abierta</AccordionTrigger>
            <AccordionContent>Respuesta visible.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="b">
            <AccordionTrigger>Pregunta cerrada</AccordionTrigger>
            <AccordionContent>Respuesta oculta.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="c">
            <AccordionTrigger>Otra pregunta</AccordionTrigger>
            <AccordionContent>Otra respuesta.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
      <div>
        <strong>Multiple — varios abiertos</strong>
        <Accordion type="multiple" defaultValue={["a", "c"]}>
          <AccordionItem value="a">
            <AccordionTrigger>Sección A</AccordionTrigger>
            <AccordionContent>Contenido A abierto.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="b">
            <AccordionTrigger>Sección B</AccordionTrigger>
            <AccordionContent>Contenido B cerrado.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="c">
            <AccordionTrigger>Sección C</AccordionTrigger>
            <AccordionContent>Contenido C abierto.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const items = canvasElement.querySelectorAll(".ig-accordion-item");
    await expect(items.length).toBe(6);
    const open = canvasElement.querySelectorAll(".ig-accordion-item-open");
    await expect(open.length).toBe(3);
  },
};
