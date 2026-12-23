"use client";

import { useEffect, useRef, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/utils/cn";
import { hasContent } from "@/utils/hasContent";
import { useControllableState } from "@/hooks/useControllableState";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";

export type PaginationVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface PaginationProps
  extends Omit<HTMLAttributes<HTMLElement>, "children" | "onChange"> {
  /** La página actual, si la llevas tú. La primera es la 1. */
  page?: number | undefined;
  /** La página en la que empieza, si la lleva el componente. Por defecto, la 1. */
  defaultPage?: number | undefined;
  /** Cuántas páginas hay. */
  totalPages: number;
  /** Cuántas páginas se ven a cada lado de la actual. Por defecto, una. */
  siblingCount?: number | undefined;
  /** Se llama con la página que pide el usuario. */
  onPageChange?: ((page: number) => void) | undefined;
  /** Color de la página actual. Sin él, el de `secondary`. */
  variant?: PaginationVariant | undefined;
  /** El texto del botón que retrocede. Por defecto `"Anterior"`. */
  prevLabel?: string | undefined;
  /** El texto del botón que avanza. Por defecto `"Siguiente"`. */
  nextLabel?: string | undefined;
  /** Lo que se ve en lugar de `prevLabel`, que se sigue oyendo: una flecha. */
  prevIcon?: ReactNode | undefined;
  /** Lo que se ve en lugar de `nextLabel`, que se sigue oyendo: una flecha. */
  nextIcon?: ReactNode | undefined;
  /** Cómo se oye el número de cada página. Por defecto, «Página 3». */
  getPageLabel?: ((page: number) => string) | undefined;
  ref?: Ref<HTMLElement> | undefined;
}

type PageItem = number | "ellipsis-start" | "ellipsis-end";

/**
 * Genera la lista de páginas a mostrar con elipsis. Para totalPages pequeñas
 * (<=7) las muestra todas; para más grandes intercala "…" alrededor de la
 * actual respetando `siblingCount`.
 */
function buildPages(
  current: number,
  total: number,
  siblings: number,
): PageItem[] {
  const totalNumbers = siblings * 2 + 5; // first, last, current, 2*sibling, 2 ellipsis
  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const left = Math.max(current - siblings, 2);
  const right = Math.min(current + siblings, total - 1);
  const showLeftEllipsis = left > 2;
  const showRightEllipsis = right < total - 1;

  const pages: PageItem[] = [1];
  if (showLeftEllipsis) pages.push("ellipsis-start");
  for (let p = left; p <= right; p++) pages.push(p);
  if (showRightEllipsis) pages.push("ellipsis-end");
  pages.push(total);
  return pages;
}

/**
 * Pagination — navegación paginada accesible.
 *
 * Un `<nav>` con «Anterior», las páginas (con elipsis cuando son muchas) y
 * «Siguiente». La actual lleva `aria-current="page"`.
 *
 * En la primera y en la última, «Anterior» o «Siguiente» queda `disabled`. Si
 * tenía el foco porque se acaba de pulsar, el foco pasa al botón de la página
 * actual.
 *
 * Con `page` y `onPageChange` la página la llevas tú; con `defaultPage`, el
 * componente.
 *
 * @example
 * <Pagination totalPages={20} onPageChange={cargar} />
 *
 * @example
 * const [page, setPage] = useState(1);
 * <Pagination totalPages={20} page={page} onPageChange={setPage} />
 */
export function Pagination({
  page: pageProp,
  defaultPage = 1,
  totalPages,
  siblingCount = 1,
  onPageChange,
  variant,
  // i18n: ES default deliberado. Override: prevLabel, nextLabel, getPageLabel, aria-label.
  prevLabel = "Anterior",
  nextLabel = "Siguiente",
  prevIcon,
  nextIcon,
  getPageLabel = (p) => `Página ${String(p)}`,
  className,
  "aria-label": ariaLabel = "Paginación",
  ref,
  ...rest
}: PaginationProps) {

  // Con `|| 1`, también `NaN` se queda en la primera.
  const safeTotal = Math.max(1, Math.floor(totalPages || 1));
  const inRange = (page: number) => Math.min(Math.max(1, Math.floor(page || 1)), safeTotal);
  const { value: page, setValue: setPage } = useControllableState<number>({
    component: "Pagination",
    prop: "page",
    value: pageProp,
    defaultValue: inRange(defaultPage),
    onChange: onPageChange,
  });
  const safeCurrent = inRange(page);
  const safeSiblings = Math.max(0, Math.floor(siblingCount || 0));

  // Sin controlar, si `totalPages` baja y deja fuera a la actual, se queda en la
  // última: no vuelve a la de antes cuando `totalPages` sube.
  useEffect(() => {
    if (pageProp !== undefined) return;
    if (page !== safeCurrent) {
      setPage(safeCurrent, { silent: true });
    }
  }, [pageProp, page, safeCurrent, setPage]);

  const warnedRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (warnedRef.current) return;
    const isControlled = pageProp !== undefined;
    const outOfRange =
      isControlled
        ? pageProp !== safeCurrent || totalPages !== safeTotal
        : totalPages !== safeTotal;
    if (outOfRange) {
      warnedRef.current = true;
      console.warn(
        `[reactigoded] <Pagination page=${String(pageProp)} totalPages=${String(totalPages)}> fuera de rango. Clamped a page=${String(safeCurrent)}, totalPages=${String(safeTotal)}.`,
      );
    }
  }, [pageProp, totalPages, safeCurrent, safeTotal]);

  const pages = buildPages(safeCurrent, safeTotal, safeSiblings);
  const canPrev = safeCurrent > 1;
  const canNext = safeCurrent < safeTotal;

  // El navegador le quita el foco al botón que pasa a `disabled`, pero no en el
  // acto: aquí todavía se sabe que lo tenía.
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const currentRef = useRef<HTMLButtonElement>(null);
  useIsoLayoutEffect(() => {
    const focused = document.activeElement;
    if (
      (!canPrev && focused === prevRef.current) ||
      (!canNext && focused === nextRef.current)
    ) {
      currentRef.current?.focus();
    }
  }, [canPrev, canNext]);

  const goTo = (next: number) => {
    if (next === safeCurrent) return;
    setPage(next);
  };

  return (
    <nav
      {...rest}
      ref={ref}
      aria-label={ariaLabel}
      className={cn(
        "ig-pagination",
        variant && `ig-pagination-${variant}`,
        className,
      )}
    >
      <button
        ref={prevRef}
        type="button"
        className="ig-pagination-item ig-pagination-prev"
        disabled={!canPrev}
        aria-label={prevLabel}
        onClick={() => {
          if (canPrev) goTo(safeCurrent - 1);
        }}
      >
        {hasContent(prevIcon) ? prevIcon : prevLabel}
      </button>
      {pages.map((p, idx) => {
        if (p === "ellipsis-start" || p === "ellipsis-end") {
          return (
            <span
              key={p + String(idx)}
              className="ig-pagination-ellipsis"
              aria-hidden="true"
            >
              …
            </span>
          );
        }
        const isActive = p === safeCurrent;
        return (
          <button
            key={p}
            ref={isActive ? currentRef : undefined}
            type="button"
            className={cn(
              "ig-pagination-item",
              isActive && "ig-pagination-item-active",
            )}
            aria-current={isActive ? "page" : undefined}
            aria-label={getPageLabel(p)}
            onClick={() => {
              if (!isActive) goTo(p);
            }}
          >
            {p}
          </button>
        );
      })}
      <button
        ref={nextRef}
        type="button"
        className="ig-pagination-item ig-pagination-next"
        disabled={!canNext}
        aria-label={nextLabel}
        onClick={() => {
          if (canNext) goTo(safeCurrent + 1);
        }}
      >
        {hasContent(nextIcon) ? nextIcon : nextLabel}
      </button>
    </nav>
  );
}
