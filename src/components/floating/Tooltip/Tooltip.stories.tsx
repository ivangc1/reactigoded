import { useRef } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { Tooltip } from "./Tooltip";
import { Button, IconButton } from "@/components/Button";
import {
  Dialog,
  DialogContent,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from "@/components/Dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/Tabs";

const VARIANTES = ["neutral", "brand", "secondary", "success", "warning", "danger", "info"] as const;

/** Con sitio alrededor, para que salga por el lado que se pide. */
const MARCO = "ig-grid ig-place-items-center ig-rounded-lg ig-border ig-border-dashed ig-border-subtle ig-bg-surface";

const meta = {
  title: "Componentes/Tooltip",
  component: Tooltip,
  parameters: {
    docs: {
      description: {
        component:
          "Una ayuda breve al pasar el puntero por un elemento o al enfocarlo, que se va con Escape. Si no cabe donde se pide, sale por el otro lado. El puntero puede ir del elemento a la burbuja sin que se cierre, y con el foco del teclado sigue abierta aunque el puntero se vaya. El lector de pantalla la lee como descripción del elemento, con la burbuja a la vista o sin ella.",
      },
    },
  },
  argTypes: {
    content: { control: "text" },
    placement: {
      control: "select",
      options: [
        "top",
        "top-start",
        "top-end",
        "right",
        "right-start",
        "right-end",
        "bottom",
        "bottom-start",
        "bottom-end",
        "left",
        "left-start",
        "left-end",
      ],
    },
    variant: {
      control: "select",
      options: VARIANTES,
    },
  },
  args: {
    content: "Texto del tooltip",
    placement: "top",
    variant: "neutral",
    children: <Button>Pasa por encima</Button>,
  },
  decorators: [
    (Story) => (
      <div className={`${MARCO} ig-min-h-56 ig-p-12`}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "Por defecto",
  render: (args) => (
    <Tooltip {...args}>
      <Button>Pasa por encima</Button>
    </Tooltip>
  ),
};

export const Placements: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Los cuatro lados y, en cada uno, centrada (`top`) o alineada con el principio (`top-start`) o el final (`top-end`) de lo que envuelve. Si ahí no cabe, sale por el otro lado.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className={`${MARCO} ig-min-h-80 ig-p-16`}>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="ig-grid ig-gap-4 ig-max-w-sm">
      <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-6">
        {(["top-start", "top", "top-end"] as const).map((p) => (
          <Tooltip key={p} content={p} placement={p}>
            <Button variant="secondary">{p}</Button>
          </Tooltip>
        ))}
      </div>
      <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-6">
        {(["left-start", "left", "left-end"] as const).map((p) => (
          <Tooltip key={p} content={p} placement={p}>
            <Button variant="secondary">{p}</Button>
          </Tooltip>
        ))}
        {(["right-start", "right", "right-end"] as const).map((p) => (
          <Tooltip key={p} content={p} placement={p}>
            <Button variant="secondary">{p}</Button>
          </Tooltip>
        ))}
      </div>
      <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-6">
        {(["bottom-start", "bottom", "bottom-end"] as const).map((p) => (
          <Tooltip key={p} content={p} placement={p}>
            <Button variant="secondary">{p}</Button>
          </Tooltip>
        ))}
      </div>
    </div>
  ),
};

export const Variantes: Story = {
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
      {VARIANTES.map((variant) => (
        <Tooltip key={variant} content="Se borra para siempre" variant={variant}>
          <Button variant={variant}>{variant}</Button>
        </Tooltip>
      ))}
    </div>
  ),
};

export const EnUnBotonDeIcono: Story = {
  name: "En un botón de icono",
  args: { content: "Eliminar elemento", placement: "top" },
  parameters: {
    docs: {
      description: {
        story:
          "La ayuda es la descripción (`aria-describedby`) del botón, también cuando no se ve. No le da nombre: un botón de solo icono necesita además su `aria-label`.",
      },
    },
  },
  render: (args) => (
    <Tooltip {...args}>
      <IconButton aria-label="Eliminar">×</IconButton>
    </Tooltip>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const btn = canvas.getByRole("button", { name: "Eliminar" });
    await expect(btn).toHaveAccessibleDescription("Eliminar elemento");
    await userEvent.hover(btn);
    await expect(document.querySelector(".ig-tooltip")).toHaveTextContent("Eliminar elemento");
    await userEvent.keyboard("{Escape}");
    await expect(document.querySelector(".ig-tooltip")).toBeNull();
    await expect(btn).toHaveAccessibleDescription("Eliminar elemento");
  },
};

