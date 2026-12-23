/** Avatar en el navegador: su punto de estado, la foto que falla antes de hidratar y el grupo. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { Avatar, AvatarGroup, type AvatarSize } from "./index";
import { Tooltip } from "@/components/floating/Tooltip";

const IMAGEN =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1'/%3E%3C/svg%3E";
const TAMANOS: AvatarSize[] = ["xs", "sm", "md", "lg", "xl", "2xl"];

describe.each(["circle", "square"] as const)("Avatar %s", (shape) => {
  it.each(TAMANOS)("de tamaño %s: el punto de estado sale entero y la imagen conserva su forma", (size) => {
    const { container } = render(
      <Avatar src={IMAGEN} alt="Ana" loading="eager" size={size} shape={shape} status="online" />,
    );
    // Lo que no se pinta no recibe el puntero.
    const en = (el: Element, x: number, y: number) => {
      const caja = el.getBoundingClientRect();
      return document.elementFromPoint(caja.x + caja.width * x, caja.y + caja.height * y);
    };
    const imagen = container.querySelector("img")!;
    const punto = container.querySelector(".ig-avatar-status")!;
    expect(en(punto, 0.5, 0.5)).toBe(punto);
    // El extremo que cae más lejos del centro del avatar.
    expect(en(punto, 0.82, 0.82)).toBe(punto);
    expect(en(imagen, 0.5, 0.5)).toBe(imagen);
    expect(en(imagen, 0.01, 0.01)).not.toBe(imagen);
  });
});

it("si la foto falla antes de hidratar, también salen las iniciales", async () => {
  const avatar = <Avatar src="data:image/png;base64,AAAA" alt="Ana Gil" initials="AG" loading="eager" />;
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(avatar);
  await new Promise((resolve) => {
    container.querySelector("img")!.addEventListener("error", resolve);
  });
  render(avatar, { container, hydrate: true });
  expect(await screen.findByText("AG")).toHaveAccessibleName("Ana Gil");
  expect(container.querySelector("img")).toBeNull();
});

describe("AvatarGroup", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // En desarrollo, `Tooltip` envuelve a su hijo.
  it.each([
    ["desarrollo", true],
    ["producción", false],
  ])("en %s, van en su orden y montados, sin tapar el estado del anterior, también con Tooltip", (_modo, dev) => {
    vi.stubEnv("DEV", dev);
    const avatares = ["JD", "AB", "CD", "+5"].map((iniciales) => (
      <Avatar key={iniciales} initials={iniciales} size="xs" status="online" tabIndex={0} />
    ));
    render(
      <>
        <AvatarGroup data-testid="solos">{avatares}</AvatarGroup>
        <AvatarGroup data-testid="con Tooltip">
          {avatares.map((avatar) => (
            <Tooltip key={avatar.key} content="Nombre">
              {avatar}
            </Tooltip>
          ))}
        </AvatarGroup>
      </>,
    );
    for (const cual of ["solos", "con Tooltip"]) {
      const grupo = screen.getByTestId(cual);
      const inicio = grupo.getBoundingClientRect().x;
      const enOrden = [...grupo.querySelectorAll(".ig-avatar")].map((el) => el.getBoundingClientRect().x - inicio);
      expect(enOrden, cual).toEqual([0, 16, 32, 48]);
      for (const punto of grupo.querySelectorAll(".ig-avatar-status")) {
        const { x, y, width, height } = punto.getBoundingClientRect();
        expect(document.elementFromPoint(x + width / 2, y + height / 2), cual).toBe(punto);
      }
    }
  });
});
