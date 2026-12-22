import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { Tooltip } from "./Tooltip";
import { Button } from "@/components/Button";
import {
  Dialog,
  DialogContent,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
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
    text: { control: "text" },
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
    text: "Texto del tooltip",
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
          <Tooltip key={p} text={p} placement={p}>
            <Button variant="secondary">{p}</Button>
          </Tooltip>
        ))}
      </div>
      <div className="ig-story-row ig-story-row--gap-lg">
        {(["left-start", "left", "left-end"] as const).map((p) => (
          <Tooltip key={p} text={p} placement={p}>
            <Button variant="secondary">{p}</Button>
          </Tooltip>
        ))}
        {(["right-start", "right", "right-end"] as const).map((p) => (
          <Tooltip key={p} text={p} placement={p}>
            <Button variant="secondary">{p}</Button>
          </Tooltip>
        ))}
      </div>
      <div className="ig-story-row ig-story-row--gap-lg">
        {(["bottom-start", "bottom", "bottom-end"] as const).map((p) => (
          <Tooltip key={p} text={p} placement={p}>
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
      <Tooltip text="Brand" variant="brand">
        <Button>brand</Button>
      </Tooltip>
      <Tooltip text="Success" variant="success">
        <Button variant="success">success</Button>
      </Tooltip>
      <Tooltip text="Danger" variant="danger">
        <Button variant="danger">danger</Button>
      </Tooltip>
    </div>
  ),
};

export const A11yInteraction: Story = {
  args: { text: "Eliminar elemento", placement: "top" },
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
      <Button icon aria-label="Eliminar">
        ×
      </Button>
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
          "Caso del roadmap RC1 (H-04 gate review): Tooltip dentro de un `<dialog>` con `showModal()`. Sin la prop `container` el `<FloatingPortal>` se monta en `document.body` y el tooltip queda detrás del backdrop top-layer del dialog. Pasar el elemento del dialog como `container` ancla el portal al top-layer y el tooltip aparece visible. Patrón canónico para Tooltip en Dialog, y blueprint para futuros `<Popover>`/`<HoverCard>` que tendrán la misma prop.",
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
      const [open, setOpen] = useState(false);
      // Re-render para que el container apunte al dialog real tras el
      // primer mount (el ref se asigna en el mismo paint).
      const [, force] = useState(0);
      useEffect(() => {
        force(1);
      }, []);
      const openDialog = () => {
        setOpen(true);
        dialogRef.current?.showModal();
      };
      const closeDialog = () => {
        setOpen(false);
        dialogRef.current?.close();
      };
      return (
        <>
          <Button onClick={openDialog}>Abrir dialog</Button>
          <dialog
            ref={dialogRef}
            style={{
              padding: "2rem",
              borderRadius: 8,
              border: "1px solid var(--ig-fundus, #ccc)",
              background: "var(--ig-fundus, #fff)",
              color: "var(--ig-cinis-7, #111)",
            }}
          >
            <p>
              Este Tooltip recibe <code>container={"{dialogRef.current}"}</code>.
              Su portal se ancla al top-layer del dialog y queda visible.
            </p>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <Tooltip
                text="Visible aunque el dialog cubra body"
                placement="top"
                container={dialogRef.current}
              >
                <Button>Hover me</Button>
              </Tooltip>
              <Button variant="secondary" onClick={closeDialog}>
                Cerrar
              </Button>
            </div>
            <p
              aria-hidden
              style={{ marginTop: "1rem", fontSize: 12, opacity: 0.7 }}
            >
              {open ? "(open)" : ""}
            </p>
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
          "Patrón canónico documentado en `docs/decisions/C-02-modal-tooltip-portal.md`: cuando un `<Tooltip>` vive dentro de un `<Dialog>`, el consumer DEBE pasar `container={dialogRef}` para que el portal del tooltip se ancle al top-layer del dialog. Sin esto, el portal va a `document.body` y el tooltip queda *detrás* del backdrop, invisible. Decisión consciente RC1: mantenemos esto manual para preservar la opción de migrar a context interno post-RC1 sin breaking change. Ver C-02 para criterios de re-evaluación.",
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
    function DemoModal() {
      const dialogRef = useRef<HTMLDialogElement>(null);
      const [open, setOpen] = useState(false);
      // Re-render para que `container` apunte al dialog real tras
      // el primer mount (el ref se asigna en el mismo paint).
      const [, force] = useState(0);
      useEffect(() => {
        if (open) force((n) => n + 1);
      }, [open]);
      return (
        <>
          <Button
            onClick={() => {
              setOpen(true);
            }}
          >
            Abrir Dialog
          </Button>
          {/* D6 (beta.24): Dialog compound — Provider + DialogContent.
              El ref del <dialog> se forwardea via DialogContent (no
              via Dialog Provider, que solo renderiza contexto). */}
          <Dialog
            open={open}
            onOpenChange={() => {
              setOpen(false);
            }}
          >
            <DialogContent ref={dialogRef} size="md">
              <DialogHeader>
                Confirmar acción
                <DialogClose />
              </DialogHeader>
              <DialogBody>
                <p>
                  El Tooltip de abajo recibe{" "}
                  <code>{"container={dialogRef.current}"}</code>. Su
                  portal se monta dentro del top-layer del{" "}
                  <code>{"<dialog>"}</code> y aparece visible por encima
                  del backdrop. Hover o focus en el botón.
                </p>
                <Tooltip
                  text="Esta acción no se puede deshacer"
                  placement="top"
                  container={dialogRef.current}
                >
                  <Button variant="danger">Eliminar permanente</Button>
                </Tooltip>
              </DialogBody>
              <DialogFooter>
                <DialogClose
                  aria-label="Cancelar"
                  className="ig-btn ig-btn-secondary"
                >
                  Cancelar
                </DialogClose>
                <DialogClose
                  aria-label="Aceptar"
                  className="ig-btn ig-btn-brand"
                >
                  Aceptar
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      );
    }
    return <DemoModal />;
  },
  play: async ({ canvasElement }) => {
    // H-08 (RC1): play test cruzado real Tooltip-en-Dialog.
    const canvas = within(canvasElement);
    const openBtn = canvas.getByRole("button", { name: "Abrir Dialog" });

    // (1) Abrir el Dialog — sin esto el Tooltip child no está en DOM.
    await userEvent.click(openBtn);

    // (2) El Dialog usa <dialog> nativo con top-layer; queryAll en
    //     document.body (no canvasElement) porque dialog se eleva.
    const dangerBtn = await within(document.body).findByRole("button", {
      name: "Eliminar permanente",
    });

    // (3) Hover el botón danger → Tooltip portal debe montar dentro
    //     del <dialog> (top-layer), NO en document.body. Codex P2: si
    //     `container={dialogRef.current}` regresiona, FloatingPortal
    //     cae a document.body y el tooltip queda detrás del backdrop;
    //     un assert solo sobre document.body lo dejaría pasar. Verify
    //     literal del descendant chain con dialog.querySelector.
    await userEvent.hover(dangerBtn);
    const dialogEl = document.body.querySelector("dialog");
    if (!dialogEl) throw new Error("Dialog element no encontrado");
    const tooltipInDialog = dialogEl.querySelector(".ig-tooltip");
    await expect(tooltipInDialog).not.toBeNull();
    await expect(tooltipInDialog).toHaveTextContent(
      "Esta acción no se puede deshacer",
    );

    // (4) Escape cierra el tooltip. Que el Dialog siga abierto no se puede
    //     ver aquí: este Escape es sintético y nunca dispara la petición de
    //     cierre del <dialog>. Lo comprueba, con teclado real,
    //     floating/primitives/useLayerDismiss.trusted.test.tsx.
    await userEvent.keyboard("{Escape}");
    await expect(dialogEl.querySelector(".ig-tooltip")).toBeNull();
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
        <Tooltip text="Tu nombre completo público" placement="right">
          <Button variant="secondary">Editar nombre</Button>
        </Tooltip>
      </TabsContent>
      <TabsContent value="avanzado">
        <p>Ajustes avanzados (solo expertos).</p>
        <Tooltip text="Acción irreversible — elimina cuenta" placement="right">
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
        <Tooltip text="Top" placement="top">
          <Button variant="secondary">top</Button>
        </Tooltip>
        <Tooltip text="Bottom" placement="bottom">
          <Button variant="secondary">bottom</Button>
        </Tooltip>
        <Tooltip text="Left" placement="left">
          <Button variant="secondary">left</Button>
        </Tooltip>
        <Tooltip text="Right" placement="right">
          <Button variant="secondary">right</Button>
        </Tooltip>
      </div>
      <div className="ig-story-row ig-story-row--gap-lg">
        {(
          ["brand", "secondary", "success", "warning", "danger", "info"] as const
        ).map((v) => (
          <Tooltip key={v} text={v} variant={v} placement="top">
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
      ".ig-tooltip.ig-tooltip-place-top",
    );
    await expect(portalTooltip).not.toBeNull();
    await expect(portalTooltip).toHaveTextContent("Top");

    // (3) Unhover desmonta el portal.
    await userEvent.unhover(topBtn);
    await expect(
      document.body.querySelector(".ig-tooltip.ig-tooltip-place-top"),
    ).toBeNull();
  },
};
