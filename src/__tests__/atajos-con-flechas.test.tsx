/**
 * Las flechas, Inicio y Fin con Alt, Ctrl o Meta son atajos del navegador o del
 * sistema (Alt+← es «atrás»): ningún componente se las queda.
 */
import { describe, expect, it, vi } from "vitest";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { Accordion, AccordionHeader, AccordionItem } from "@/components/Accordion";
import { Rating } from "@/components/Rating";
import { Step, Stepper } from "@/components/Stepper";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";

const cambia = vi.fn();
const COMPONENTES = [
  {
    nombre: "Rating",
    ui: <Rating defaultValue={2} onValueChange={cambia} />,
    primero: () => screen.getAllByRole("radio")[1]!,
  },
  {
    nombre: "Tabs",
    ui: (
      <Tabs defaultValue="b" onValueChange={cambia}>
        <TabsList>
          {["a", "b", "c"].map((v) => (
            <TabsTrigger key={v} value={v}>
              {v}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    ),
    primero: () => screen.getByRole("tab", { name: "b" }),
  },
  {
    nombre: "Accordion",
    ui: (
      <Accordion>
        {["a", "b", "c"].map((v) => (
          <AccordionItem key={v} value={v}>
            <AccordionHeader>{v}</AccordionHeader>
          </AccordionItem>
        ))}
      </Accordion>
    ),
    primero: () => screen.getByRole("button", { name: "b" }),
  },
  {
    nombre: "Stepper",
    ui: (
      <Stepper defaultActive={1} onActiveChange={cambia}>
        <Step title="a" />
        <Step title="b" />
        <Step title="c" />
      </Stepper>
    ),
    primero: () => document.querySelector<HTMLElement>('[data-step-index="1"]')!,
  },
];

describe.each(COMPONENTES)("$nombre", ({ ui, primero }) => {
  const teclas = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"];

  /** Pulsa la tecla y dice si el componente se la ha quedado. */
  const seLaQueda = (el: HTMLElement, init: KeyboardEventInit): boolean => {
    const evento = createEvent.keyDown(el, init);
    fireEvent(el, evento);
    return evento.defaultPrevented;
  };

  it.each(["altKey", "ctrlKey", "metaKey"])("con %s, deja pasar la tecla y no se mueve", (mod) => {
    render(ui);
    const el = primero();
    el.focus();
    cambia.mockClear();
    for (const key of teclas) expect(seLaQueda(el, { key, [mod]: true }), key).toBe(false);
    expect(el).toHaveFocus();
    expect(cambia).not.toHaveBeenCalled();
  });

  it("con mayúsculas se mueve igual, como los radios del navegador", () => {
    render(ui);
    const el = primero();
    el.focus();
    expect(seLaQueda(el, { key: "End", shiftKey: true })).toBe(true);
    expect(el).not.toHaveFocus();
  });
});
