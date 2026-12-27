"use client";

import {
  FloatingFocusManager,
  FloatingPortal,
  useMergeRefs,
} from "@floating-ui/react";
import {
  useContext,
  useId,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type Ref,
  type RefObject,
} from "react";
import { cn } from "@/utils/cn";
import { isHidden } from "@/utils/isHidden";
import { DialogElementContext } from "@/components/Dialog/DialogContext";
import { placementData } from "@/components/floating/primitives/placement";
import { useMenu } from "./MenuContext";

export interface MenuContentProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Dónde se monta el menú. Por defecto, el `Dialog` en el que esté y, si no hay,
   * `document.body`. Solo hace falta en un shadow root, en un `<iframe>` o en un
   * `<dialog>` que no sea del DS.
   */
  container?: HTMLElement | RefObject<HTMLElement | null> | null | undefined;
}

/**
 * MenuContent — la lista del menú, `role="menu"`. Solo está en la página mientras está
 * abierto. Se llama como el `MenuTrigger`; para darle otro nombre, `aria-label`.
 *
 * Dentro van `MenuItem`, `MenuGroup`, `MenuLabel` y `MenuDivider`. Otros controles, en
 * otro sitio: las flechas no llegan a ellos.
 *
 * Dónde ha quedado lo dicen `data-side` y `data-align`, por si tu CSS lo necesita.
 */
export function MenuContent({
  className,
  children,
  id,
  ref,
  container,
  style,
  onBlur,
  onKeyDown,
  ...rest
}: MenuContentProps) {
  const {
    open,
    setOpen,
    listRef,
    setFloating,
    getFloatingProps,
    context,
    floatingStyles,
  } = useMenu();

  const fallbackId = useId();
  const refMerged = useMergeRefs([setFloating, ref ?? null]);
  const dialogElement = useContext(DialogElementContext);
  const root = container ?? dialogElement;

  if (!open) return null;

  // Shift+Tab sale del menú y lo cierra; Floating UI lo dejaría abierto. El foco se
  // mueve a mano: con el menú ya cerrado, el navegador lo llevaría del botón al control
  // anterior. Solo desde un item o el propio menú: en un diálogo que viva dentro, la
  // tecla es suya.
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    const esDelMenu =
      e.target === e.currentTarget ||
      listRef.current.some((item) => item === e.target);
    if (e.key !== "Tab" || !e.shiftKey || e.defaultPrevented || !esDelMenu) {
      return;
    }
    e.preventDefault();
    context.elements.domReference?.focus();
    setOpen(false);
  };

  // Si tu CSS esconde el item que tiene el foco, como uno que solo sale en el móvil al
  // girarlo, el navegador se lo quita y no se lo da a nadie: lo recoge el menú, y las
  // flechas siguen. Los eventos de un menú que lleve dentro llegan aquí, pero no son suyos.
  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    onBlur?.(e);
    const { currentTarget: menu, relatedTarget, target } = e;
    if (!relatedTarget && menu.contains(target) && isHidden(target, menu)) {
      menu.focus({ preventScroll: true });
    }
  };

  // Sin `root`, a `body`. Con `null` (el `<dialog>` se está montando) espera.
  //
  // El foco lo ponen `useListNavigation` al abrir y `Menu` al cerrar. `restoreFocus`: si
  // el item que lo tiene deja de estar en la página, también lo recoge el menú.
  return (
    <FloatingPortal {...(root === undefined ? {} : { root })}>
      <FloatingFocusManager
        context={context}
        modal={false}
        initialFocus={-1}
        returnFocus={false}
        restoreFocus
      >
        <div
          {...getFloatingProps({ ...rest, onBlur: handleBlur, onKeyDown: handleKeyDown })}
          ref={refMerged}
          id={id ?? fallbackId}
          aria-labelledby={
            rest["aria-labelledby"] ??
            (rest["aria-label"] ? undefined : context.elements.domReference?.id)
          }
          {...placementData(context.placement)}
          data-state="open"
          style={{ ...style, ...floatingStyles }}
          className={cn("ig-menu-content", className)}
        >
          {children}
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}
