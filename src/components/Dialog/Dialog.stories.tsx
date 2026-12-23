import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { Dialog } from "./Dialog";
import { DialogContent } from "./DialogContent";
import { DialogTrigger } from "./DialogTrigger";
import { DialogHeader } from "./DialogHeader";
import { DialogBody } from "./DialogBody";
import { DialogFooter } from "./DialogFooter";
import { DialogClose } from "./DialogClose";
import { Button } from "@/components/Button";
import { Textarea } from "@/components/Textarea";

const meta = {
  title: "Componentes/Dialog",
  component: Dialog,
  subcomponents: { DialogTrigger, DialogContent, DialogHeader, DialogBody, DialogFooter, DialogClose },
  parameters: {
    docs: {
      description: {
        component:
          "Una ventana que tapa la página hasta que se cierra. La abre `DialogTrigger` y la cierran `DialogClose`, Escape o pulsar fuera; mientras, lo de detrás no se puede tocar ni desplazar. `DialogContent` es el `<dialog>` del navegador: el foco entra al abrirlo y, al cerrarlo, vuelve a lo que lo abrió. Compón con `DialogHeader`, `DialogBody` y `DialogFooter`. Con `asChild`, `DialogTrigger` y `DialogClose` son el botón que pongas dentro.",
      },
    },
  },
  args: { defaultOpen: false, children: null },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Se lleva solo: `DialogTrigger` lo abre y `DialogClose` lo cierra, sin escribir ningún estado.",
      },
    },
  },
  render: () => (
    <Dialog defaultOpen={false}>
      <DialogTrigger asChild>
        <Button variant="brand">Abrir modal</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <h2>Confirmar acción</h2>
          <DialogClose />
        </DialogHeader>
        <DialogBody>
          <p>
            ¿Seguro que quieres continuar? Esta acción no se puede deshacer.
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Cancelar</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="brand">Aceptar</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const Tallas: Story = {
  render: () => {
    const [size, setSize] = useState<
      "sm" | "md" | "lg" | "xl" | "full" | null
    >(null);
    return (
      <>
        <div className="ig-story-row ig-story-row--gap-sm">
          {(["sm", "md", "lg", "xl", "full"] as const).map((s) => (
            <Button key={s} variant="secondary" onClick={() => { setSize(s); }}>
              {s}
            </Button>
          ))}
        </div>
        <Dialog
          open={size !== null}
          onOpenChange={() => {
            setSize(null);
          }}
        >
          <DialogContent size={size ?? "md"}>
            <DialogHeader>
              <h2>Tamaño: {size}</h2>
              <DialogClose />
            </DialogHeader>
            <DialogBody>
              <p>Dialog de tamaño {size}.</p>
            </DialogBody>
          </DialogContent>
        </Dialog>
      </>
    );
  },
};

export const BackdropBlur: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "`backdrop` cambia el fondo que tapa la página. Con `\"blur\"`, se ve desenfocada.",
      },
    },
  },
  render: () => (
    <Dialog defaultOpen={false}>
      <DialogTrigger asChild>
        <Button>Dialog con backdrop blur</Button>
      </DialogTrigger>
      <DialogContent backdrop="blur">
        <DialogHeader>
          <h2>Backdrop con blur</h2>
          <DialogClose />
        </DialogHeader>
        <DialogBody>
          <p>Detrás del modal hay un blur de 8px.</p>
        </DialogBody>
      </DialogContent>
    </Dialog>
  ),
};

export const ConservaLoEscrito: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Lo de dentro se monta al abrir y se quita al cerrar: cada vez se empieza de cero. Con `keepMounted` en `DialogContent` se queda montado, y al volver a abrir sigue lo escrito.",
      },
    },
  },
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="brand">Escribir un comentario</Button>
      </DialogTrigger>
      <DialogContent keepMounted>
        <DialogHeader>
          <h2>Comentario</h2>
          <DialogClose />
        </DialogHeader>
        <DialogBody>
          <Textarea aria-label="Comentario" />
        </DialogBody>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Escribir un comentario" }));
    await userEvent.type(await canvas.findByRole("textbox"), "A medias");
    await userEvent.click(canvas.getByRole("button", { name: "Cerrar" }));
    await userEvent.click(canvas.getByRole("button", { name: "Escribir un comentario" }));
    await expect(await canvas.findByRole("textbox")).toHaveValue("A medias");
  },
};

export const Loading: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Mientras guarda, `loading` lo atenúa y no deja pulsar ni enviar nada de dentro, tampoco con el teclado.",
      },
    },
  },
  render: () => {
    const Demo = () => {
      const [loading, setLoading] = useState(false);
      return (
        <Dialog defaultOpen={false}>
          <DialogTrigger
            asChild
            onClick={() => {
              setLoading(false);
            }}
          >
            <Button>Abrir modal con loading</Button>
          </DialogTrigger>
          <DialogContent loading={loading}>
            <DialogHeader>
              <h2>Procesando…</h2>
              <DialogClose />
            </DialogHeader>
            <DialogBody>
              <p>
                Pulsa el botón para simular un envío de 2 segundos. El modal
                queda en estado <code>loading</code>.
              </p>
            </DialogBody>
            <DialogFooter>
              <Button
                loading={loading}
                onClick={() => {
                  setLoading(true);
                  setTimeout(() => {
                    setLoading(false);
                  }, 2000);
                }}
              >
                Confirmar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );
    };
    return <Demo />;
  },
};

export const SoloLoCierraElBoton: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Con `closeOnBackdrop={false}` y `closeOnEsc={false}` no lo cierran ni pulsar fuera ni Escape: solo el botón.",
      },
    },
  },
  render: () => (
    <Dialog defaultOpen={false}>
      <DialogTrigger asChild>
        <Button>Dialog "obligatorio"</Button>
      </DialogTrigger>
      <DialogContent closeOnBackdrop={false} closeOnEsc={false}>
        <DialogHeader>
          <h2>Confirmación obligatoria</h2>
        </DialogHeader>
        <DialogBody>
          <p>
            Este modal no se cierra con ESC ni clicando fuera. Solo con el
            botón.
          </p>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="brand">Entendido</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const PruebaAbrir: Story = {
  tags: ["!autodocs"],
  render: () => (
    <Dialog defaultOpen={false}>
      <DialogTrigger>Abrir</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <h2>Diálogo de prueba</h2>
        </DialogHeader>
        <DialogBody>Contenido</DialogBody>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Abrir" }));
    const dialog = await canvas.findByRole("dialog");
    await expect(dialog).toHaveAttribute("open");
    const labelledBy = dialog.getAttribute("aria-labelledby");
    await expect(labelledBy).toBeTruthy();
  },
};

export const AllStates: Story = {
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
    <Dialog defaultOpen>
      <DialogContent size="md">
        <DialogHeader>
          Confirmar acción
          <DialogClose />
        </DialogHeader>
        <DialogBody>
          ¿Seguro que quieres continuar? Esta acción afecta a 3 elementos.
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary">Cancelar</Button>
          <Button variant="brand">Aceptar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  play: async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const dialog = document.querySelector("dialog[open].ig-dialog");
    await expect(dialog).toBeTruthy();
    const header = document.querySelector(".ig-dialog-header");
    await expect(header).toBeTruthy();
  },
};
