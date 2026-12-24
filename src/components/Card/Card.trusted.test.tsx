/** La card en el navegador: qué se pulsa y cómo se suman sus aspectos. */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/Button";
import { Card, CardBody } from "./index";
import { fondo } from "@/test/colores";

it("un enlace puede ocupar toda la card, sin tapar sus botones ni lo de fuera", () => {
  render(
    <>
      <style>{'.curso::after { content: ""; position: absolute; inset: 0 }'}</style>
      <Card data-testid="card">
        <CardBody>
          <h3>
            <a className="curso" href="#curso">
              Curso de React
            </a>
          </h3>
          <Button className="ig-relative">Guardar</Button>
        </CardBody>
      </Card>
      <p>Fuera</p>
    </>,
  );
  /** Lo que se pulsa en un punto del elemento, desde su esquina de abajo a la derecha. */
  const pulsado = (el: Element, dentro: number) => {
    const { right, bottom } = el.getBoundingClientRect();
    return document.elementFromPoint(right - dentro, bottom - dentro);
  };
  const button = screen.getByRole("button", { name: "Guardar" });
  expect(pulsado(screen.getByTestId("card"), 8)).toBe(screen.getByRole("link"));
  expect(pulsado(button, 8)).toBe(button);
  expect(pulsado(screen.getByText("Fuera"), 4)).toBe(screen.getByText("Fuera"));
});

it.each(["outline", "soft"] as const)("%s: `elevated` y `glass` se suman al color", (appearance) => {
  for (const variant of ["brand", "secondary", "success", "warning", "danger", "info"] as const) {
    const { container, unmount } = render(
      <>
        <Card variant={variant} appearance={appearance} />
        <Card variant={variant} appearance={appearance} elevated />
        <Card variant={variant} appearance={appearance} glass />
        <div style={{ backgroundColor: "gray" }}>
          <Card variant={variant} appearance={appearance} glass />
        </div>
      </>,
    );
    const [card, elevated, glass, glassOnGray] = container.querySelectorAll(".ig-card");
    const inicio = (el: Element) => {
      const { borderInlineStartWidth, borderInlineStartStyle, borderInlineStartColor } = getComputedStyle(el);
      return [borderInlineStartWidth, borderInlineStartStyle, borderInlineStartColor];
    };
    expect(inicio(elevated!), variant).toEqual(inicio(card!));
    expect(getComputedStyle(elevated!).backgroundColor, variant).toBe(getComputedStyle(card!).backgroundColor);
    expect(getComputedStyle(elevated!).boxShadow, variant).not.toBe("none");
    expect(inicio(glass!), variant).toEqual(inicio(card!));
    // Se ve lo que hay detrás.
    expect(fondo(glassOnGray!), variant).not.toEqual(fondo(glass!));
    unmount();
  }
});

it("una palabra larga se parte, y no se corta", () => {
  render(
    <div style={{ width: 200 }}>
      <Card>
        <CardBody>informe_trimestral_de_ventas_version_definitiva.pdf</CardBody>
      </Card>
    </div>,
  );
  const cuerpo = screen.getByText(/^informe/);
  expect(cuerpo.scrollWidth).toBe(cuerpo.clientWidth);
});
