// react(preserve-manual-memoization): repro mínima del falso positivo del port nativo
// de React Compiler en Oxlint 1.98 (variantes R1–R7). eslint-plugin-react-hooks 7.1.1 calla en
// los 7. Oxlint dispara en R1, R2 y R4 —un `.length` guardado en una const aparte, de un
// array derivado en render (`.filter`), con una llamada a método posterior sobre ese
// array— y calla en R3, R5, R6 y R7. Es el mismo patrón que Stepper.tsx (3 directivas
// oxlint-disable-next-line). Si R1/R2/R4 dejan de disparar, Oxlint lo ha corregido: quita
// esas 3 directivas y vuelve a sembrar (el check lo dice al fallar).
import { Children, cloneElement, isValidElement, useMemo, type ReactElement, type ReactNode } from "react";

// R1: la forma exacta de Stepper: Children.toArray().filter(isValidElement), count = .length,
// memo con dep count, y luego steps.map(cloneElement) en el JSX.
export function R1Full({ children, active }: { children?: ReactNode; active: number }) {
  const steps = Children.toArray(children).filter(isValidElement);
  const stepCount = steps.length;
  const clamped = useMemo(() => (active >= stepCount ? stepCount - 1 : active), [active, stepCount]); // [R1] react(preserve-manual-memoization) — falso positivo conocido
  return <div>{steps.map((step, idx) => cloneElement(step as ReactElement<{ "data-i"?: number }>, { "data-i": idx === clamped ? idx : -1 }))}</div>;
}

// R2: igual, sin cloneElement en el uso posterior.
export function R2NoClone({ children, active }: { children?: ReactNode; active: number }) {
  const steps = Children.toArray(children).filter(isValidElement);
  const stepCount = steps.length;
  const clamped = useMemo(() => (active >= stepCount ? stepCount - 1 : active), [active, stepCount]); // [R2] react(preserve-manual-memoization) — falso positivo conocido
  return <div>{steps.map((step, idx) => (idx === clamped ? step : null))}</div>;
}

// R3: como R1, pero el count no sale del array (Children.count).
export function R3Count({ children, active }: { children?: ReactNode; active: number }) {
  const steps = Children.toArray(children).filter(isValidElement);
  const stepCount = Children.count(children);
  const clamped = useMemo(() => (active >= stepCount ? stepCount - 1 : active), [active, stepCount]); // [NEG R3] calla
  return <div>{steps.map((step, idx) => cloneElement(step as ReactElement<{ "data-i"?: number }>, { "data-i": idx === clamped ? idx : -1 }))}</div>;
}

// R4: array de strings derivado localmente, sin React.Children ni cloneElement.
export function R4Plain({ items, active }: { items: readonly string[]; active: number }) {
  const list = items.filter((s) => s.length > 0);
  const count = list.length;
  const clamped = useMemo(() => (active >= count ? count - 1 : active), [active, count]); // [R4] react(preserve-manual-memoization) — falso positivo conocido
  return <div>{list.map((s, idx) => <span key={s}>{idx === clamped ? s : ""}</span>)}</div>;
}

// R5: como R4, pero el uso posterior es una lectura por índice, no una llamada a método.
export function R5IndexRead({ items, active }: { items: readonly string[]; active: number }) {
  const list = items.filter((s) => s.length > 0);
  const count = list.length;
  const clamped = useMemo(() => (active >= count ? count - 1 : active), [active, count]); // [NEG R5] calla
  return <div>{list[clamped]}</div>;
}

// R6: como R4, sin ningún uso posterior de `list`.
export function R6NoLaterUse({ items, active }: { items: readonly string[]; active: number }) {
  const list = items.filter((s) => s.length > 0);
  const count = list.length;
  const clamped = useMemo(() => (active >= count ? count - 1 : active), [active, count]); // [NEG R6] calla
  return <div>{clamped}</div>;
}

// R7: como R4, pero el array es una prop (no se crea en render).
export function R7PropArray({ items, active }: { items: readonly string[]; active: number }) {
  const count = items.length;
  const clamped = useMemo(() => (active >= count ? count - 1 : active), [active, count]); // [NEG R7] calla
  return <div>{items.map((s, idx) => <span key={s}>{idx === clamped ? s : ""}</span>)}</div>;
}
