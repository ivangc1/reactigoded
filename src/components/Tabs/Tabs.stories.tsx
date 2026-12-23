import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./index";
import { Textarea } from "@/components/Textarea";

const meta = {
  title: "Componentes/Tabs",
  component: Tabs,
  subcomponents: { TabsList, TabsTrigger, TabsContent },
  parameters: {
    docs: {
      description: {
        component:
          "Varias vistas en el mismo sitio, de una en una. ← y → eligen la de al lado (↑ y ↓ con `orientation=\"vertical\"`), e Inicio y Fin, la primera y la última. Con `value`, la elegida la lleva tu app; con `defaultValue` se lleva sola, y si quitas la elegida pasa a la de al lado y avisa en `onValueChange`. El tabulador para en el panel solo si no empieza por algo en lo que ya para, como un botón o un campo; `tabIndex` en `TabsContent` lo decide.",
      },
    },
  },
  argTypes: {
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
    appearance: { control: "select", options: ["underline", "pills"] },
    orientation: { control: "select", options: ["horizontal", "vertical"] },
  },
  args: { defaultValue: "perfil" },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "Por defecto",
  render: (args) => (
    <Tabs {...args}>
      <TabsList aria-label="Cuenta">
        <TabsTrigger value="perfil">Perfil</TabsTrigger>
        <TabsTrigger value="notificaciones">Notificaciones</TabsTrigger>
        <TabsTrigger value="seguridad">Seguridad</TabsTrigger>
      </TabsList>
      <TabsContent value="perfil">Nombre, foto y correo.</TabsContent>
      <TabsContent value="notificaciones">Por correo y en el móvil.</TabsContent>
      <TabsContent value="seguridad">Contraseña y segundo factor.</TabsContent>
    </Tabs>
  ),
};

export const Pills: Story = {
  args: { appearance: "pills", variant: "brand" },
  render: (args) => (
    <Tabs {...args}>
      <TabsList aria-label="Cuenta">
        <TabsTrigger value="perfil">Perfil</TabsTrigger>
        <TabsTrigger value="notificaciones">Notificaciones</TabsTrigger>
        <TabsTrigger value="seguridad">Seguridad</TabsTrigger>
      </TabsList>
      <TabsContent value="perfil">Nombre, foto y correo.</TabsContent>
      <TabsContent value="notificaciones">Por correo y en el móvil.</TabsContent>
      <TabsContent value="seguridad">Contraseña y segundo factor.</TabsContent>
    </Tabs>
  ),
};

export const Vertical: Story = {
  args: { orientation: "vertical", variant: "secondary" },
  render: (args) => (
    <Tabs {...args}>
      <TabsList aria-label="Cuenta">
        <TabsTrigger value="perfil">Perfil</TabsTrigger>
        <TabsTrigger value="notificaciones">Notificaciones</TabsTrigger>
        <TabsTrigger value="seguridad">Seguridad</TabsTrigger>
      </TabsList>
      <TabsContent value="perfil">Nombre, foto y correo.</TabsContent>
      <TabsContent value="notificaciones">Por correo y en el móvil.</TabsContent>
      <TabsContent value="seguridad">Contraseña y segundo factor.</TabsContent>
    </Tabs>
  ),
};

export const VerticalPills: Story = {
  name: "Vertical con pills",
  render: () => (
    <div style={{ display: "grid", gap: "2rem" }}>
      {(["brand", "secondary", "success", "warning", "danger", "info"] as const).map((variant) => (
        <Tabs key={variant} defaultValue="perfil" orientation="vertical" appearance="pills" variant={variant}>
          <TabsList aria-label={`Cuenta, ${variant}`}>
            <TabsTrigger value="perfil">Perfil</TabsTrigger>
            <TabsTrigger value="seguridad">Seguridad</TabsTrigger>
          </TabsList>
          <TabsContent value="perfil">Datos personales</TabsContent>
          <TabsContent value="seguridad">Contraseña</TabsContent>
        </Tabs>
      ))}
    </div>
  ),
};

export const Deshabilitada: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Las flechas pasan por ella, para que se sepa que está, y no se elige. Sale como `aria-disabled=\"true\"`, sin el `disabled` nativo.",
      },
    },
  },
  render: () => (
    <Tabs defaultValue="resumen">
      <TabsList aria-label="Informe">
        <TabsTrigger value="resumen">Resumen</TabsTrigger>
        <TabsTrigger value="detalle" disabled>
          Detalle
        </TabsTrigger>
        <TabsTrigger value="historial">Historial</TabsTrigger>
      </TabsList>
      <TabsContent value="resumen">Marzo, 1.240 €.</TabsContent>
      <TabsContent value="detalle">Factura a factura.</TabsContent>
      <TabsContent value="historial">Enero, 980 €. Febrero, 1.105 €.</TabsContent>
    </Tabs>
  ),
};

