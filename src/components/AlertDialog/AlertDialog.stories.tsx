import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTrigger,
} from "./index";
import { Button } from "@/components/Button";

const meta = {
  title: "Componentes/AlertDialog",
  component: AlertDialog,
  subcomponents: {
    AlertDialogTrigger,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogBody,
    AlertDialogFooter,
    AlertDialogClose,
  },
  parameters: {
    docs: {
      description: {
        component:
          "Un `Dialog` que pide una decisión: borrar algo, salir sin guardar. El lector de pantalla avisa de que es importante (`role=\"alertdialog\"`) y lee también el mensaje. Pulsar fuera no lo cierra; Escape sí, como «Cancelar». Sus partes son las de `Dialog` con otro nombre.",
      },
    },
  },
  args: { defaultOpen: false, children: null },
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "Por defecto",
  parameters: {
    docs: {
      description: {
        story:
          "Hay que elegir: pulsar fuera no lo cierra. El foco va a «Cancelar», que está delante, para que un Enter de más no borre nada.",
      },
    },
  },
  render: () => (
    <AlertDialog defaultOpen={false}>
      <AlertDialogTrigger asChild>
        <Button variant="danger">Borrar permanentemente</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <h2>Confirmar borrado</h2>
        </AlertDialogHeader>
        <AlertDialogBody>
          Esta acción no se puede deshacer. Los datos seleccionados se
          eliminarán permanentemente del sistema.
        </AlertDialogBody>
        <AlertDialogFooter>
          <AlertDialogClose asChild>
            <Button variant="secondary">Cancelar</Button>
          </AlertDialogClose>
          <AlertDialogClose asChild>
            <Button variant="danger">Sí, borrar</Button>
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Borrar permanentemente" }),
    );
    const alert = await canvas.findByRole("alertdialog");
    await expect(alert).toHaveAttribute("open");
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
    <AlertDialog defaultOpen>
      <AlertDialogContent size="md">
        <AlertDialogHeader>
          Confirmar borrado
          <AlertDialogClose />
        </AlertDialogHeader>
        <AlertDialogBody>
          Esta acción no se puede deshacer. Los datos seleccionados se
          eliminarán permanentemente.
        </AlertDialogBody>
        <AlertDialogFooter>
          <AlertDialogClose asChild>
            <Button variant="secondary">Cancelar</Button>
          </AlertDialogClose>
          <AlertDialogClose asChild>
            <Button variant="danger">Sí, borrar</Button>
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const dialog = document.querySelector(
      "dialog[open].ig-dialog[role='alertdialog']",
    );
    await expect(dialog).toBeTruthy();
  },
};