export const EnUnDialogTuyo: Story = {
  name: "En un diálogo tuyo",
  parameters: {
    docs: {
      description: {
        story:
          "En un `<dialog>` tuyo, que no es el `Dialog` del DS, pásale en `container` la ref del `<dialog>`: colgada de `document.body`, la burbuja quedaría detrás de él. También sirve para un shadow root y para un `<iframe>`.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className={`${MARCO} ig-min-h-80 ig-p-16`}>
        <Story />
      </div>
    ),
  ],
  render: () => {
    function DemoDialog() {
      const dialogRef = useRef<HTMLDialogElement>(null);
      return (
        <>
          <Button onClick={() => dialogRef.current?.showModal()}>
            Abrir dialog
          </Button>
          <dialog
            ref={dialogRef}
            style={{
              padding: "2rem",
              borderRadius: 8,
              border: "1px solid var(--ig-border-default)",
              background: "var(--ig-bg-elevated)",
              color: "var(--ig-text-body)",
            }}
          >
            <p>
              Este Tooltip recibe <code>{"container={dialogRef}"}</code>.
            </p>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <Tooltip
                content="Se ve por encima del dialog"
                container={dialogRef}
              >
                <Button>Pasa por encima</Button>
              </Tooltip>
              <Button
                variant="secondary"
                onClick={() => dialogRef.current?.close()}
              >
                Cerrar
              </Button>
            </div>
          </dialog>
        </>
      );
    }
    return <DemoDialog />;
  },
};

export const EnUnDialog: Story = {
  name: "En un Dialog",
  parameters: {
    docs: {
      description: {
        story:
          "Dentro de un `Dialog` no hay que hacer nada: la burbuja se monta en el propio diálogo y se ve por encima, sin recortes.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className={`${MARCO} ig-min-h-80 ig-p-16`}>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Abrir Dialog</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          Confirmar acción
          <DialogClose />
        </DialogHeader>
        <DialogBody>
          <Tooltip content="Esta acción no se puede deshacer">
            <Button variant="danger">Eliminar permanente</Button>
          </Tooltip>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Cancelar</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>Aceptar</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Abrir Dialog" }),
    );
    const boton = await within(document.body).findByRole("button", {
      name: "Eliminar permanente",
    });
    await userEvent.hover(boton);
    const burbuja = () => boton.closest("dialog")?.querySelector(".ig-tooltip");
    await expect(burbuja()).toHaveTextContent("Esta acción no se puede deshacer");
    // Que el Dialog siga abierto lo comprueba, con teclado de verdad,
    // floating/primitives/useLayerDismiss.trusted.test.tsx.
    await userEvent.keyboard("{Escape}");
    await expect(burbuja()).toBeNull();
  },
};

export const EnUnasTabs: Story = {
  name: "En unas Tabs",
  parameters: {
    docs: {
      description: {
        story:
          "Al cambiar de pestaña, la ayuda de lo que ya no está se va con ello.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className={`${MARCO} ig-min-h-80 ig-p-16`}>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Tabs defaultValue="general">
      <TabsList>
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="avanzado">Avanzado</TabsTrigger>
      </TabsList>
      <TabsContent value="general">
        <p>Ajustes generales del perfil.</p>
        <Tooltip content="Tu nombre completo público" placement="right">
          <Button variant="secondary">Editar nombre</Button>
        </Tooltip>
      </TabsContent>
      <TabsContent value="avanzado">
        <p>Ajustes avanzados (solo expertos).</p>
        <Tooltip content="Acción irreversible — elimina cuenta" placement="right">
          <Button variant="danger">Eliminar cuenta</Button>
        </Tooltip>
      </TabsContent>
    </Tabs>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const editBtn = canvas.getByRole("button", { name: "Editar nombre" });
    await userEvent.hover(editBtn);
    await expect(document.body.querySelector(".ig-tooltip")).not.toBeNull();
    await expect(
      document.body.querySelector(".ig-tooltip"),
    ).toHaveTextContent("Tu nombre completo público");
    await userEvent.unhover(editBtn);

    const avanzadoTab = canvas.getByRole("tab", { name: "Avanzado" });
    await userEvent.click(avanzadoTab);
    await expect(
      canvas.queryByRole("button", { name: "Editar nombre" }),
    ).not.toBeInTheDocument();

    const dangerBtn = canvas.getByRole("button", { name: "Eliminar cuenta" });
    await userEvent.hover(dangerBtn);
    const portalTooltip = document.body.querySelector(".ig-tooltip");
    await expect(portalTooltip).not.toBeNull();
    await expect(portalTooltip).toHaveTextContent(
      "Acción irreversible — elimina cuenta",
    );

    await userEvent.keyboard("{Escape}");
    await expect(document.body.querySelector(".ig-tooltip")).toBeNull();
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
  decorators: [
    (Story) => (
      <div className={`${MARCO} ig-min-h-80 ig-p-16`}>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div style={{ display: "grid", gap: "2rem" }}>
      <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-6">
        <Tooltip content="Top" placement="top">
          <Button variant="secondary">top</Button>
        </Tooltip>
        <Tooltip content="Bottom" placement="bottom">
          <Button variant="secondary">bottom</Button>
        </Tooltip>
        <Tooltip content="Left" placement="left">
          <Button variant="secondary">left</Button>
        </Tooltip>
        <Tooltip content="Right" placement="right">
          <Button variant="secondary">right</Button>
        </Tooltip>
      </div>
      <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-6">
        {VARIANTES.map((v) => (
          <Tooltip key={v} content={v} variant={v} placement="top">
            <Button variant={v}>{v}</Button>
          </Tooltip>
        ))}
      </div>
      {/* Las burbujas, sueltas: de las de arriba no se ve ninguna hasta que se señala su botón. */}
      <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-6">
        {VARIANTES.map((v) => (
          <span key={v} className={v === "neutral" ? "ig-tooltip" : `ig-tooltip ig-tone-${v}`}>
            Se borra para siempre
          </span>
        ))}
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    // Por su papel: las sueltas no lo llevan.
    const pagina = within(document.body);
    const topBtn = within(canvasElement).getByRole("button", { name: "top" });
    await userEvent.hover(topBtn);
    await expect(pagina.getByRole("tooltip")).toHaveTextContent("Top");
    await userEvent.unhover(topBtn);
    await expect(pagina.queryByRole("tooltip")).not.toBeInTheDocument();
  },
};
