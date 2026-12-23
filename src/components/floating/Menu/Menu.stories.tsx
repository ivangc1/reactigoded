import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  MenuGroup,
  MenuSeparator,
  MenuLabel,
} from "./index";

const meta = {
  title: "Componentes/Menu",
  component: Menu,
  parameters: {
    docs: {
      description: {
        component:
          "Menú desplegable accesible. Compón con `MenuTrigger`, `MenuContent`, `MenuItem`, `MenuGroup`, `MenuLabel`, `MenuSeparator`. Cierra con ESC, al hacer click fuera y al salir con Tab o Shift+Tab; navegación con ↑/↓/Home/End/Enter siguiendo el patrón WAI-ARIA menu button. Con `asChild`, `MenuTrigger` y `MenuItem` son el elemento que pongas dentro: un `<Button>`, el `<Link>` de tu router…",
      },
    },
  },
  argTypes: {
    placement: {
      control: "select",
      options: ["bottom-start", "bottom", "bottom-end", "top-start", "top", "top-end"],
    },
    closeOnSelect: { control: "boolean" },
  },
  args: {
    placement: "bottom-start",
    closeOnSelect: true,
  },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  render: (args) => (
    <div style={{ minHeight: 240 }}>
      <Menu {...args}>
        <MenuTrigger>Acciones ▼</MenuTrigger>
        <MenuContent>
          <MenuItem>Editar</MenuItem>
          <MenuItem>Duplicar</MenuItem>
          <MenuItem>Compartir</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const ConDivisorYDanger: Story = {
  render: (args) => (
    <div style={{ minHeight: 240 }}>
      <Menu {...args}>
        <MenuTrigger>Más opciones ▼</MenuTrigger>
        <MenuContent>
          <MenuItem>Editar</MenuItem>
          <MenuItem>Duplicar</MenuItem>
          <MenuSeparator />
          <MenuItem variant="danger">Eliminar</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const ConHeader: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "`MenuGroup` junta items con `role=\"group\"` y toma el nombre de la `MenuLabel` que lleve dentro, sin escribir ids. El `aria-label` o el `aria-labelledby` que le pases tienen prioridad.",
      },
    },
  },
  render: (args) => (
    <div style={{ minHeight: 280 }}>
      <Menu {...args}>
        <MenuTrigger>Cuenta ▼</MenuTrigger>
        <MenuContent>
          <MenuGroup>
            <MenuLabel>Sesión</MenuLabel>
            <MenuItem href="#perfil">Perfil</MenuItem>
            <MenuItem href="#ajustes">Ajustes</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuLabel>Workspace</MenuLabel>
            <MenuItem>Equipo</MenuItem>
            <MenuItem>Facturación</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem variant="danger">Cerrar sesión</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const AlineadoDerecha: Story = {
  args: { placement: "bottom-end" },
  render: (args) => (
    <div style={{ minHeight: 240, display: "flex", justifyContent: "flex-end" }}>
      <Menu {...args}>
        <MenuTrigger>Opciones ▼</MenuTrigger>
        <MenuContent>
          <MenuItem>Compartir</MenuItem>
          <MenuItem>Exportar</MenuItem>
          <MenuItem>Imprimir</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const AbreHaciaArriba: Story = {
  args: { placement: "top-start" },
  render: (args) => (
    <div style={{ minHeight: 280, display: "flex", alignItems: "flex-end" }}>
      <Menu {...args}>
        <MenuTrigger>Acciones ▲</MenuTrigger>
        <MenuContent>
          <MenuItem>Editar</MenuItem>
          <MenuItem>Duplicar</MenuItem>
          <MenuItem>Archivar</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const OpcionElegida: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Con `checked`, el item no hace algo sino que es una opción: `role=\"menuitemradio\"` con `aria-checked`, y el lector de pantalla dice cuál está elegida. Dáselo a todas, `true` a la elegida y `false` a las demás, y mételas en un `MenuGroup`. Sin `checked`, es un `menuitem`.",
      },
    },
  },
  render: (args) => {
    function Demo() {
      const opciones = ["Más reciente", "Más antiguo", "Alfabético"] as const;
      const [orden, setOrden] = useState<(typeof opciones)[number]>("Más antiguo");
      return (
        <Menu {...args}>
          <MenuTrigger>Ordenar ▼</MenuTrigger>
          <MenuContent>
            <MenuGroup>
              <MenuLabel>Ordenar por</MenuLabel>
              {opciones.map((opcion) => (
                <MenuItem
                  key={opcion}
                  checked={orden === opcion}
                  onClick={() => {
                    setOrden(opcion);
                  }}
                >
                  {opcion}
                </MenuItem>
              ))}
            </MenuGroup>
          </MenuContent>
        </Menu>
      );
    }
    return (
      <div style={{ minHeight: 240 }}>
        <Demo />
      </div>
    );
  },
};

export const VariasOpciones: Story = {
  args: { closeOnSelect: false },
  parameters: {
    docs: {
      description: {
        story:
          "Con `multiple` en el `MenuGroup` puede haber varias opciones con `checked`: salen como `role=\"menuitemcheckbox\"`. `closeOnSelect={false}` deja el menú abierto para marcar unas cuantas.",
      },
    },
  },
  render: (args) => {
    function Demo() {
      const columnas = ["Nombre", "Fecha", "Tamaño"] as const;
      const [visibles, setVisibles] = useState<readonly string[]>(["Nombre", "Fecha"]);
      return (
        <Menu {...args}>
          <MenuTrigger>Columnas ▼</MenuTrigger>
          <MenuContent>
            <MenuGroup multiple>
              <MenuLabel>Columnas visibles</MenuLabel>
              {columnas.map((columna) => (
                <MenuItem
                  key={columna}
                  checked={visibles.includes(columna)}
                  onClick={() => {
                    setVisibles((v) =>
                      v.includes(columna) ? v.filter((c) => c !== columna) : [...v, columna],
                    );
                  }}
                >
                  {columna}
                </MenuItem>
              ))}
            </MenuGroup>
          </MenuContent>
        </Menu>
      );
    }
    return (
      <div style={{ minHeight: 240 }}>
        <Demo />
      </div>
    );
  },
};

export const Interaction: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Click en el trigger abre el menú (`aria-expanded=\"true\"`); ↓ mueve foco al primer item.",
      },
    },
    a11y: {
      // D2 (RC1 gate review beta.24): Floating UI FloatingFocusManager inyecta
      // focus-guard spans con tabindex=0 + aria-hidden=true para trap inicial
      // y tab cycling. Patrón canónico FUI/Radix — axe flag-ea como
      // aria-hidden-focus pero es comportamiento intencional documentado.
      // Suppression scoped al pattern específico, no global.
      config: {
        rules: [{ id: "aria-hidden-focus", enabled: false }],
      },
    },
  },
  render: (args) => (
    <div style={{ minHeight: 240 }}>
      <Menu {...args}>
        <MenuTrigger>Acciones ▼</MenuTrigger>
        <MenuContent>
          <MenuItem>Editar</MenuItem>
          <MenuItem>Duplicar</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: /acciones/i });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    // Tras abrir, el menu debe estar accesible (aria-controls apunta al
    // `#menuId` que ahora tiene contenido visible).
    const menuId = trigger.getAttribute("aria-controls");
    await expect(menuId).toBeTruthy();
    const menu = document.getElementById(menuId ?? "");
    await expect(menu).not.toBeNull();
    await expect(menu?.textContent ?? "").toContain("Editar");
  },
};

