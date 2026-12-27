"use client";

import { useCallback, useState, type RefObject } from "react";
import { isHidden, watchShown } from "./isHidden";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect";

/** Lo que da nombre o mensaje a lo que tiene alrededor: la cabecera de un diálogo, la etiqueta de un grupo… */
export interface ShownPart {
  /** Los ids de lo que se lee de ella, separados por espacios. */
  ids: string;
  /** Si no se ve, aunque el diálogo o el menú estén abiertos. */
  hidden: boolean;
}

/** Apunta la parte que lleva este id; con `null`, la borra. */
export type SetShownPart = (id: string, part: ShownPart | null) => void;

/**
 * Los ids de las partes que se ven, separados por espacios, y cómo apuntar una.
 *
 * @internal
 */
export function useShownParts(): [ids: string | undefined, set: SetShownPart] {
  const [parts, setParts] = useState<ReadonlyMap<string, ShownPart>>(() => new Map());
  const set = useCallback<SetShownPart>((id, part) => {
    setParts((old) => {
      const before = old.get(id);
      if (before?.ids === part?.ids && before?.hidden === part?.hidden) return old;
      const next = new Map(old);
      if (part) next.set(id, part);
      else next.delete(id);
      return next;
    });
  }, []);
  const all = [...parts.values()];
  const shown = all.filter((part) => !part.hidden);
  // Si no se ve ninguna, están para que se lean.
  const ids = (shown.length > 0 ? shown : all).map((part) => part.ids).join(" ");
  return [ids || undefined, set];
}

/**
 * Apunta una parte en el diálogo o en el grupo que la lleva. De layout, para que ya la tengan cuando
 * se abren. Y cada vez que se pinta o que puede verse otra cosa: depende de si está oculta y de lo que
 * pinten los componentes de dentro.
 *
 * @internal
 */
export function useShownPart(
  set: SetShownPart | undefined,
  ref: RefObject<Element | null>,
  id: string | undefined,
  readIds?: (el: Element, root: Element) => string,
): void {
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!set || !el || id === undefined) return;
    let last: ShownPart | undefined;
    const sync = () => {
      const root = el.closest("dialog") ?? el.ownerDocument.documentElement;
      const hidden = isHidden(el, root);
      // De la que no se ve nada se lee lo que diría si se viera.
      const ids = readIds?.(el, hidden ? el : root) ?? id;
      if (last?.ids === ids && last.hidden === hidden) return;
      last = { ids, hidden };
      set(id, last);
    };
    sync();
    return watchShown(el, sync, readIds && el.querySelectorAll("[id]"));
  });
  useIsoLayoutEffect(
    () => () => {
      if (id !== undefined) set?.(id, null);
    },
    [set, id],
  );
}
