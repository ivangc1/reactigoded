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

type SingleProps = {
  /** Modo: solo un item abierto a la vez. */
  type?: "single" | undefined;
  /** Item abierto (modo controlado). */
  value?: string | null | undefined;
  /** Item inicial abierto (modo no controlado). */
  defaultValue?: string | null | undefined;
  /** Callback al cambiar el item abierto. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /**
   * Si `true`, permite cerrar el único item abierto pulsándolo de nuevo.
   * En `false` (por defecto en single) solo se cierra al abrir otro, y su
   * cabecera lleva `aria-disabled="true"`.
   */
  collapsible?: boolean | undefined;
};

type MultipleProps = {
  /** Modo: cualquier número de items abiertos. */
  type: "multiple";
  /** Items abiertos (modo controlado). */
  value?: string[] | undefined;
  /** Items iniciales abiertos (modo no controlado). */
  defaultValue?: string[] | undefined;
  /** Callback al cambiar la lista de items abiertos. */
  onValueChange?: ((value: string[]) => void) | undefined;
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

export type AccordionProps = (SingleProps | MultipleProps) & BaseProps;

/**
 * Accordion — secciones colapsables.
 *
 * Compón con `AccordionItem` (envuelve `AccordionTrigger` y `AccordionContent`).
 * Modo `"single"` (default): un único item abierto a la vez; `collapsible`
 * permite cerrarlo. Modo `"multiple"`: cualquier número.
 *
 * Soporta controlled (`value`+`onValueChange`) y uncontrolled (`defaultValue`).
 *
 * Cada cabecera es un encabezado (`<h3>`, o el nivel de `headingLevel`), que es
 * como se recorre la página con un lector de pantalla.
 *
 * @example
 * <Accordion type="single" defaultValue="a" collapsible>
 *   <AccordionItem value="a">
 *     <AccordionTrigger>Pregunta 1</AccordionTrigger>
 *     <AccordionContent>Respuesta 1</AccordionContent>
 *   </AccordionItem>
 * </Accordion>
 */
export function Accordion(props: AccordionProps) {
  const baseId = useId();
  if (props.type === "multiple") {
    const { type: _t, ...rest } = props;
    return <AccordionMultiple {...rest} baseId={baseId} />;
  }
  const { type: _t, ...rest } = props;
  return <AccordionSingle {...rest} baseId={baseId} />;
}

function AccordionSingle({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  collapsible = false,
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
