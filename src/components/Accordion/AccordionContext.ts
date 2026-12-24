"use client";

import { createContext, useContext } from "react";

export interface AccordionContextValue {
  /** Devuelve si el item con ese `value` está abierto. */
  isOpen: (value: string) => boolean;
  /** Si un item abierto se cierra al pulsarlo: en `multiple`, siempre. */
  collapsible: boolean;
  /** Alterna el item con ese `value` respetando el modo (single/multiple). */
  toggle: (value: string) => void;
  /** Nivel del encabezado que envuelve cada cabecera; `null`, sin él. */
  headingLevel: 1 | 2 | 3 | 4 | 5 | 6 | null;
  /** Prefijo único de los `id` del botón y del panel de cada item. */
  baseId: string;
}

export const AccordionContext = createContext<AccordionContextValue | null>(
  null,
);

/**
 * Hook interno que expone el contexto de un `<Accordion>` a sus piezas. No se
 * exporta: lo que quien lo usa necesita saber le llega por `onValueChange`.
 *
 * @throws Error si se usa fuera de `<Accordion>`.
 */
export function useAccordion(): AccordionContextValue {
  const ctx = useContext(AccordionContext);
  if (!ctx) {
    throw new Error(
      "Componentes AccordionItem/Trigger/Content deben usarse dentro de <Accordion>",
    );
  }
  return ctx;
}

export interface AccordionItemContextValue {
  /** Identificador único del item (para `aria-controls`/`aria-labelledby`). */
  value: string;
  /** Si el item está abierto. */
  open: boolean;
  /** Si no se puede abrir ni cerrar. */
  disabled: boolean;
  /** Alterna el item. */
  toggle: () => void;
  /** Id del botón. */
  triggerId: string;
  /** Id del panel. */
  contentId: string;
}

export const AccordionItemContext =
  createContext<AccordionItemContextValue | null>(null);

/**
 * Hook interno que expone el contexto de un `<AccordionItem>` a
 * `AccordionTrigger` y `AccordionContent`.
 *
 * @throws Error si se usa fuera de `<AccordionItem>`.
 */
export function useAccordionItem(): AccordionItemContextValue {
  const ctx = useContext(AccordionItemContext);
  if (!ctx) {
    throw new Error(
      "AccordionTrigger/AccordionContent deben usarse dentro de <AccordionItem>",
    );
  }
  return ctx;
}