export const Enlaces: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Con `href`, el item es un enlace. Para los de tu router, `asChild` y su componente dentro: `<MenuItem asChild><Link to=\"/ajustes\">Ajustes</Link></MenuItem>`. Se siguen con el ratón, Enter o Espacio, y el menú se cierra.",
      },
    },
  },
  render: (args) => (
    <div style={{ minHeight: 160 }}>
      <Menu {...args}>
        <MenuTrigger>Ir a ▼</MenuTrigger>
        <MenuContent>
          <MenuItem href="#perfil">Perfil</MenuItem>
          <MenuItem asChild>
            <a href="#ajustes">Ajustes</a>
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const ItemDisabled: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Con `disabled` (o `aria-disabled`), en botón y en enlace, el item se ve apagado y no hace nada al elegirlo. Las flechas pasan por él: así quien usa teclado o lector de pantalla sabe que está. Sale como `aria-disabled=\"true\"`, sin el atributo nativo `disabled`.",
      },
    },
  },
  render: (args) => (
    <div style={{ minHeight: 240 }}>
      <Menu {...args}>
        <MenuTrigger>Acciones ▼</MenuTrigger>
        <MenuContent>
          <MenuItem>Editar</MenuItem>
          <MenuItem disabled>Duplicar (deshabilitado)</MenuItem>
          <MenuItem>Compartir</MenuItem>
          <MenuSeparator />
          <MenuItem variant="danger">Eliminar</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const HoverItemAndDanger: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Hover programático sobre item normal e item danger para que axe evalúe contraste en hover. Estados hover sub-perceptibles eran zona ciega — fondo claro + texto poco contrastante en hover puede degradar bajo umbral WCAG sin que axe lo capture en snapshot estática. Cierra capa 2.3 del debt doc.",
      },
    },
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
      },
    },
    a11y: {
      // D2: ver Interaction story para razón. FUI focus guards canon.
      config: {
        rules: [{ id: "aria-hidden-focus", enabled: false }],
      },
    },
  },
  render: () => (
    <Menu defaultOpen>
      <MenuTrigger>Menu</MenuTrigger>
      <MenuContent>
        <MenuItem>Editar</MenuItem>
        <MenuItem data-testid="hover-item">Duplicar</MenuItem>
        <MenuItem variant="danger" data-testid="hover-danger">
          Eliminar
        </MenuItem>
      </MenuContent>
    </Menu>
  ),
  play: async () => {
    // D2 post-portal: MenuContent + items viven en document.body (portal),
    // NO en canvasElement. Query global via within(document.body).
    const root = within(document.body);
    const item = root.getByTestId("hover-item");
    await userEvent.hover(item);
    await new Promise((r) => setTimeout(r, 30));
    const danger = root.getByTestId("hover-danger");
    await userEvent.hover(danger);
    await new Promise((r) => setTimeout(r, 50));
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
    a11y: {
      // D2: ver Interaction story para razón. FUI focus guards canon.
      config: {
        rules: [{ id: "aria-hidden-focus", enabled: false }],
      },
    },
  },
  render: () => (
    <div
      style={{
        display: "grid",
        gap: "3rem",
        gridTemplateColumns: "1fr 1fr",
        minHeight: 360,
      }}
    >
      <div>
        <strong>Cerrado</strong>
        <Menu>
          <MenuTrigger>Cerrado ▼</MenuTrigger>
          <MenuContent>
            <MenuItem>Editar</MenuItem>
            <MenuItem>Compartir</MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <div>
        <strong>Abierto con todos los slots</strong>
        <Menu defaultOpen>
          <MenuTrigger>Acciones ▼</MenuTrigger>
          <MenuContent>
            <MenuGroup>
              <MenuLabel>Cuenta</MenuLabel>
              <MenuItem>Perfil</MenuItem>
              <MenuItem checked>Ajustes (checked)</MenuItem>
              <MenuItem disabled>Bloqueado</MenuItem>
            </MenuGroup>
            <MenuSeparator />
            <MenuItem variant="danger">Cerrar sesión</MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <div>
        <strong>Alineado con el final</strong>
        <Menu defaultOpen placement="bottom-end">
          <MenuTrigger>Opciones del documento ▼</MenuTrigger>
          <MenuContent>
            <MenuItem>Uno</MenuItem>
            <MenuItem>Dos</MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <div>
        <strong>Hacia arriba</strong>
        <Menu defaultOpen placement="top-start">
          <MenuTrigger>Exportar ▲</MenuTrigger>
          <MenuContent>
            <MenuItem>Uno</MenuItem>
            <MenuItem>Dos</MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    // 4 wrappers .ig-menu siguen en canvas (containers del trigger).
    const dropdowns = canvasElement.querySelectorAll(".ig-menu");
    await expect(dropdowns.length).toBe(4);
    // D2 post-portal: MenuContent (role=menu) vive en document.body.
    // 3 de los 4 Menus son defaultOpen → 3 role=menu en portal global.
    // Pre-D2 contábamos `.ig-menu-open` en canvas; clase eliminada por D2.
    const opens = document.body.querySelectorAll('[role="menu"]');
    await expect(opens.length).toBe(3);
  },
};
