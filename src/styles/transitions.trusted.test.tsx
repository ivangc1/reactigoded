/**
 * Las transiciones en Chromium: qué cambia poco a poco y qué tiene que cambiar en
 * el acto.
 */
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { Accordion, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Step, Stepper } from "@/components/Stepper";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";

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

describe("un componente dentro de algo que se oculta con `visibility`", () => {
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
