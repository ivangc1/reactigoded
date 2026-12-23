import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
  Menu,
  MenuTrigger,
  MenuContent,
  MenuDivider,
  MenuItem,
  MenuGroup,
  MenuLabel,
} from "./index";

const meta = {
  title: "Componentes/Menu",
  component: Menu,
  subcomponents: { MenuTrigger, MenuContent, MenuItem, MenuGroup, MenuLabel, MenuDivider },
  parameters: {
    docs: {
      description: {
        component:
          "Un botón que abre una lista de cosas que hacer, o de opciones entre las que elegir. Con el teclado: ↑ y ↓ la recorren, Inicio y Fin van a los extremos, una letra lleva al que empieza por ella, y Enter o Espacio lo eligen. Se cierra al elegir, con Escape, al salir con Tab y al pulsar fuera. Compón con `MenuTrigger`, `MenuContent`, `MenuItem`, `MenuGroup`, `MenuLabel` y `MenuDivider`. Con `asChild`, `MenuTrigger` y `MenuItem` son el elemento que pongas dentro: un `Button`, el `Link` de tu router…",
      },
    },
  },
  argTypes: {
    placement: {
      control: "select",
      options: ["bottom", "top", "right", "left"].flatMap((lado) => [`${lado}-start`, lado, `${lado}-end`]),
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
  name: "Por defecto",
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

export const ConSeparador: Story = {
  name: "Con separador",
  render: (args) => (
    <div style={{ minHeight: 240 }}>
      <Menu {...args}>
        <MenuTrigger>Más opciones ▼</MenuTrigger>
        <MenuContent>
          <MenuItem>Editar</MenuItem>
          <MenuItem>Duplicar</MenuItem>
          <MenuDivider />
          <MenuItem variant="danger">Eliminar</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const ConGrupos: Story = {
  name: "Con grupos",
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
          <MenuDivider />
          <MenuGroup>
            <MenuLabel>Workspace</MenuLabel>
            <MenuItem>Equipo</MenuItem>
            <MenuItem>Facturación</MenuItem>
          </MenuGroup>
          <MenuDivider />
          <MenuItem variant="danger">Cerrar sesión</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

export const AlineadoDerecha: Story = {
  name: "Alineado a la derecha",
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
  name: "Abre hacia arriba",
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
  name: "Opción elegida",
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
  name: "Varias opciones",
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

export const PruebaPulsar: Story = {
  name: "Prueba: pulsar",
  tags: ["!autodocs"],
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

export const Deshabilitado: Story = {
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
          <MenuDivider />
          <MenuItem variant="danger">Eliminar</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

// Con el puntero encima cambia el fondo del item, y el texto se tiene que leer igual, también
// el de los que van en rojo.
export const PruebaPuntero: Story = {
  name: "Prueba: puntero",
  tags: ["!autodocs"],
  parameters: {
    chromatic: {
      modes: {
        light: { theme: "light" },
        dark: { theme: "dark" },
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
    // El menú se monta en `body`, fuera de la story.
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
    <div
      style={{
        display: "grid",
        gap: "3rem",
        gridTemplateColumns: "1fr 1fr",
        // Hueco para cada menú abierto: que ninguno tape a otro.
        gridTemplateRows: "15rem 8rem",
      }}
    >
      <div className="ig-flex ig-items-baseline ig-gap-3">
        <strong>Cerrado</strong>
        <Menu>
          <MenuTrigger>Cerrado ▼</MenuTrigger>
          <MenuContent>
            <MenuItem>Editar</MenuItem>
            <MenuItem>Compartir</MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <div className="ig-flex ig-items-baseline ig-gap-3">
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
            <MenuDivider />
            <MenuItem variant="danger">Cerrar sesión</MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <div className="ig-flex ig-items-baseline ig-gap-3">
        <strong>Hacia arriba</strong>
        <Menu defaultOpen placement="top-start">
          <MenuTrigger>Exportar ▲</MenuTrigger>
          <MenuContent>
            <MenuItem>Uno</MenuItem>
            <MenuItem>Dos</MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <div className="ig-flex ig-items-baseline ig-gap-3">
        <strong>Alineado con el final</strong>
        <Menu defaultOpen placement="bottom-end">
          <MenuTrigger>Opciones del documento ▼</MenuTrigger>
          <MenuContent>
            <MenuItem>Uno</MenuItem>
            <MenuItem>Dos</MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const dropdowns = canvasElement.querySelectorAll(".ig-menu");
    await expect(dropdowns.length).toBe(4);
    // Se montan en `body`, y solo los abiertos.
    const opens = document.body.querySelectorAll('[role="menu"]');
    await expect(opens.length).toBe(3);
  },
};
