"use client";

import { useMergeRefs } from "@floating-ui/react";
import {
  useContext,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { MenuGroupContext, useMenu } from "./MenuContext";

export type MenuItemVariant = "neutral" | "danger";

interface CommonProps {
  /** Con `"danger"` va en rojo, para borrar y compañía. Por defecto `"neutral"`. */
  variant?: MenuItemVariant | undefined;
  /**
   * Si está elegida, cuando el item no hace algo sino que es una opción: por qué
   * ordenar, cómo ver la lista… Dáselo a todas, `true` a la elegida y `false` a las
   * demás, y mételas en un `MenuGroup`; con `multiple` en él puede haber varias. El
   * lector de pantalla dice cuáles lo están.
   */
  checked?: boolean | undefined;
  /**
   * El item no se puede elegir. Recibe el foco, para que quien usa teclado o
   * lector de pantalla sepa que está, pero ni el clic ni Enter ni Espacio
   * hacen nada. Sale como `aria-disabled="true"` y no como el `disabled`
   * nativo, que no admite foco; un enlace pierde además su `href`.
   * `aria-disabled` puesto a mano hace lo mismo. De tus manejadores solo se
   * calla `onClick`: los demás (`onKeyDown`, `onPointerDown`…) se ejecutan.
   */
  disabled?: boolean | undefined;
}

// Callbacks consumer-facing tipados con HTMLElement (no element-specific).
// Razón (C-03 RC1): los handlers internos del MenuItem no aprovechan API
// anchor/button-specific. Auditar el repo + consumers reveló 0 accesos a
// e.currentTarget.{href,disabled,form,target,...} desde callbacks del
// consumer. Alinear consumer-facing con la firma que el componente
// realmente necesita evita 4 casts `as unknown as` en el bridge interno.
// Si un consumer necesitase API anchor-specific, narrowing manual:
//   onClick={(e) => { if (e.currentTarget instanceof HTMLAnchorElement) ... }}
type ItemMouseHandler = (e: MouseEvent<HTMLElement>) => void;
type ItemKeyboardHandler = (e: KeyboardEvent<HTMLElement>) => void;

/** Los pone el item, o en él no hacen nada (`onSelect` es de los campos de texto). */
type Propias = "role" | "tabIndex" | "onSelect" | "onClick" | "onKeyDown";

type ButtonItemProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, Propias> & {
    href?: undefined;
    onClick?: ItemMouseHandler | undefined;
    onKeyDown?: ItemKeyboardHandler | undefined;
    ref?: Ref<HTMLButtonElement> | undefined;
  };

type AnchorItemProps = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, Propias> & {
    href: string;
    onClick?: ItemMouseHandler | undefined;
    onKeyDown?: ItemKeyboardHandler | undefined;
    ref?: Ref<HTMLAnchorElement> | undefined;
  };

export type MenuItemProps = ButtonItemProps | AnchorItemProps;

/**
 * Helper interno — extrae texto plano de children para typeahead matching.
 */
function extractLabel(children: ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(extractLabel).join(" ");
  if (
    children !== null &&
    typeof children === "object" &&
    "props" in children &&
    typeof children.props === "object" &&
    children.props !== null &&
    "children" in children.props
  ) {
    return extractLabel(children.props.children as ReactNode);
  }
  return "";
}

/**
 * MenuItem — entrada del menú con `role="menuitem"`.
 *
 * Si recibe `href` renderiza un `<a>`, si no un `<button>`. Cierra el menu
 * al activarse cuando `Menu.closeOnSelect` está activo (por defecto).
 *
 * **C-03 (RC1)**: navegación delegada a `useListNavigation` + `useTypeahead`
 * de Floating UI sobre el primitive layer.
 *
 * **A11y APG menu**:
 * - `role="menuitem"`; con `checked`, `role="menuitemradio"` (o
 *   `"menuitemcheckbox"` en un `MenuGroup` con `multiple`) y `aria-checked`.
 * - Deshabilitado (`disabled` o `aria-disabled`): recibe el foco y no se
 *   activa.
 * - Roving tabindex: `tabIndex={-1}` para todos.
 *
 * **H-19**: `<a>` sintetiza click en Space (Enter ya dispara click nativo).
 *
 * **Tipo de callbacks**: `onClick`/`onKeyDown` tipan `MouseEvent<HTMLElement>`
 * / `KeyboardEvent<HTMLElement>` (no element-specific). Razón: alineación
 * con la firma genuinamente común de ambos branches (`<a>` y `<button>`).
 * Audit pre-RC1 verificó 0 consumers accediendo a `e.currentTarget.{href,
 * disabled,...}` desde callbacks de MenuItem. Si un consumer hipotético lo
 * necesita: narrowing manual con `instanceof`.
 */
export function MenuItem({ ref, disabled, ...props }: MenuItemProps) {
  const { setOpen, closeOnSelect, listRef, labelsRef, getItemProps } =
    useMenu();
  // Discriminator preservado tras destructure: `"href" in props` con
  // typeof string detecta la rama AnchorItemProps.
  const isAnchor = "href" in props && typeof props.href === "string";

  const registerItem = (node: HTMLElement | null) => {
    if (node === null) return undefined;
    // Mount o re-mount: ¿ya registrado en algún slot?
    let idx = listRef.current.indexOf(node);
    if (idx === -1) {
      // Buscar slot reciclado (null tras unmount previo) o append.
      idx = listRef.current.indexOf(null);
      if (idx === -1) {
        idx = listRef.current.length;
      }
      listRef.current[idx] = node;
      labelsRef.current[idx] = extractLabel(props.children).trim() || null;
    }
    // Unmount/detach: liberar el slot para que otro item lo recicle y FUI no
    // lea un nodo que ya no está (Codex P1 review sobre PR #63). Se busca por
    // el nodo y no por `idx`, que caduca: Menu recoloca la lista.
    return () => {
      const slot = listRef.current.indexOf(node);
      if (slot === -1) return;
      listRef.current[slot] = null;
      labelsRef.current[slot] = null;
    };
  };

  // useMergeRefs SIEMPRE al mismo orden (Rules of Hooks). El `ref` viene
  // del parameter destructure — el linter `react-hooks/refs` NO lo flagea
  // como leak porque no es acceso a `props.ref`.
  const refMerged = useMergeRefs([
    registerItem,
    (ref ?? null) as Ref<HTMLElement>,
  ]);

  const close = () => {
    if (!closeOnSelect) return;
    setOpen(false);
  };

  const ariaDisabled = disabled === true || props["aria-disabled"];
  const isDisabled = ariaDisabled === true || ariaDisabled === "true";

  const multiple = useContext(MenuGroupContext)?.multiple === true;
  const rolDeItem =
    props.checked === undefined
      ? "menuitem"
      : multiple
        ? "menuitemcheckbox"
        : "menuitemradio";

  // tabIndex={-1} hardcoded — APG menu pattern: Tab NO navega items
  // del menu (solo arrows + typeahead). El foco entra al primer/último
  // item via `.focus()` programático invocado por useListNavigation con
  // focusItemOnOpen: 'auto'. `tabIndex={-1}` permite `.focus()`
  // programático sin participar del Tab order del documento.

  // Handlers internos con firma genérica Element (alineada con la firma
  // de getItemProps de FUI). Cero casts.
  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (isDisabled) {
      // Como en un botón `disabled` nativo: ni envía su formulario ni le llega
      // a quien escuche por encima.
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    props.onClick?.(e);
    if (!e.defaultPrevented) close();
  };

  const handleKeyDownButton = (e: KeyboardEvent<HTMLElement>) => {
    props.onKeyDown?.(e);
  };

  const handleKeyDownAnchor = (e: KeyboardEvent<HTMLElement>) => {
    props.onKeyDown?.(e);
    if (e.defaultPrevented) return;
    // H-19: Space en <a> sintetiza click. e.repeat ignora keydown
    // repetidos. preventDefault siempre evita scroll. instanceof
    // HTMLElement es narrowing real (type guard), no afirmación —
    // garantiza que `.click()` existe en el target.
    if (e.key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      if (e.currentTarget instanceof HTMLElement) {
        e.currentTarget.click();
      }
    }
  };

  if (isAnchor) {
    const anchorProps = props as Omit<AnchorItemProps, "ref">;
    const {
      onClick: _omitClick,
      onKeyDown: _omitKey,
      href,
      children,
      className,
      variant,
      checked,
      ...anchorRest
    } = anchorProps;

    return (
      <a
        {...getItemProps({
          ...anchorRest,
          onClick: handleClick,
          onKeyDown: handleKeyDownAnchor,
        })}
        ref={refMerged}
        // Sin `href` no hay enlace que seguir: tampoco con el botón central.
        href={isDisabled ? undefined : href}
        role={rolDeItem}
        aria-checked={checked}
        aria-disabled={ariaDisabled}
        tabIndex={-1}
        className={cn(
          "ig-menu-item",
          variant === "danger" && "ig-menu-item-danger",
          checked && "ig-menu-item-checked",
          className,
        )}
      >
        {children}
      </a>
    );
  }

  const buttonProps = props as Omit<ButtonItemProps, "ref">;
  const {
    onClick: _omitClick,
    onKeyDown: _omitKey,
    children,
    className,
    variant,
    checked,
    type = "button",
    ...buttonRest
  } = buttonProps;

  return (
    <button
      {...getItemProps({
        ...buttonRest,
        onClick: handleClick,
        onKeyDown: handleKeyDownButton,
      })}
      ref={refMerged}
      type={type}
      role={rolDeItem}
      aria-checked={checked}
      aria-disabled={ariaDisabled}
      tabIndex={-1}
      className={cn(
        "ig-menu-item",
        variant === "danger" && "ig-menu-item-danger",
        checked && "ig-menu-item-checked",
        className,
      )}
    >
      {children}
    </button>
  );
}

// Re-exporta tipos individuales por si el consumer necesita tipar
// específicamente (poco común — usar MenuItemProps).
export type { ButtonItemProps, AnchorItemProps };
