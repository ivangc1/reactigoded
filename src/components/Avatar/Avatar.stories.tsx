import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { Avatar } from "./Avatar";
import { AvatarGroup } from "./AvatarGroup";

// Avatar de demo embebido como data URI (SVG): silueta abstracta sobre un
// gradiente Vitreus→Axis. Sin dependencia de servicios externos como
// pravatar.cc — el catálogo se ve igual offline y no varía entre runs.
const demoAvatar =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">` +
      `<defs>` +
        `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
          `<stop offset="0%" stop-color="#3ae2f7"/>` +
          `<stop offset="100%" stop-color="#d2bff7"/>` +
        `</linearGradient>` +
      `</defs>` +
      `<rect width="120" height="120" fill="url(#g)"/>` +
      `<circle cx="60" cy="48" r="20" fill="#0c1515" opacity="0.85"/>` +
      `<path d="M22 110c4-22 22-32 38-32s34 10 38 32z" fill="#0c1515" opacity="0.85"/>` +
    `</svg>`,
  );

const meta = {
  title: "Componentes/Avatar",
  component: Avatar,
  subcomponents: { AvatarGroup },
  parameters: {
    docs: {
      description: {
        component:
          "La foto de una persona, o sus iniciales si no la tiene o si falla. `alt` es su nombre, haya foto o no.",
      },
    },
  },
  argTypes: {
    size: { control: "select", options: ["xs", "sm", "md", "lg", "xl", "2xl"] },
    status: {
      control: "select",
      options: [undefined, "online", "offline", "busy", "away"],
    },
    shape: { control: "inline-radio", options: ["circle", "square"] },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ConImagen: Story = {
  name: "Con imagen",
  args: {
    src: demoAvatar,
    alt: "Jane Doe",
    size: "md",
  },
};

export const ConIniciales: Story = {
  name: "Con iniciales",
  args: { initials: "JD", alt: "Jane Doe", size: "md" },
};

/** Si la foto puede faltar, `src` admite `null`: salen las iniciales, con el mismo nombre. */
export const FotoQuePuedeFaltar: Story = {
  name: "Foto que puede faltar",
  args: { initials: "X" },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
      {[demoAvatar, null].map((foto) => (
        <Avatar key={foto} src={foto} alt="Ana Gil" initials="AG" status="online" size="lg" />
      ))}
    </div>
  ),
};

export const Tallas: Story = {
  args: { initials: "X" },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
      <Avatar size="xs" initials="XS" />
      <Avatar size="sm" initials="SM" />
      <Avatar size="md" initials="MD" />
      <Avatar size="lg" initials="LG" />
      <Avatar size="xl" initials="XL" />
      <Avatar size="2xl" initials="2X" />
    </div>
  ),
};

export const ConEstado: Story = {
  name: "Con estado",
  args: { initials: "X" },
  render: () => (
    <div className="ig-flex ig-flex-wrap ig-items-center ig-gap-3">
      <Avatar initials="ON" status="online" size="lg" />
      <Avatar initials="BS" status="busy" size="lg" />
      <Avatar initials="AW" status="away" size="lg" />
      <Avatar initials="OF" status="offline" size="lg" />
    </div>
  ),
};

export const Cuadrado: Story = {
  args: { initials: "JD", shape: "square", size: "lg" },
};

export const Grupo: Story = {
  args: { initials: "X" },
  render: () => (
    <AvatarGroup>
      <Avatar initials="JD" alt="Jane Doe" status="online" />
      <Avatar src={demoAvatar} alt="Ana Gil" initials="AG" />
      <Avatar initials="CD" alt="Carla Díaz" />
      <Avatar initials="+5" alt="Cinco más" />
    </AvatarGroup>
  ),
};

export const AllStates: Story = {
  name: "Todos los estados",
  tags: ["!autodocs"],
  args: { initials: "X" },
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
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {(["xs", "sm", "md", "lg", "xl", "2xl"] as const).map((size) => (
        <div
          key={size}
          style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}
        >
          <span style={{ minWidth: 60, fontFamily: "var(--ig-font-mono)" }}>
            {size}
          </span>
          <Avatar src={demoAvatar} alt="user" size={size} />
          <Avatar initials="IG" size={size} />
          <Avatar src={demoAvatar} alt="user" size={size} status="online" />
          <Avatar src={demoAvatar} alt="user" size={size} shape="square" />
          <Avatar initials="AB" size={size} status="busy" />
        </div>
      ))}
      <div style={{ display: "flex", gap: "0.75rem" }}>
        {(["brand", "secondary", "success", "warning", "danger", "info"] as const).map((color) => (
          <Avatar key={color} initials="AB" className={`ig-tone-${color}`} />
        ))}
      </div>
      <div>
        <strong>AvatarGroup</strong>
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <AvatarGroup>
            <Avatar initials="A" />
            <Avatar initials="B" />
            <Avatar initials="C" />
          </AvatarGroup>
          <AvatarGroup>
            <Avatar initials="A" />
            <Avatar initials="B" />
            <Avatar initials="C" />
            <Avatar initials="D" />
            <Avatar initials="E" />
          </AvatarGroup>
        </div>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const avatars = canvasElement.querySelectorAll(".ig-avatar");
    await expect(avatars.length).toBeGreaterThan(15);
  },
};
