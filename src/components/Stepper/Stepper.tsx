"use client";

import {
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { flattenChildren } from "@/utils/flattenChildren";
import { useControllableState } from "@/hooks/useControllableState";
import { StepContext } from "./StepContext";

export interface StepperProps extends Omit<HTMLAttributes<HTMLOListElement>, "onChange"> {
  /**
   * Índice del paso actual, desde `0`, cuando lo llevas tú. Los anteriores salen
   * completados; con el número de pasos, salen todos.
   *
   * Sin `onActiveChange`, el `Stepper` solo informa: sus pasos no se pueden pulsar.
   */
  active?: number | undefined;
  /** Índice del paso en el que empieza, cuando lo lleva el propio `Stepper`. Por defecto, `0`. */
  defaultActive?: number | undefined;
  /**
   * Al pulsar un paso que no es el actual. Recibe su índice, desde `0`. Con `active`, el
   * cambio lo haces tú: para no dejar pasar a uno, no lo hagas.
   */
  onActiveChange?: ((active: number) => void) | undefined;
  /**
   * Lo que un lector de pantalla dice de cada círculo, antes de la etiqueta. Por defecto,
   * «Paso 2» o «Paso 1, completado». Que es el actual ya lo dice `aria-current="step"`.
   *
   * @param step - Número del paso, desde `1`: el que se ve.
   *
   * @example
   * <Stepper
   *   active={1}
   *   aria-label="Checkout"
   *   getStepLabel={(step, { completed }) => `Step ${step}${completed ? ", completed" : ""}`}
   * >
   *   <Step>Details</Step>
   *   <Step>Payment</Step>
   * </Stepper>
   */
  getStepLabel?:
    | ((step: number, info: { completed: boolean; current: boolean }) => string)
    | undefined;
  /** Los `Step`. */
  children: ReactNode;
  ref?: Ref<HTMLOListElement> | undefined;
}

const defaultStepLabel: NonNullable<StepperProps["getStepLabel"]> = (step, { completed }) =>
  `Paso ${String(step)}${completed ? ", completado" : ""}`;

/**
 * Stepper — por qué paso va un proceso: un pedido, un alta, un formulario largo. Es una
 * lista ordenada de `Step`, con su etiqueta debajo si la llevan. Los que no caben bajan a otra
 * fila, y con etiquetas, si son muchos para la pantalla, van uno debajo de otro: siete, por
 * debajo de 640 px; ocho, de 768; nueve o más, de 1024, y con la letra del navegador muy grande,
 * los que sean.
 *
 * Si le pasas `onActiveChange`, o si no le pasas `active`, cada paso es un botón. Con
 * `active` y nada más, solo informa.
 *
 * @example
 * // Solo informa.
 * <Stepper active={1} className="ig-tone-brand">
 *   <Step>Datos</Step>
 *   <Step>Pago</Step>
 *   <Step>Confirmación</Step>
 * </Stepper>
 *
 * @example
 * // Se puede volver a un paso ya hecho, pero no saltar hacia delante.
 * const [step, setStep] = useState(0);
 * <Stepper active={step} onActiveChange={(next) => { if (next < step) setStep(next); }}>
 *   <Step>Datos</Step>
 *   <Step>Pago</Step>
 *   <Step>Confirmación</Step>
 * </Stepper>
 */
export function Stepper({
  active,
  defaultActive = 0,
  onActiveChange,
  getStepLabel = defaultStepLabel,
  "aria-label": ariaLabel = "Progreso",
  className,
  children,
  ref,
  ...rest
}: StepperProps) {
  const steps = flattenChildren(children);
  const total = steps.length;
  const { value, setValue, isControlled } = useControllableState<number>({
    component: "Stepper",
    prop: "active",
    value: active,
    defaultValue: defaultActive,
    onChange: onActiveChange,
  });
  // Entero y entre 0 y `total`, que es «todo completado».
  const current = Math.max(0, Math.min(Math.floor(value) || 0, total));
  const interactive = !isControlled || onActiveChange !== undefined;

  // Si lo lleva el Stepper y quitan el paso actual, pasa a serlo el último, y lo sigue
  // siendo aunque el otro vuelva.
  const [lastTotal, setLastTotal] = useState(total);
  if (lastTotal !== total) {
    setLastTotal(total);
    if (!isControlled && total > 0 && value >= total && value < lastTotal) {
      setValue(total - 1, { silent: true });
    }
  }

  const warnedRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (warnedRef.current) return;
    if (active !== undefined && total > 0 && active !== current) {
      warnedRef.current = true;
      console.warn(
        `[reactigoded] <Stepper active={${String(active)}}> se queda en ${String(current)}: con ` +
          `${String(total)} pasos va de 0 a ${String(total)}, que es «todo completado».`,
      );
    }
  }, [active, current, total]);

  return (
    <ol
      {...rest}
      ref={ref}
      // Safari no trata como lista una que no lleva viñetas.
      role="list"
      aria-label={ariaLabel}
      className={cn("ig-stepper", className)}
    >
      {steps.map((child, index) => (
        <StepContext.Provider
          key={child.key}
          value={{
            step: index + 1,
            active: index === current,
            complete: index < current,
            getStepLabel,
            select: interactive
              ? () => {
                  if (index !== current) setValue(index);
                }
              : undefined,
          }}
        >
          {child}
        </StepContext.Provider>
      ))}
    </ol>
  );
}
