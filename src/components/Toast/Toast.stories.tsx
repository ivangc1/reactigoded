import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, within } from "storybook/test";
import { Toast } from "./Toast";
import { ToastProvider } from "./ToastProvider";
import { useToast } from "./ToastContext";
import type { ToastPosition } from "./ToastProvider";
import { Button } from "@/components/Button";

const meta = {
  title: "Componentes/Toast",
  component: Toast,
  subcomponents: { ToastProvider },
  parameters: {
    docs: {
      description: {
        component:
          "Un aviso breve. Pon `ToastProvider` en la raíz de tu app y lánzalos con `useToast().toast({...})`, o pinta tú un `Toast` suelto. `danger` y `warning` llevan `role=\"alert\"`; en `ToastProvider`, los demás los anuncia el contenedor, que es una región viva y está en la página desde el principio. La cuenta atrás se pausa mientras el puntero está sobre un toast o el foco está dentro. Al cerrar uno, el foco no se pierde: con teclado pasa al «Cerrar» del vecino; sin vecinos, o con el puntero, vuelve a donde estaba.",
      },
    },
  },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "neutral",
        "success",
        "warning",
        "danger",
        "info",
        "brand",
        "secondary",
      ],
    },
    dismissible: { control: "boolean" },
  },
  args: {
    variant: "neutral",
    title: "Guardado",
    children: "Los cambios se guardaron correctamente.",
    onDismiss: fn(),
  },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = { name: "Por defecto" };

export const Success: Story = { args: { variant: "success" } };
export const Warning: Story = {
  args: { variant: "warning", title: "Atención", children: "Comprueba la red." },
};
export const Danger: Story = {
  args: { variant: "danger", title: "Error", children: "Algo ha fallado." },
};
export const Info: Story = {
  args: { variant: "info", title: "Info", children: "Hay una nueva versión." },
};

export const Variantes: Story = {
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-xl">
      {(
        ["neutral", "success", "warning", "danger", "info", "brand", "secondary"] as const
      ).map((v) => (
        <Toast key={v} variant={v} title={v}>
          Toast con variant {v}.
        </Toast>
      ))}
    </div>
  ),
};

export const ConProvider: Story = {
  name: "Con ToastProvider",
  parameters: {
    docs: {
      description: {
        story:
          "`useToast().toast({ title, message, variant })` lanza uno desde cualquier sitio de la app. En un `<Toast>` suelto, el mensaje son sus `children`.",
      },
    },
  },
  render: () => (
    <ToastProvider position="top-right" defaultDuration={4000}>
      <Demo />
    </ToastProvider>
  ),
};

export const Posiciones: Story = {
  render: () => <PositionsDemo />,
};

export const Deshacer: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Un botón va en `message`, y cierra su toast con el id que devuelve `toast()`. Lleva `duration: 0`, que no se cierra solo: con teclado o lector de pantalla se tarda en llegar hasta él.",
      },
    },
  },
  render: () => (
    <ToastProvider>
      <UndoDemo />
    </ToastProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const borrar = canvas.getByRole("button", { name: "Borrar una factura" });
    await userEvent.click(borrar);
    await expect(canvas.getByText("Quedan 2")).toBeInTheDocument();

    await userEvent.tab();
    await expect(screen.getByRole("button", { name: "Deshacer" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByText("Quedan 3")).toBeInTheDocument();
    await expect(screen.queryByText("Factura borrada")).not.toBeInTheDocument();
    await expect(borrar).toHaveFocus();
  },
};

// El botón llama a `toast()` con lo que dicen los controles.
export const PruebaLanzar: Story = {
  name: "Prueba: lanzar",
  tags: ["!autodocs"],
  args: { variant: "success", title: "Lanzado" },
  render: (args) => {
    function Trigger() {
      const { toast } = useToast();
      return (
        <Button
          onClick={() => {
            toast({
              variant: args.variant,
              title: args.title,
              message: args.children,
              duration: 0,
            });
          }}
        >
          Lanzar toast
        </Button>
      );
    }
    return (
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /lanzar toast/i }));
    const toastNode = await screen.findByText("Lanzado");
    await expect(toastNode.closest(".ig-toast")).toHaveClass("ig-tone-success");
  },
};

function Demo() {
  const { toast, dismissAll } = useToast();
  return (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-2">
      <Button onClick={() => toast({ title: "Hola", variant: "neutral" })}>
        Neutral
      </Button>
      <Button
        variant="success"
        onClick={() =>
          toast({ title: "Guardado", message: "Cambios persistidos", variant: "success" })
        }
      >
        Success
      </Button>
      <Button
        variant="warning"
        onClick={() =>
          toast({ title: "Atención", message: "Sin conexión", variant: "warning" })
        }
      >
        Warning
      </Button>
      <Button
        variant="danger"
        onClick={() =>
          toast({ title: "Error", message: "Operación fallida", variant: "danger", duration: 0 })
        }
      >
        Danger (persistente)
      </Button>
      <Button variant="secondary" onClick={dismissAll}>
        Limpiar
      </Button>
    </div>
  );
}

function UndoDemo() {
  const { toast, dismiss } = useToast();
  const [facturas, setFacturas] = useState(3);
  return (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-2">
      <Button
        disabled={facturas === 0}
        onClick={() => {
          setFacturas((n) => n - 1);
          const id = toast({
            title: "Factura borrada",
            duration: 0,
            message: (
              <Button
                size="sm"
                appearance="outline"
                onClick={() => {
                  setFacturas((n) => n + 1);
                  dismiss(id);
                }}
              >
                Deshacer
              </Button>
            ),
          });
        }}
      >
        Borrar una factura
      </Button>
      <span>Quedan {facturas}</span>
    </div>
  );
}

const POSITIONS: ToastPosition[] = [
  "top-left",
  "top-center",
  "top-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
];

function PositionsDemo() {
  const [position, setPosition] = useState<ToastPosition>("top-right");
  return (
    <ToastProvider position={position}>
      <PositionButtons onPick={setPosition} />
    </ToastProvider>
  );
}

function PositionButtons({ onPick }: { onPick: (position: ToastPosition) => void }) {
  const { toast, dismissAll } = useToast();
  return (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-2">
      {POSITIONS.map((position) => (
        <Button
          key={position}
          variant="secondary"
          onClick={() => {
            dismissAll();
            onPick(position);
            toast({ title: position, variant: "info" });
          }}
        >
          {position}
        </Button>
      ))}
    </div>
  );
}

function AllVariantsTrigger() {
  const { toast } = useToast();
  const variants = ["brand", "secondary", "success", "warning", "danger", "info", "neutral"] as const;
  return (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-2">
      <Button
        onClick={() => {
          for (const v of variants) {
            toast({
              title: v.charAt(0).toUpperCase() + v.slice(1),
              message: `Toast variant ${v}`,
              variant: v,
              duration: 0,
            });
          }
        }}
      >
        Disparar todos los toasts
      </Button>
    </div>
  );
}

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
    <ToastProvider position="top-right">
      <AllVariantsTrigger />
    </ToastProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: /disparar todos los toasts/i });
    await userEvent.click(trigger);
    await new Promise((resolve) => setTimeout(resolve, 200));
    const toasts = document.querySelectorAll(".ig-toast");
    await expect(toasts.length).toBeGreaterThanOrEqual(4);
  },
};
