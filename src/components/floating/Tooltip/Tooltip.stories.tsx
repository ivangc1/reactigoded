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

const meta = {
  title: "Componentes/Tooltip",
  component: Tooltip,
  parameters: {
    docs: {
      description: {
        component:
          "Tooltip flotante con `@floating-ui/react`: posiciona el contenedor con `autoUpdate` + middlewares `flip` / `offset` / `shift`, monta en `<FloatingPortal>` y orquesta apertura por hover/focus + dismiss (Esc) vía `useInteractions`. El puntero puede pasar del trigger a la burbuja sin que se cierre, y con el foco del teclado en el trigger sigue abierta aunque el puntero se vaya (WCAG 1.4.13); su contenido va `inert`. Para a11y siempre inyecta `aria-describedby` apuntando a un `<span role=\"tooltip\">` sr-only adyacente al trigger — la descripción queda accesible al SR incluso antes de abrir el portal visual.",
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
      options: [
        undefined,
        "brand",
        "secondary",
        "success",
        "warning",
        "danger",
        "info",
      ],
    },
  },
  args: {
    content: "Texto del tooltip",
    placement: "top",
    children: <Button>Hover me</Button>,
  },
  // El tooltip flota fuera del trigger; necesita espacio en todos los lados
  // para no recortarse contra el borde del iframe. `ig-story-frame` aporta
  // padding generoso + min-height + un marco discreto.
  decorators: [
    (Story) => (
      <div className="ig-story-frame">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  render: (args) => (
    <Tooltip {...args}>
      <Button>Hover me</Button>
    </Tooltip>
  ),
};

export const Placements: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Los 12 placements de Floating UI: 4 sides (`top`, `right`, `bottom`, `left`) × 3 alignments (base, `-start`, `-end`). El `-start`/`-end` controla el offset de la flecha respecto al anchor.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="ig-story-frame ig-story-frame--lg">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="ig-story-stack ig-story-stack--md">
      <div className="ig-story-row ig-story-row--gap-lg">
        {(["top-start", "top", "top-end"] as const).map((p) => (
          <Tooltip key={p} content={p} placement={p}>
            <Button variant="secondary">{p}</Button>
          </Tooltip>
        ))}
      </div>
      <div className="ig-story-row ig-story-row--gap-lg">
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
      <div className="ig-story-row ig-story-row--gap-lg">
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
    <div className="ig-story-row">
      <Tooltip content="Brand" variant="brand">
        <Button>brand</Button>
      </Tooltip>
      <Tooltip content="Success" variant="success">
        <Button variant="success">success</Button>
      </Tooltip>
      <Tooltip content="Danger" variant="danger">
        <Button variant="danger">danger</Button>
      </Tooltip>
    </div>
  ),
};

export const A11yInteraction: Story = {
  args: { content: "Eliminar elemento", placement: "top" },
  parameters: {
    docs: {
      description: {
        story:
          "El child recibe `aria-describedby` apuntando al `<span role=\"tooltip\">` sr-only. Verifica enlace para SR sin necesidad de hover.",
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
    // (1) aria-describedby siempre presente: el sr-only role="tooltip"
    //     vive en el DOM aunque el portal visual no esté montado.
    const describedBy = btn.getAttribute("aria-describedby");
    await expect(describedBy).toBeTruthy();
    const srOnly = canvas.getByRole("tooltip", { hidden: true });
    await expect(srOnly.id).toBe(describedBy);
    await expect(srOnly).toHaveTextContent("Eliminar elemento");

    // (2) Hover monta el portal en document.body (no en canvasElement).
    await userEvent.hover(btn);
    const portalTooltip = document.body.querySelector(".ig-tooltip");
    await expect(portalTooltip).not.toBeNull();
    await expect(portalTooltip).toHaveTextContent("Eliminar elemento");

    // (3) Escape cierra el portal (useDismiss bubbles.escapeKey true).
    await userEvent.keyboard("{Escape}");
    await expect(document.body.querySelector(".ig-tooltip")).toBeNull();

    // (4) El sr-only persiste tras cerrar — sigue siendo el referente
    //     estable de aria-describedby.
    await expect(canvas.getByRole("tooltip", { hidden: true })).toBeInTheDocument();
  },
};

export const WithCustomContainer: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "En un `<dialog>` tuyo, que no es el `Dialog` del DS, pásale en `container` la ref del `<dialog>`: colgada de `document.body`, la burbuja quedaría detrás de él. También sirve para un shadow root.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="ig-story-frame ig-story-frame--lg">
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
                <Button>Hover me</Button>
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

export const TooltipDentroDeModal: Story = {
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
      <div className="ig-story-frame ig-story-frame--lg">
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

export const TooltipDentroDeTabs: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Story cruzada H-08 (RC1 gate review): Tooltip envolviendo un control dentro de un `TabsContent`. Verifica que el portal funciona correctamente cuando el panel activo cambia: el Tooltip del panel inactivo NO debe aparecer en `document.body` (su content no se renderiza), y el del panel activo SÍ. Patrón usado para iconos de ayuda en formularios tab-eados.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="ig-story-frame ig-story-frame--lg">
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
    // H-08 (RC1): play test cruzado real Tooltip-en-Tabs.
    const canvas = within(canvasElement);

    // (1) Panel "general" activo por defecto: hover sobre su tooltip
    //     trigger monta el portal.
    const editBtn = canvas.getByRole("button", { name: "Editar nombre" });
    await userEvent.hover(editBtn);
    await expect(document.body.querySelector(".ig-tooltip")).not.toBeNull();
    await expect(
      document.body.querySelector(".ig-tooltip"),
    ).toHaveTextContent("Tu nombre completo público");
    await userEvent.unhover(editBtn);

    // (2) Cambiar a panel "avanzado" — el botón "Editar nombre" sale
    //     del DOM (TabsContent keepMounted=false por defecto).
    const avanzadoTab = canvas.getByRole("tab", { name: "Avanzado" });
    await userEvent.click(avanzadoTab);
    await expect(
      canvas.queryByRole("button", { name: "Editar nombre" }),
    ).not.toBeInTheDocument();

    // (3) Hover sobre el botón danger del nuevo panel monta su
    //     tooltip propio (sin restos del anterior en document.body).
    const dangerBtn = canvas.getByRole("button", { name: "Eliminar cuenta" });
    await userEvent.hover(dangerBtn);
    const portalTooltip = document.body.querySelector(".ig-tooltip");
    await expect(portalTooltip).not.toBeNull();
    await expect(portalTooltip).toHaveTextContent(
      "Acción irreversible — elimina cuenta",
    );

    // (4) Escape cierra el tooltip.
    await userEvent.keyboard("{Escape}");
    await expect(document.body.querySelector(".ig-tooltip")).toBeNull();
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
  decorators: [
    (Story) => (
      <div className="ig-story-frame ig-story-frame--lg">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div style={{ display: "grid", gap: "2rem" }}>
      <div className="ig-story-row ig-story-row--gap-lg">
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
      <div className="ig-story-row ig-story-row--gap-lg">
        {(
          ["brand", "secondary", "success", "warning", "danger", "info"] as const
        ).map((v) => (
          <Tooltip key={v} content={v} variant={v} placement="top">
            <Button variant={v}>{v}</Button>
          </Tooltip>
        ))}
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    // H-08 (RC1): play test reescrito para no ser placebo (counting spans).
    // (1) Sr-only persistentes: una instancia por Tooltip — referentes
    //     estables de aria-describedby.
    const srOnlies = canvasElement.querySelectorAll(
      '.ig-sr-only[role="tooltip"]',
    );
    await expect(srOnlies.length).toBeGreaterThanOrEqual(10);

    // (2) Hover real sobre uno de los botones — verifica que el portal
    //     monta en document.body con la clase + texto correctos.
    const canvas = within(canvasElement);
    const topBtn = canvas.getByRole("button", { name: "top" });
    await userEvent.hover(topBtn);
    const portalTooltip = document.body.querySelector(
      ".ig-tooltip",
    );
    await expect(portalTooltip).not.toBeNull();
    await expect(portalTooltip).toHaveTextContent("Top");

    // (3) Unhover desmonta el portal.
    await userEvent.unhover(topBtn);
    await expect(
      document.body.querySelector(".ig-tooltip"),
    ).toBeNull();
  },
};
