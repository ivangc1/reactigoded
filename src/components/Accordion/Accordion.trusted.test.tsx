/**
 * Accordion con teclado y puntero reales, su CSS y el árbol de accesibilidad de
 * Chromium.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { arbolDe } from "@/test/accesibilidad";
import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  type AccordionProps,
} from "./index";

const boton = (name: string) => screen.getByRole("button", { name });

function Preguntas({ onOpenChange, ...props }: AccordionProps & { onOpenChange?: (open: boolean) => void }) {
  return (
    <Accordion {...props}>
      {["Envío", "Pago", "Datos"].map((titulo) => (
        <AccordionItem key={titulo} value={titulo}>
          <AccordionHeader onOpenChange={onOpenChange}>{titulo}</AccordionHeader>
          <AccordionContent>{`Texto de ${titulo}`}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

describe("Accordion: la cabecera abierta que no se puede cerrar", () => {
  it("lo dice al lector de pantalla y con el cursor, y las demás no", async () => {
    render(<Preguntas defaultValue="Envío" />);
    expect(await arbolDe(boton("Envío"))).toEqual([
      'button "Envío" disabled focusable expanded controls',
    ]);
    expect(await arbolDe(boton("Pago"))).toEqual(['button "Pago" focusable']);
    expect(getComputedStyle(boton("Envío")).cursor).toBe("default");
    expect(getComputedStyle(boton("Pago")).cursor).toBe("pointer");
  });

  it("recibe el foco con Tab y con las flechas, y pulsarla no hace nada", async () => {
    const onOpenChange = vi.fn();
    render(<Preguntas defaultValue="Envío" onOpenChange={onOpenChange} />);
    await userEvent.tab();
    expect(boton("Envío")).toHaveFocus();
    await userEvent.keyboard("{Enter} ");
    // Sin `force`, Playwright espera a que deje de estar deshabilitada.
    await userEvent.click(boton("Envío"), { force: true });
    expect(screen.getByText("Texto de Envío")).toBeVisible();
    expect(onOpenChange).not.toHaveBeenCalled();

    await userEvent.keyboard("{ArrowDown}");
    expect(boton("Pago")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(boton("Envío")).toHaveFocus();
    await userEvent.keyboard("{End}{Home}");
    expect(boton("Envío")).toHaveFocus();
  });
});

describe("Accordion: un acordeón dentro del panel de otro", () => {
  it("las flechas de cada uno recorren solo sus cabeceras", async () => {
    render(
      <Accordion defaultValue="Uno">
        <AccordionItem value="Uno">
          <AccordionHeader>Uno</AccordionHeader>
          <AccordionContent>
            <Preguntas defaultValue="Envío" />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="Dos">
          <AccordionHeader>Dos</AccordionHeader>
          <AccordionContent>Texto de Dos</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    boton("Uno").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(boton("Dos")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(boton("Uno")).toHaveFocus();

    boton("Datos").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(boton("Envío")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(boton("Datos")).toHaveFocus();
  });
});
