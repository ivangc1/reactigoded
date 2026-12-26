"use client";

import { useEffect, useRef, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "@/utils/cn";
import { focusedFrom } from "@/utils/focusedFrom";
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
  /**
   * Cuántas páginas se ven a cada lado de la actual. Por defecto, una. Hasta
   * `siblingCount * 2 + 5` páginas se ven todas.
   */
  siblingCount?: number | undefined;
  /** Se llama con la página que pide el usuario. */
  onPageChange?: ((page: number) => void) | undefined;
  /**
   * La dirección de cada página. Con ella son enlaces y no botones: se abren en
   * otra pestaña, se copian y los sigue un buscador. Un clic normal va a la
   * dirección o, si pasas `onPageChange`, solo lo llama.
   */
  getPageHref?: ((page: number) => string) | undefined;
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

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/**
 * Las páginas que se ven y dónde van las elipsis. Hasta `siblings * 2 + 5`,
 * todas. Con más, siempre esa cantidad de huecos, para que «Siguiente» no se
 * mueva al avanzar, y ninguna elipsis en el sitio de una sola página.
 */
function buildPages(current: number, total: number, siblings: number) {
  const slots = siblings * 2 + 5;
  if (total <= slots) return range(1, total);
  if (current <= siblings + 3) return [...range(1, slots - 2), "end" as const, total];
  if (current >= total - siblings - 2) return [1, "start" as const, ...range(total - slots + 3, total)];
  return [1, "start" as const, ...range(current - siblings, current + siblings), "end" as const, total];
}

interface ItemProps
  extends Pick<HTMLAttributes<HTMLElement>, "className" | "children" | "aria-label" | "aria-current"> {
  /** La página a la que lleva; `null`, si no hay más hacia ese lado. */
  to: number | null;
  getPageHref: PaginationProps["getPageHref"];
  /** Ir a ella sin salir de esta. Sin él, el enlace va a su dirección. */
  onGo: ((page: number) => void) | undefined;
  ref: Ref<HTMLAnchorElement & HTMLButtonElement> | undefined;
}

/** «Anterior», «Siguiente» o una página: un botón o, con `getPageHref`, un enlace. */
function Item({ to, getPageHref, onGo, children, ...props }: ItemProps) {
  if (!getPageHref) {
    return (
      <button
        {...props}
        type="button"
        disabled={to === null}
        onClick={() => {
          if (to !== null) onGo?.(to);
        }}
      >
        {children}
      </button>
    );
  }
  if (to === null) {
    // Sin `tabIndex`, el navegador le quitaría el foco en el acto, antes de poder
    // pasarlo a la página actual.
    return (
      <a {...props} role="link" aria-disabled="true" tabIndex={-1}>
        {children}
      </a>
    );
  }
  return (
    <a
      {...props}
      href={getPageHref(to)}
      onClick={(e) => {
        // Con una de estas teclas se abre en otra pestaña, en otra ventana o se guarda.
        if (!onGo || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onGo(to);
      }}
    >
      {children}
    </a>
  );
}

/**
 * Pagination — navegación paginada accesible.
 *
 * Un `<nav>` con «Anterior», las páginas (con elipsis cuando son muchas) y
 * «Siguiente». La actual lleva `aria-current="page"`.
 *
 * En la primera y en la última, «Anterior» o «Siguiente» queda apagado. Si tenía
 * el foco porque se acaba de pulsar, el foco pasa a la página actual o, si tu CSS
 * esconde los números, al otro botón.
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
 *
 * @example
 * // Con direcciones. Sin `onPageChange`, cada enlace va a la suya.
 * <Pagination
 *   totalPages={20}
 *   page={page}
 *   getPageHref={(p) => `/pedidos?page=${p}`}
 *   onPageChange={(p) => navigate(`/pedidos?page=${p}`)}
 * />
 */
export function Pagination({
  page: pageProp,
  defaultPage = 1,
  totalPages,
  siblingCount = 1,
  onPageChange,
  getPageHref,
  variant,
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
  const safeTotal = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1;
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
    // Una lista vacía, o que aún no ha llegado: no hay nada que corregir.
    if (totalPages === 0) return;
    const isControlled = pageProp !== undefined;
    const outOfRange =
      isControlled
        ? pageProp !== safeCurrent || totalPages !== safeTotal
        : totalPages !== safeTotal;
    if (outOfRange) {
      warnedRef.current = true;
      console.warn(
        `[reactigoded] <Pagination page=${String(pageProp)} totalPages=${String(totalPages)}> no puede ser: se ve la página ${String(safeCurrent)} de ${String(safeTotal)}.`,
      );
    }
  }, [pageProp, totalPages, safeCurrent, safeTotal]);

  const pages = buildPages(safeCurrent, safeTotal, safeSiblings);
  const canPrev = safeCurrent > 1;
  const canNext = safeCurrent < safeTotal;

  // El navegador le quita el foco al que se apaga, pero no en el acto: aquí
  // todavía se sabe que lo tenía.
  const prevRef = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const nextRef = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const currentRef = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  useIsoLayoutEffect(() => {
    const current = currentRef.current;
    const focused = focusedFrom(current);
    if (
      (!canPrev && focused === prevRef.current) ||
      (!canNext && focused === nextRef.current)
    ) {
      current?.focus();
      // Tu CSS puede esconder los números, por ejemplo en un móvil: entonces, al otro botón.
      if (focusedFrom(current) !== current) (canPrev ? prevRef : nextRef).current?.focus();
    }
  }, [canPrev, canNext]);

  const goTo = (next: number) => {
    if (next !== safeCurrent) setPage(next);
  };
  const go = { getPageHref, onGo: getPageHref && !onPageChange ? undefined : goTo };

  return (
    <nav
      {...rest}
      ref={ref}
      aria-label={ariaLabel}
      className={cn(
        "ig-pagination",
        variant && `ig-tone-${variant}`,
        className,
      )}
    >
      <Item
        {...go}
        ref={prevRef}
        to={canPrev ? safeCurrent - 1 : null}
        className="ig-pagination-item ig-pagination-prev"
        aria-label={prevLabel}
      >
        {hasContent(prevIcon) ? prevIcon : prevLabel}
      </Item>
      {pages.map((p) => {
        if (typeof p === "string") {
          return (
            <span key={p} className="ig-pagination-ellipsis" aria-hidden="true">
              …
            </span>
          );
        }
        const isActive = p === safeCurrent;
        return (
          <Item
            {...go}
            key={p}
            ref={isActive ? currentRef : undefined}
            to={p}
            className={cn("ig-pagination-item", isActive && "ig-pagination-item-active")}
            aria-current={isActive ? "page" : undefined}
            aria-label={getPageLabel(p)}
          >
            {p}
          </Item>
        );
      })}
      <Item
        {...go}
        ref={nextRef}
        to={canNext ? safeCurrent + 1 : null}
        className="ig-pagination-item ig-pagination-next"
        aria-label={nextLabel}
      >
        {hasContent(nextIcon) ? nextIcon : nextLabel}
      </Item>
    </nav>
  );
}
