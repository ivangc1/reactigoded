/**
 * El estado seleccionado depende de la cascada del CSS del DS, que happy-dom no
 * resuelve: con cualquier variante tiene que distinguirse y leerse, también con
 * el puntero encima.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { contraste, contrasteDelTexto, fondo } from "@/test/colores";
import { Chip } from "./Chip";

const VARIANTES = ["ninguna", "brand", "secondary", "success", "warning", "danger", "info"] as const;

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

it.each(["dark", "light"])("tema %s: el seleccionado se distingue y se lee", async (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <>
      {/* Se mira el estado final, no el camino. */}
      <style>{"* { transition: none !important }"}</style>
      {VARIANTES.map((nombre) => {
        const variant = nombre === "ninguna" ? undefined : nombre;
        return (
          <p key={nombre}>
            <Chip variant={variant} selectable>
              {`Libre ${nombre}`}
            </Chip>
            <Chip variant={variant} selectable selected onRemove={() => {}} removeLabel={`Quitar ${nombre}`}>
              {`Elegido ${nombre}`}
            </Chip>
          </p>
        );
      })}
    </>,
  );

  for (const nombre of VARIANTES) {
    const elegido = screen.getByText(`Elegido ${nombre}`);
    const aspa = screen.getByRole("button", { name: `Quitar ${nombre}` });
    const separacion = contraste(fondo(elegido), fondo(screen.getByText(`Libre ${nombre}`)));
    expect.soft(separacion, `${nombre}: se distingue`).toBeGreaterThan(3);
    expect.soft(contrasteDelTexto(elegido), `${nombre}: texto`).toBeGreaterThan(4.5);
    expect.soft(contrasteDelTexto(aspa), `${nombre}: ×`).toBeGreaterThan(4.5);

    await userEvent.hover(elegido);
    expect.soft(contrasteDelTexto(elegido), `${nombre}: texto con el puntero encima`).toBeGreaterThan(4.5);
    expect.soft(contrasteDelTexto(aspa), `${nombre}: × con el puntero encima`).toBeGreaterThan(4.5);
  }
});
