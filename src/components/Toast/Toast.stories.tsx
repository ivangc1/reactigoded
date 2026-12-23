import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { Toast } from "./Toast";
import { ToastProvider } from "./ToastProvider";
import { useToast } from "./ToastContext";
import type { ToastPosition } from "./ToastProvider";
import { Button } from "@/components/Button";

const meta = {
  title: "Componentes/Toast",
  component: Toast,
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

export const PorDefecto: Story = {};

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

export const TodasLasVariantes: Story = {
  render: () => (
    <div className="ig-story-stack ig-story-stack--lg">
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
  render: () => (
    <ToastProvider position="top-right" defaultDuration={4000}>
      <Demo />
    </ToastProvider>
  ),
};

export const Posiciones: Story = {
  render: () => (
    <ToastProvider position="bottom-center" defaultDuration={3000}>
      <PositionsDemo />
    </ToastProvider>
  ),
};

export const FireInteraction: Story = {
  args: { variant: "success", title: "Lanzado" },
  parameters: {
    docs: {
      description: {
        story:
          "Click en el botón llama a `toast()` y aparece un Toast con el color, el título y el mensaje de los controles. En `toast()` el mensaje es `message`; en `<Toast>`, `children`.",
      },
    },
  },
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
      <ToastProvider container={null}>
        <Trigger />
      </ToastProvider>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /lanzar toast/i }));
    const toastNode = await canvas.findByText("Lanzado");
    await expect(toastNode.closest(".ig-toast")).toHaveClass("ig-toast-success");
  },
};

function Demo() {
  const { toast, dismissAll } = useToast();
  return (
    <div className="ig-story-row ig-story-row--gap-sm">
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

function PositionsDemo() {
  const { toast } = useToast();
  const positions: ToastPosition[] = [
    "top-right",
    "top-left",
    "bottom-right",
    "bottom-left",
    "top-center",
    "bottom-center",
  ];
  return (
    <div className="ig-story-row ig-story-row--gap-sm">
      {positions.map((p) => (
        <Button
          key={p}
          variant="secondary"
          onClick={() =>
            toast({ title: p, message: `Toast en ${p}`, variant: "info" })
          }
        >
          {p}
        </Button>
      ))}
    </div>
  );
}

function AllVariantsTrigger() {
  const { toast } = useToast();
  const variants = ["brand", "secondary", "success", "warning", "danger", "info", "neutral"] as const;
  return (
    <div className="ig-story-row ig-story-row--gap-sm">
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
