"use client";

import {
  useCallback,
  useId,
  useMemo,
  type HTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { useControllableState } from "@/hooks/useControllableState";
import { AccordionContext } from "./AccordionContext";

type SingleProps<T extends string = string> = {
  /** Modo: solo un item abierto a la vez. */
  type?: "single" | undefined;
  /** Item abierto (modo controlado). Puede ser de un tipo tuyo: `"envio" | "pago"`. */
  value?: T | null | undefined;
  /** Item inicial abierto (modo no controlado). */
  defaultValue?: NoInfer<T> | null | undefined;
  /** Callback al cambiar el item abierto. */
  onValueChange?: ((value: T | null) => void) | undefined;
  /**
   * Volver a pulsar el item abierto lo cierra (por defecto). Con `false` solo
   * se cierra al abrir otro, y su botón lleva `aria-disabled="true"`.
   */
  collapsible?: boolean | undefined;
};

type MultipleProps<T extends string = string> = {
  /** Modo: cualquier número de items abiertos. */
  type: "multiple";
  /** Items abiertos (modo controlado). */
  value?: T[] | undefined;
  /** Items iniciales abiertos (modo no controlado). */
  defaultValue?: NoInfer<T>[] | undefined;
  /** Callback al cambiar la lista de items abiertos. */
  onValueChange?: ((value: T[]) => void) | undefined;
  collapsible?: never;
};

type BaseProps = Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> & {
  /**
   * Nivel del encabezado que envuelve cada cabecera: `3` por defecto. Elige el
   * que siga al título que tienen encima. `null` no pone encabezado: dentro de
   * una navegación, o si ya envuelves tú la cabecera en uno.
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | null | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
};

export type AccordionProps<T extends string = string> = (SingleProps<T> | MultipleProps<T>) &
  BaseProps;

/**
 * Accordion — secciones colapsables.
 *
 * Compón con `AccordionItem` (envuelve `AccordionTrigger` y `AccordionContent`).
 * Modo `"single"` (por defecto): un solo item abierto a la vez. Modo
 * `"multiple"`: cualquier número.
 *
 * Soporta controlled (`value`+`onValueChange`) y uncontrolled (`defaultValue`).
 *
 * Cada cabecera es un encabezado (`<h3>`, o el nivel de `headingLevel`), que es
 * como se recorre la página con un lector de pantalla.
 *
 * @example
 * <Accordion defaultValue="a">
 *   <AccordionItem value="a">
 *     <AccordionTrigger>Pregunta 1</AccordionTrigger>
 *     <AccordionContent>Respuesta 1</AccordionContent>
 *   </AccordionItem>
 * </Accordion>
 */
export function Accordion<T extends string = string, TMultiple extends string = T>(
  // Un tipo por modo: con uno solo, TypeScript 5 toma la lista de `"multiple"`
  // por el `value` de `"single"`.
  props: (SingleProps<T> | MultipleProps<TMultiple>) & BaseProps,
) {
  const baseId = useId();
  // De un `AccordionItem` solo se sabe que su `value` es un `string`.
  const plain = props as AccordionProps;
  if (plain.type === "multiple") {
    const { type: _t, ...rest } = plain;
    return <AccordionMultiple {...rest} baseId={baseId} />;
  }
  const { type: _t, ...rest } = plain;
  return <AccordionSingle {...rest} baseId={baseId} />;
}

function AccordionSingle({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  collapsible = true,
  headingLevel = 3,
  className,
  children,
  baseId,
  ref,
  ...rest
}: Omit<SingleProps, "type"> & BaseProps & { baseId: string }) {
  const { value: open, setValue: setOpen } = useControllableState<string | null>({
    component: "Accordion",
    prop: "value",
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });

  const isOpen = useCallback((v: string) => open === v, [open]);
  const toggle = useCallback(
    (v: string) => {
      if (open === v) {
        if (collapsible) setOpen(null);
        return;
      }
      setOpen(v);
    },
    [open, collapsible, setOpen],
  );

  const ctx = useMemo(
    () => ({ isOpen, collapsible, toggle, headingLevel, baseId }),
    [isOpen, collapsible, toggle, headingLevel, baseId],
  );

  return (
    <AccordionContext.Provider value={ctx}>
      <div ref={ref} className={cn("ig-accordion", className)} {...rest}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

function AccordionMultiple({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  headingLevel = 3,
  className,
  children,
  baseId,
  ref,
  ...rest
}: Omit<MultipleProps, "type"> & BaseProps & { baseId: string }) {
  const { value: open, setValue: setOpen } = useControllableState<string[]>({
    component: "Accordion",
    prop: "value",
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });

  const isOpen = useCallback((v: string) => open.includes(v), [open]);
  const toggle = useCallback(
    (v: string) => {
      if (open.includes(v)) {
        setOpen(open.filter((x) => x !== v));
      } else {
        setOpen([...open, v]);
      }
    },
    [open, setOpen],
  );

  const ctx = useMemo(
    () => ({ isOpen, collapsible: true, toggle, headingLevel, baseId }),
    [isOpen, toggle, headingLevel, baseId],
  );

  return (
    <AccordionContext.Provider value={ctx}>
      <div ref={ref} className={cn("ig-accordion", className)} {...rest}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
}
