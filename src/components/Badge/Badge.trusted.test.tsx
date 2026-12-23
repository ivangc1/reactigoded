/** Lo que decide la hoja de estilos: el contraste de cada color y las medidas del punto. */
import { render, screen } from "@testing-library/react";
import { cdp } from "vitest/browser";
import { afterEach, expect, it } from "vitest";
import { contraste, contrasteDelTexto, fondo } from "@/test/colores";
import { Badge } from "./Badge";

const COLORES = ["neutral", "brand", "secondary", "success", "warning", "danger", "info"] as const;

afterEach(async () => {
  delete document.documentElement.dataset["theme"];
  await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

it.each(["dark", "light"])("tema %s: el texto llega a 7:1, y el punto a 3:1 con la página", (tema) => {
  document.documentElement.dataset["theme"] = tema;
  const bajos = COLORES.flatMap((color) => {
    const { container, unmount } = render(
      <div style={{ backgroundColor: "var(--ig-bg-base)" }}>
        <Badge variant={color}>Texto</Badge>
        <Badge variant={color} appearance="outline">Texto</Badge>
        <Badge variant={color} dot>Punto</Badge>
      </div>,
    );
    const [solido, borde, punto] = container.querySelectorAll(".ig-badge");
    if (!solido || !borde || !punto?.parentElement) throw new Error("falta una insignia");
    const medidas = [
      [`${color} con fondo`, contrasteDelTexto(solido), 7],
      [`${color} con borde`, contrasteDelTexto(borde), 7],
      [`${color}, el punto`, contraste(fondo(punto), fondo(punto.parentElement)), 3],
    ] as const;
    unmount();
    return medidas.filter(([, valor, minimo]) => valor < minimo);
  });
  expect(bajos).toEqual([]);
});

it.each(["no-preference", "more"])("el punto tiene tres tallas (prefers-contrast: %s)", async (value) => {
  await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-contrast", value }] });
  render(
    <>
      <Badge dot size="sm" data-testid="sm" />
      <Badge dot data-testid="md" />
      <Badge dot size="lg" data-testid="lg" />
    </>,
  );
  const puntos = ["sm", "md", "lg"].map((talla) => screen.getByTestId(talla));
  // Sin contar el borde, que en uno con fondo es del color de la página.
  expect(puntos.map((punto) => [punto.clientWidth, punto.clientHeight])).toEqual([[6, 6], [8, 8], [12, 12]]);
});

it("va en una línea junto a lo que sea, y solo se parte si no cabe en su caja", () => {
  const titulo = "Una factura con un título que ocupa varias líneas";
  render(
    <div style={{ width: 200 }}>
      <div style={{ display: "flex" }}>
        {titulo}
        <Badge>Sin pagar</Badge>
      </div>
      <table>
        <tbody>
          <tr>
            <td>{titulo}</td>
            <td>
              <Badge>Sin pagar</Badge>
            </td>
          </tr>
        </tbody>
      </table>
      <Badge>Pendiente de que lo revise alguien más</Badge>
    </div>,
  );
  const insignias = [...document.querySelectorAll(".ig-badge")];
  const lineas = insignias.map((insignia) => {
    const texto = document.createRange();
    texto.selectNodeContents(insignia);
    return texto.getClientRects().length;
  });
  expect(lineas).toEqual([1, 1, 2]);
  expect(insignias.at(-1)!.getBoundingClientRect().width).toBe(200);
});

it("el texto de un punto dentro de una lista con scroll no alarga la página", () => {
  render(
    <div style={{ height: 100, overflowY: "auto" }}>
      <div style={{ paddingTop: 5000 }}>
        <Badge dot>Conectado</Badge>
      </div>
    </div>,
  );
  expect(document.documentElement.scrollHeight).toBeLessThan(5000);
});
