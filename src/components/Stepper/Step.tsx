"use client";

import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";
import { useStep } from "./StepContext";

export interface StepProps extends HTMLAttributes<HTMLLIElement> {
  /**
   * La etiqueta: debajo del círculo o, si los pasos van uno debajo de otro, a su lado. Sin ella
   * solo se ve el número.
   */
  children?: ReactNode | undefined;
  ref?: Ref<HTMLLIElement> | undefined;
}

/**
 * Step — un paso de un `Stepper`, que le da su número y su estado. Vale también dentro
 * de un componente tuyo.
 *
 * Un lector de pantalla dice «Paso 1, completado» y la etiqueta. `aria-label` lo
 * cambia en un paso; `getStepLabel`, en el `Stepper`, en todos.
 */
export function Step({
  "aria-label": ariaLabel,
  className,
  children,
  ref,
  ...rest
}: StepProps) {
  const { step, active, complete, getStepLabel, select } = useStep();
  const current = active ? "step" : undefined;

  const content = (
    <>
      <span
        role="img"
        aria-label={ariaLabel ?? getStepLabel(step, { completed: complete, current: active })}
        aria-current={select ? undefined : current}
        className="ig-step-dot"
      >
        {complete ? "✓" : step}
      </span>
      {hasContent(children) && (
        <>
          {" "}
          <span className="ig-step-label">{children}</span>
        </>
      )}
    </>
  );

  return (
    <li
      {...rest}
      ref={ref}
      className={cn("ig-step", active && "ig-step-active", complete && "ig-step-complete", className)}
    >
      {select ? (
        <button
          type="button"
          aria-label={ariaLabel}
          aria-current={current}
          onClick={select}
          className="ig-step-button"
        >
          {content}
        </button>
      ) : (
        content
      )}
    </li>
  );
}
