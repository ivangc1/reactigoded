import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
  Accordion,
  AccordionItem,
  AccordionHeader,
  AccordionContent,
} from "./index";

const meta = {
  title: "Componentes/Accordion",
  component: Accordion,
  parameters: {
    docs: {
      description: {
        component:
          "Secciones colapsables compuestas: `Accordion` + `AccordionItem` + `AccordionHeader` + `AccordionContent`. Modo `single` (uno abierto, opcionalmente `collapsible`; si no lo es, la cabecera abierta lleva `aria-disabled`) o `multiple`. Cada cabecera es un encabezado (`<h3>`; `headingLevel` cambia el nivel o, con `null`, lo quita) con un botón dentro. Headers con `aria-expanded`/`aria-controls`, panels con `role=\"region\"`. Keyboard nav: ↑/↓ ciclan entre headers, Home/End extremos; items `disabled` se saltan.",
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
  args: { type: "single", defaultValue: "a", collapsible: true },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="a">
        <AccordionHeader>¿Qué es reactigoded?</AccordionHeader>
        <AccordionContent>
          Una librería de componentes React tipados con un design system propio.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionHeader>¿Cómo se instala?</AccordionHeader>
        <AccordionContent>Próximamente como paquete npm privado.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionHeader>¿Necesita Tailwind?</AccordionHeader>
        <AccordionContent>
          No, tiene su propio CSS (`igoded-design.css`).
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Multiple: Story = {
  args: { type: "multiple", defaultValue: ["a", "c"] },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="a">
        <AccordionHeader>Sección 1</AccordionHeader>
        <AccordionContent>Contenido de la primera sección.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionHeader>Sección 2</AccordionHeader>
        <AccordionContent>Contenido de la segunda sección.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionHeader>Sección 3</AccordionHeader>
        <AccordionContent>Contenido de la tercera sección.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const ConDisabled: Story = {
  render: () => (
    <Accordion type="single" defaultValue="a" collapsible>
      <AccordionItem value="a">
        <AccordionHeader>Disponible</AccordionHeader>
        <AccordionContent>Este item está activo.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionHeader disabled>No disponible</AccordionHeader>
        <AccordionContent>No se llega aquí.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionHeader>También disponible</AccordionHeader>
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
          <Accordion
            type="single"
            collapsible
            value={value}
            onValueChange={setValue}
          >
            <AccordionItem value="a">
              <AccordionHeader>Item A</AccordionHeader>
              <AccordionContent>Contenido A</AccordionContent>
            </AccordionItem>
            <AccordionItem value="b">
              <AccordionHeader>Item B</AccordionHeader>
              <AccordionContent>Contenido B</AccordionContent>
            </AccordionItem>
            <AccordionItem value="c">
              <AccordionHeader>Item C</AccordionHeader>
              <AccordionContent>Contenido C</AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      );
    };
    return <ControlledExample />;
  },
};

export const SinIcono: Story = {
  render: () => (
    <Accordion type="single" defaultValue="a" collapsible>
      <AccordionItem value="a">
        <AccordionHeader hideIcon>Header sin icono</AccordionHeader>
        <AccordionContent>El icono ▼ se oculta con `hideIcon`.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionHeader icon="+">Header con icono custom</AccordionHeader>
        <AccordionContent>Se puede pasar cualquier ReactNode como `icon`.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const Interaction: Story = {
  args: { type: "single", collapsible: true },
  parameters: {
    docs: {
      description: {
        story:
          "Click en un header expande el panel y aplica `aria-expanded=\"true\"`. Keyboard ↓ mueve foco al siguiente header.",
      },
    },
  },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="a">
        <AccordionHeader>Pregunta A</AccordionHeader>
        <AccordionContent>Respuesta A</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionHeader>Pregunta B</AccordionHeader>
        <AccordionContent>Respuesta B</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const headerA = canvas.getByRole("button", { name: "Pregunta A" });
    const headerB = canvas.getByRole("button", { name: "Pregunta B" });
    await expect(headerA).toHaveAttribute("aria-expanded", "false");

    // Click expande.
    await userEvent.click(headerA);
    await expect(headerA).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText("Respuesta A")).toBeInTheDocument();

    // ↓ desde A mueve foco a B.
    headerA.focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(headerB).toHaveFocus();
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
        <strong>Single — collapsible</strong>
        <Accordion type="single" defaultValue="a" collapsible>
          <AccordionItem value="a">
            <AccordionHeader>Pregunta abierta</AccordionHeader>
            <AccordionContent>Respuesta visible.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="b">
            <AccordionHeader>Pregunta cerrada</AccordionHeader>
            <AccordionContent>Respuesta oculta.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="c">
            <AccordionHeader>Otra pregunta</AccordionHeader>
            <AccordionContent>Otra respuesta.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
      <div>
        <strong>Multiple — varios abiertos</strong>
        <Accordion type="multiple" defaultValue={["a", "c"]}>
          <AccordionItem value="a">
            <AccordionHeader>Sección A</AccordionHeader>
            <AccordionContent>Contenido A abierto.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="b">
            <AccordionHeader>Sección B</AccordionHeader>
            <AccordionContent>Contenido B cerrado.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="c">
            <AccordionHeader>Sección C</AccordionHeader>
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
