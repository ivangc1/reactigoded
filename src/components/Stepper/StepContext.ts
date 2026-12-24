"use client";

import { createContext, useContext } from "react";
import type { StepperProps } from "./Stepper";

/** Lo que un `Step` necesita saber del `Stepper` en el que está. */
export interface StepContextValue {
  /** Su número, desde 1. */
  step: number;
  active: boolean;
  complete: boolean;
  getStepLabel: NonNullable<StepperProps["getStepLabel"]>;
  /** Pasa a este paso. No la hay cuando el `Stepper` solo informa. */
  select: (() => void) | undefined;
}

export const StepContext = createContext<StepContextValue | null>(null);

export function useStep(): StepContextValue {
  const context = useContext(StepContext);
  if (!context) throw new Error("Step debe usarse dentro de <Stepper>");
  return context;
}
