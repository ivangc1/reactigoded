import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { Alert } from "./Alert";
import { Button } from "@/components/Button";

const meta = {
  title: "Componentes/Alert",
  component: Alert,
  parameters: {
    docs: {
      description: {
        component:
          "Un mensaje en la página, con color, título e icono si quieres. `danger` y `warning` llevan `role=\"alert\"`; los demás, `role=\"status\"`. Con `dismissible` lleva una × que lo cierra y avisa en `onOpenChange`.",
      },
    },
  },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "success",
        "warning",
        "danger",
        "info",
        "brand",
        "secondary",
        "neutral",
      ],
    },
    dismissible: { control: "boolean" },
  },
  args: {
    variant: "info",
    title: "Sin conexión",
    children: "Vuelve a intentarlo cuando recuperes señal.",
    onOpenChange: fn(),
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Variantes: Story = {
  render: () => (
    <div className="ig-story-stack ig-story-stack--xl">
      <Alert variant="success" title="Guardado">
        Los cambios ya están guardados.
      </Alert>
      <Alert variant="warning" title="Advertencia">
        Tu plan vence en 3 días.
      </Alert>
      <Alert variant="danger" title="Error" dismissible>
        No se pudo procesar el pago.
      </Alert>
      <Alert variant="info" title="Info">
        Hay una nueva versión disponible.
      </Alert>
      <Alert variant="brand" title="Brand">
        Mensaje destacado por marca.
      </Alert>
      <Alert variant="secondary" title="Secondary">
        Variante secundaria.
      </Alert>
      <Alert variant="neutral" title="Neutral">
        Sin color, para lo que no es bueno ni malo.
      </Alert>
    </div>
  ),
};

export const ConIcono: Story = {
  name: "Con icono",
  args: {
    variant: "warning",
    icon: <span aria-hidden="true">⚠️</span>,
    title: "Atención",
    children: "Este alert tiene icono al inicio.",
  },
};

export const Dismissible: Story = {
  args: { dismissible: true, variant: "info" },
};

// La × avisa con `onOpenChange(false)` y, sin `open`, el aviso se cierra solo.
export const PruebaCerrar: Story = {
  name: "Prueba: cerrar",
  tags: ["!autodocs"],
  args: { dismissible: true, variant: "info" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/vuelve a intentarlo/i)).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: /cerrar/i }));
    await expect(args.onOpenChange).toHaveBeenCalledWith(false);
    await expect(
      canvas.queryByText(/vuelve a intentarlo/i),
    ).not.toBeInTheDocument();
  },
};

export const Controlado: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Con `open`, si se ve lo decide tu app: guárdalo en `onOpenChange`, y ponlo en `true` para que vuelva.",
      },
    },
  },
  render: () => {
    function ControlledDemo() {
      const [open, setOpen] = useState(true);
      return (
        <div className="ig-story-stack ig-story-stack--xl">
          <Alert
            variant="warning"
            title="Aviso controlado"
            dismissible
            open={open}
            onOpenChange={setOpen}
          >
            Cierra y reábrelo desde el botón.
          </Alert>
          <Button
            variant="secondary"
            onClick={() => {
              setOpen((v) => !v);
            }}
          >
            {open ? "Ocultar alerta" : "Mostrar alerta"}
          </Button>
        </div>
      );
    }
    return <ControlledDemo />;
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
    <div style={{ display: "grid", gap: "1rem" }}>
      <Alert variant="brand" title="Brand">Mensaje informativo brand.</Alert>
      <Alert variant="secondary" title="Secondary">
        Mensaje informativo secondary.
      </Alert>
      <Alert variant="success" title="Éxito">
        Operación completada correctamente.
      </Alert>
      <Alert variant="warning" title="Aviso">
        Revisa antes de continuar.
      </Alert>
      <Alert variant="danger" title="Error">
        No se pudo completar la operación.
      </Alert>
      <Alert variant="info" title="Info">
        Información adicional para el usuario.
      </Alert>
      <Alert variant="neutral" title="Neutral">
        Sin color.
      </Alert>
      <Alert variant="success" title="Con icono" icon="✓">
        Con tu icono.
      </Alert>
      <Alert variant="warning" title="Dismissible" dismissible>
        Se puede cerrar.
      </Alert>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const alerts = canvasElement.querySelectorAll(".ig-alert");
    await expect(alerts.length).toBeGreaterThanOrEqual(9);
  },
};
