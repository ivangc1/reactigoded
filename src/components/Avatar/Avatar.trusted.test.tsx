/** Avatar en el navegador: su punto de estado, y la foto que falla antes de hidratar. */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { Avatar, type AvatarSize } from "./index";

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
