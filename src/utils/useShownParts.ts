"use client";

import { useCallback, useMemo, useState, type RefObject } from "react";
import { isHidden, watchShown } from "./isHidden";
import { useIsoLayoutEffect } from "./useIsoLayoutEffect";

/** Lo que da nombre o mensaje a lo que tiene alrededor: la cabecera de un diálogo, la etiqueta de un grupo… */
export interface ShownPart {
  /** Los ids de lo que se lee de ella, separados por espacios. */
  ids: string;
  /** Si no se ve, aunque el diálogo o el menú estén abiertos. */
  hidden: boolean;
}

/** Lo que el diálogo o el grupo reparte a las suyas. */
export interface ShownParts {
  /** Apunta la parte que lleva este id; con `null`, la borra. */
  set: (id: string, part: ShownPart | null) => void;
  /** Si alguien lee ahora las que se ven. */
  open: boolean;
  /** Si hay más de una. */
  several: boolean;
}

/**
 * Los ids de las partes que se ven, separados por espacios, y dónde se apuntan.
 *
 * @param open - Si está abierto lo que las lleva.
 * @internal
 */
export function useShownParts(open = true): [ids: string | undefined, parts: ShownParts] {
  const [noted, setNoted] = useState<ReadonlyMap<string, ShownPart>>(() => new Map());
  const set = useCallback<ShownParts["set"]>((id, part) => {
    setNoted((old) => {
      const before = old.get(id);
      if (before?.ids === part?.ids && before?.hidden === part?.hidden) return old;
      const next = new Map(old);
      if (part) next.set(id, part);
      else next.delete(id);
      return next;
    });
  }, []);
  const several = noted.size > 1;
  const parts = useMemo(() => ({ set, open, several }), [set, open, several]);
  const all = [...noted.values()];
  const shown = all.filter((part) => !part.hidden);
  // Si no se ve ninguna, están para que se lean.
  const ids = (shown.length > 0 ? shown : all).map((part) => part.ids).join(" ");
  return [ids || undefined, parts];
}

/** De una parte que no se lee entera, qué se lee. */
interface Reader {
  /** Los ids de lo que se lee ahora. */
  ids: (el: Element, root: Element) => string;
  /** Si, según lo que se vea, podrían ser otros. */
  varies: (el: Element) => boolean;
}

/**
 * Apunta una parte en el diálogo o en el grupo que la lleva. De layout, para que ya la tengan cuando
 * se abren. Y cada vez que se pinta o que puede verse otra cosa: depende de si está oculta y de lo que
 * pinten los componentes de dentro.
 *
 * @internal
 */
export function useShownPart(
  parts: ShownParts | undefined,
  ref: RefObject<Element | null>,
  id: string | undefined,
  read?: Reader,
): void {
  const set = parts?.set;
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!parts || !el || id === undefined) return;
    let last: ShownPart | undefined;
    const sync = () => {
      const root = el.closest("dialog") ?? el.ownerDocument.documentElement;
      const hidden = isHidden(el, root);
      // De la que no se ve nada se lee lo que diría si se viera.
      const ids = read?.ids(el, hidden ? el : root) ?? id;
      if (last?.ids === ids && last.hidden === hidden) return;
      last = { ids, hidden };
      parts.set(id, last);
    };
    sync();
    const varies = parts.several || (read?.varies(el) ?? false);
    return watchShown(el, sync, { inside: read && el.querySelectorAll("[id]"), often: parts.open && varies });
  });
  useIsoLayoutEffect(
    () => () => {
      if (id !== undefined) set?.(id, null);
    },
    [set, id],
  );
}
