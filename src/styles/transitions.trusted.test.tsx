/**
 * Las transiciones en Chromium: qué cambia poco a poco y qué tiene que cambiar en
 * el acto.
 */
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { Accordion, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Step, Stepper } from "@/components/Stepper";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import { emula } from "@/test/emula";

afterEach(() => emula());

describe.each(["button", "input", "textarea", "select"])("<%s> con reset.css", (etiqueta) => {
  const pinta = () => {
    const { container } = render(
      <div style={{ visibility: "hidden" }}>{createElement(etiqueta, { "aria-label": "Uno" })}</div>,
    );
    const caja = container.firstElementChild as HTMLElement;
    const el = caja.firstElementChild as HTMLElement;
    // Fija el estilo de partida: sin él no hay desde dónde hacer la transición.
    el.getBoundingClientRect();
    return { caja, el };
  };

  it("el color cambia con transición", () => {
    const { el } = pinta();
    el.style.color = "red";
    expect(getComputedStyle(el).color).not.toBe("rgb(255, 0, 0)");
    expect(el.getAnimations().map((a) => (a as CSSTransition).transitionProperty)).toEqual(["color"]);
  });

  it("si se acaba de hacer visible, recibe el foco", () => {
    const { caja, el } = pinta();
    caja.style.visibility = "visible";
    el.focus();
    expect(el).toHaveFocus();
  });

  it("al moverlo o estirarlo, sigue al puntero", () => {
    const { el } = pinta();
    const { left } = el.getBoundingClientRect();
    el.style.translate = "56px";
    el.style.transform = "translateX(56px)";
    el.style.height = "200px";
    expect(el.getBoundingClientRect().left).toBe(left + 112);
    expect(el.getBoundingClientRect().height).toBe(200);
  });
});

describe.each([
  ["", "no-preference"],
  [", con menos movimiento", "reduce"],
])("un componente dentro de algo que se oculta con `visibility`%s", (_, movimiento) => {
  beforeEach(() => emula({ "prefers-reduced-motion": movimiento }));

  it.each([
    { nombre: "Button", ui: <Button>Uno</Button> },
    { nombre: "Input", ui: <Input aria-label="Uno" /> },
    { nombre: "NativeSelect", ui: <NativeSelect aria-label="Uno" /> },
    {
      nombre: "TabsTrigger",
      ui: (
        <Tabs>
          <TabsList>
            <TabsTrigger value="uno">Uno</TabsTrigger>
          </TabsList>
        </Tabs>
      ),
    },
    {
      nombre: "AccordionTrigger",
      ui: (
        <Accordion>
          <AccordionItem value="uno">
            <AccordionTrigger>Uno</AccordionTrigger>
          </AccordionItem>
        </Accordion>
      ),
    },
    {
      nombre: "Step",
      ui: (
        <Stepper onActiveChange={() => {}}>
          <Step>Uno</Step>
        </Stepper>
      ),
    },
  ])("$nombre recibe el foco nada más mostrarlo y se va a la vez que lo demás", async ({ ui }) => {
    const { container } = render(<div style={{ visibility: "hidden" }}>{ui}</div>);
    const caja = container.firstElementChild as HTMLElement;
    const el = caja.querySelector<HTMLElement>("button, input, select, [tabindex]")!;
    expect(getComputedStyle(el).visibility).toBe("hidden");

    caja.style.visibility = "visible";
    el.focus();
    expect(el).toHaveFocus();
    await waitFor(() => {
      expect(el.getAnimations({ subtree: true })).toEqual([]);
    });

    caja.style.visibility = "hidden";
    expect(getComputedStyle(el).visibility).toBe("hidden");
  });
});

// `igoded-base.css` les deja a todas una duración que no se nota, para quien espere a que acaben.
describe("para quien pide menos movimiento", () => {
  beforeEach(() => emula({ "prefers-reduced-motion": "reduce" }));

  it.each(["", "color 5s, visibility 5s", "all 5s cubic-bezier(0.9, 0, 1, 1)"])("con `transition: %s`, todo cambia en el acto", (transition) => {
    const { container } = render(
      <div style={{ color: "red", visibility: "hidden" }}>
        <button type="button" style={{ transition }}>Uno</button>
      </div>,
    );
    const caja = container.firstElementChild as HTMLElement;
    const el = caja.firstElementChild as HTMLElement;
    el.getBoundingClientRect();

    caja.style.visibility = "visible";
    el.focus();
    expect(el).toHaveFocus();
    el.style.color = "blue";
    expect(getComputedStyle(el).color).toBe("rgb(0, 0, 255)");
    caja.style.visibility = "hidden";
    expect(getComputedStyle(el).visibility).toBe("hidden");
  });

  it("quien espera a que acabe una transición se entera", async () => {
    render(<p style={{ opacity: 1, transition: "opacity 5s" }}>Se va</p>);
    const el = screen.getByText("Se va");
    el.getBoundingClientRect();
    const acaba = new Promise((resolve) => { el.addEventListener("transitionend", resolve); });
    el.style.opacity = "0";
    expect(getComputedStyle(el).opacity).toBe("0");
    expect(await acaba).toMatchObject({ propertyName: "opacity" });
  });
});
