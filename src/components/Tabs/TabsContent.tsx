"use client";

import {
  useCallback,
  useRef,
  type HTMLAttributes,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { idPart } from "@/utils/idPart";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { composeRefs } from "@/components/Slot";
import { useTabs } from "./TabsContext";

export interface TabsContentProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "id" | "role" | "hidden" | "aria-labelledby"> {
  /** Identificador del tab al que pertenece este panel. */
  value: string;
  /** Si `true`, el panel se mantiene en el DOM aunque no sea el activo (oculto con `hidden`). */
  keepMounted?: boolean | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/** Lo que se enfoca con Tab sin que nadie le ponga `tabindex`. */
const TABBABLE =
  'a[href], button, input, select, textarea, summary, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"])';

/**
 * Si lo primero con contenido de `parent` se enfoca con Tab; `undefined` si no
 * tiene contenido. Si no se enfoca, el panel tiene que ser parada para que Tab
 * no se lo salte (APG, patrón Tabs).
 */
function startsTabbable(parent: Element): boolean | undefined {
  for (const node of parent.childNodes) {
    if (node instanceof Text) {
      // El texto de un `<label>` cuenta como parte de su campo.
      if (node.data.trim() !== "" && !parent.closest("label")?.control) return false;
    }
    if (!(node instanceof Element)) continue;
    // El estilo de cada uno, no `checkVisibility()`: el panel puede estar
    // dentro de algo que aún no se ve.
    const { display, visibility } = getComputedStyle(node);
    if (display === "none" || visibility === "hidden") continue;
    if (node.matches('[aria-hidden="true"], [inert]')) continue;
    if (node.matches(":disabled")) return false;
    if (node.matches('[tabindex]:not([tabindex^="-"])')) return true;
    if (node.matches(TABBABLE)) {
      // Con `tabindex="-1"` se llega con las flechas, desde el que sí es parada
      // (otras pestañas, unas estrellas).
      if (node.hasAttribute("tabindex")) continue;
      return true;
    }
    if (node.matches('img:not([alt=""]), svg, canvas, [role="img"]')) return false;
    const inside = startsTabbable(node);
    if (inside !== undefined) return inside;
    // Vacío, pero dice algo: una barra de progreso, un icono con nombre.
    if (node.matches("progress, meter, [aria-label], [aria-labelledby]")) return false;
  }
  return undefined;
}

/**
 * TabsContent — contenedor `role="tabpanel"`. Por defecto sólo se renderiza
 * cuando su `value` coincide con el tab activo; con `keepMounted` se mantiene
 * en el DOM y se oculta vía atributo `hidden` (útil si necesitas conservar
 * estado interno del panel al cambiar de tab).
 *
 * El panel activo es parada de Tab (`tabIndex=0`) solo si hace falta para
 * llegar a su contenido: si empieza por algo que ya se enfoca (un botón, un
 * campo con su `<label>`), Tab va derecho a él. Con `tabIndex` lo decides tú.
 */
export function TabsContent({
  value,
  keepMounted = false,
  className,
  children,
  tabIndex,
  ref,
  ...rest
}: TabsContentProps) {
  const { selected, baseId } = useTabs();
  const isActive = selected === value;
  const panelRef = useRef<HTMLDivElement | null>(null);
  const setRefs = useCallback(
    (el: HTMLDivElement | null) => composeRefs(panelRef, ref)?.(el),
    [ref],
  );

  // Por dónde empieza el panel lo dice el DOM, y puede cambiar si el contenido
  // llega después. Se escribe en el propio panel, sin estado: repintar por cada
  // cambio de lo que hay dentro saldría caro.
  useIsoLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel || !isActive || tabIndex !== undefined) return;
    const sync = () => {
      const stop = startsTabbable(panel) ? -1 : 0;
      if (panel.tabIndex !== stop) panel.tabIndex = stop;
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(panel, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    return () => {
      observer.disconnect();
    };
  }, [isActive, tabIndex]);
  const tabId = `${baseId}-tab-${idPart(value)}`;
  const panelId = `${baseId}-panel-${idPart(value)}`;

  if (!isActive && !keepMounted) return null;

  return (
    <div
      {...rest}
      ref={setRefs}
      role="tabpanel"
      id={panelId}
      aria-labelledby={tabId}
      hidden={!isActive}
      tabIndex={tabIndex ?? (isActive ? 0 : -1)}
      className={cn(
        "ig-tabs-content",
        isActive && "ig-tabs-content-active",
        className,
      )}
    >
      {children}
    </div>
  );
}
