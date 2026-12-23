/**
 * Las clases de `igoded-utilities.css` en Chromium: puestas en un componente, al
 * imprimir y con colores forzados.
 */
import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";

const estilo = (el: Element) => getComputedStyle(el);

/** El anillo del elemento con el foco, tras pulsar Tab. */
const anillo = async (): Promise<string[]> => {
  await userEvent.keyboard("{Tab}");
  const { boxShadow, outline } = estilo(document.activeElement!);
  return [boxShadow, outline];
};

/** Se mira el estado final, no el camino. */
const sinTransiciones = <style>{"* { transition: none !important }"}</style>;

afterEach(() => cdp().send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "forced-colors", value: "" }] }));

describe("una utilidad en el `className` de un componente", () => {
  it("le gana al componente", () => {
    render(
      <>
        <Button className="ig-p-8 ig-rounded-none ig-text-3xl">Botón</Button>
        <Card className="ig-rounded-none ig-bg-muted" data-testid="tarjeta">Tarjeta</Card>
        <Input aria-label="Campo" className="ig-p-8" />
        <p className="ig-bg-muted" data-testid="muestra">Muestra</p>
      </>,
    );
    const boton = estilo(screen.getByRole("button"));
    expect([boton.padding, boton.borderRadius, boton.fontSize]).toEqual(["32px", "0px", "30px"]);
    const tarjeta = estilo(screen.getByTestId("tarjeta"));
    expect(tarjeta.borderRadius).toBe("0px");
    expect(tarjeta.backgroundColor).toBe(estilo(screen.getByTestId("muestra")).backgroundColor);
    expect(estilo(screen.getByRole("textbox")).padding).toBe("32px");
  });

  it("no le quita el anillo del foco", async () => {
    render(
      <>
        {sinTransiciones}
        <Button>Uno</Button>
        <Button className="ig-shadow-lg ig-outline-none">Dos</Button>
      </>,
    );
    const uno = await anillo();
    expect(uno[0]).not.toBe("none");
    expect(await anillo()).toEqual(uno);
    expect(screen.getByRole("button", { name: "Dos" })).toHaveFocus();
  });
});

it("`ig-focus:outline-none` deja el contorno donde no hay sombras: con colores forzados", async () => {
  await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
  render(<button type="button" className="ig-focus:outline-none ig-focus:ring">Uno</button>);
  const [sombra, contorno] = await anillo();
  expect(sombra).toBe("none");
  expect(contorno).toMatch(/^3px solid/);
});

it("`ig-print-hidden` y `ig-print-only`: una sale en pantalla y la otra en papel", async () => {
  render(
    <>
      <p className="ig-print-hidden">Pantalla</p>
      <p className="ig-print-only">Papel</p>
    </>,
  );
  const seVen = () => ["Pantalla", "Papel"].filter((texto) => estilo(screen.getByText(texto)).display !== "none");
  expect(seVen()).toEqual(["Pantalla"]);
  await cdp().send("Emulation.setEmulatedMedia", { media: "print" });
  expect(seVen()).toEqual(["Papel"]);
});