export const KeepMounted: Story = {
  name: "keepMounted",
  parameters: {
    docs: {
      description: {
        story:
          "Al cambiar de pestaña, lo de la otra se quita. Con `keepMounted` sigue montado aunque no se vea, y al volver está lo escrito, o el vídeo por donde iba.",
      },
    },
  },
  render: () => (
    <Tabs defaultValue="mensaje">
      <TabsList aria-label="Correo">
        <TabsTrigger value="mensaje">Mensaje</TabsTrigger>
        <TabsTrigger value="adjuntos">Adjuntos</TabsTrigger>
      </TabsList>
      <TabsContent value="mensaje" keepMounted>
        <Textarea aria-label="Mensaje" placeholder="Escribe algo, cambia de pestaña y vuelve." />
      </TabsContent>
      <TabsContent value="adjuntos">Ninguno todavía.</TabsContent>
    </Tabs>
  ),
};

// Pulsar una pestaña la elige; la flecha derecha elige la siguiente.
export const PruebaTeclado: Story = {
  name: "Prueba: teclado",
  tags: ["!autodocs"],
  args: { defaultValue: "a" },
  render: (args) => (
    <Tabs {...args}>
      <TabsList aria-label="Demo nav">
        <TabsTrigger value="a">A</TabsTrigger>
        <TabsTrigger value="b">B</TabsTrigger>
        <TabsTrigger value="c">C</TabsTrigger>
      </TabsList>
      <TabsContent value="a">Panel A</TabsContent>
      <TabsContent value="b">Panel B</TabsContent>
      <TabsContent value="c">Panel C</TabsContent>
    </Tabs>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tabA = canvas.getByRole("tab", { name: "A" });
    const tabB = canvas.getByRole("tab", { name: "B" });
    await expect(tabA).toHaveAttribute("aria-selected", "true");

    // Click cambia.
    await userEvent.click(tabB);
    await expect(tabB).toHaveAttribute("aria-selected", "true");
    await expect(canvas.getByText("Panel B")).toBeInTheDocument();

    // Flecha derecha desde B activa C.
    tabB.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(
      canvas.getByRole("tab", { name: "C" }),
    ).toHaveAttribute("aria-selected", "true");
  },
};

// La elegida con el foco puesto, para comprobar el anillo.
export const PruebaFoco: Story = {
  name: "Prueba: foco",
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
    <Tabs defaultValue="b">
      <TabsList>
        <TabsTrigger value="a">A</TabsTrigger>
        <TabsTrigger value="b">B activa</TabsTrigger>
        <TabsTrigger value="c">C</TabsTrigger>
      </TabsList>
      <TabsContent value="a">A</TabsContent>
      <TabsContent value="b">B</TabsContent>
      <TabsContent value="c">C</TabsContent>
    </Tabs>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const activeTab = canvas.getByRole("tab", { name: "B activa" });
    activeTab.focus();
    await new Promise((r) => setTimeout(r, 50));
  },
};

// Con el puntero encima de una que no es la elegida, para comprobar su contraste.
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
    <Tabs defaultValue="a">
      <TabsList>
        <TabsTrigger value="a">A activa</TabsTrigger>
        <TabsTrigger value="b">B hover</TabsTrigger>
        <TabsTrigger value="c">C</TabsTrigger>
      </TabsList>
      <TabsContent value="a">A</TabsContent>
      <TabsContent value="b">B</TabsContent>
      <TabsContent value="c">C</TabsContent>
    </Tabs>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inactiveTab = canvas.getByRole("tab", { name: "B hover" });
    await userEvent.hover(inactiveTab);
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
    <div style={{ display: "grid", gap: "2rem" }}>
      <div>
        <strong>default</strong>
        <Tabs defaultValue="b">
          <TabsList aria-label="default">
            <TabsTrigger value="a">A</TabsTrigger>
            <TabsTrigger value="b">B</TabsTrigger>
            <TabsTrigger value="c" disabled>
              C disabled
            </TabsTrigger>
          </TabsList>
          <TabsContent value="b">Panel B</TabsContent>
        </Tabs>
      </div>
      <div>
        <strong>pills</strong>
        <Tabs defaultValue="a" appearance="pills">
          <TabsList aria-label="pills">
            <TabsTrigger value="a">A</TabsTrigger>
            <TabsTrigger value="b">B</TabsTrigger>
            <TabsTrigger value="c">C</TabsTrigger>
          </TabsList>
          <TabsContent value="a">Panel A</TabsContent>
        </Tabs>
      </div>
      <div>
        <strong>vertical</strong>
        <Tabs defaultValue="a" orientation="vertical">
          <TabsList aria-label="vertical">
            <TabsTrigger value="a">A</TabsTrigger>
            <TabsTrigger value="b">B</TabsTrigger>
          </TabsList>
          <TabsContent value="a">Panel A</TabsContent>
        </Tabs>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tablists = canvas.queryAllByRole("tablist");
    await expect(tablists.length).toBe(3);
  },
};
