"use client";

import { useMergeRefs } from "@floating-ui/react";
import {
  useContext,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/utils/cn";
import { Slot } from "@/components/Slot";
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
   * nativo, que no admite foco; con `href`, además lo pierde.
   * `aria-disabled` puesto a mano hace lo mismo. De tus manejadores solo se
   * calla `onClick`: los demás (`onKeyDown`, `onPointerDown`…) se ejecutan.
   */
  disabled?: boolean | undefined;
  /**
   * Al elegirlo, con el ratón o con el teclado. Después se cierra el menú: para que
   * siga abierto, `e.preventDefault()`, que en un enlace anula también la navegación.
   */
  onClick?: ((e: MouseEvent<HTMLElement>) => void) | undefined;
  onKeyDown?: ((e: KeyboardEvent<HTMLElement>) => void) | undefined;
}

/** Los de arriba, los que pone el item y `onSelect`, que es de los campos de texto. */
type Propias = keyof CommonProps | "role" | "tabIndex" | "onSelect";

interface ButtonItemProps
  extends CommonProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, Propias> {
  /**
   * El item es el elemento que pongas dentro. Para los enlaces de tu router:
   * `<MenuItem asChild><Link to="/ajustes">Ajustes</Link></MenuItem>`.
   */
  asChild?: boolean | undefined;
  href?: undefined;
  ref?: Ref<HTMLButtonElement> | undefined;
}

interface AnchorItemProps
  extends CommonProps,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, Propias> {
  /** Con él, el item es un enlace. Para los de tu router, `asChild`. */
  href: string;
  asChild?: false | undefined;
  ref?: Ref<HTMLAnchorElement> | undefined;
}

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
 * MenuItem — algo que hacer o que elegir en un menú: un `<button>`, un enlace si
 * lleva `href`, o el elemento que pongas dentro con `asChild`. Al elegirlo se cierra
 * el menú, salvo que `Menu` lleve `closeOnSelect={false}`.
 *
 * Es `role="menuitem"`. Con `checked`, `"menuitemradio"`, o `"menuitemcheckbox"` en un
 * `MenuGroup` con `multiple`, y `aria-checked`.
 *
 * @example
 * <MenuItem onClick={editar}>Editar</MenuItem>
 *
 * @example
 * <MenuItem asChild>
 *   <Link to="/ajustes">Ajustes</Link>
 * </MenuItem>
 */
export function MenuItem({
  asChild = false,
  variant = "neutral",
  checked,
  disabled = false,
  href,
  type,
  onClick,
  onKeyDown,
  className,
  ref,
  ...rest
}: MenuItemProps) {
  const { setOpen, closeOnSelect, listRef, labelsRef, getItemProps } =
    useMenu();
  const multiple = useContext(MenuGroupContext)?.multiple === true;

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
      labelsRef.current[idx] = extractLabel(rest.children).trim() || null;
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
  const refMerged = useMergeRefs([
    registerItem,
    (ref ?? null) as Ref<HTMLElement>,
  ]);

  const ariaDisabled = disabled || rest["aria-disabled"];
  const isDisabled = ariaDisabled === true || ariaDisabled === "true";

  const handleClick = (e: MouseEvent<HTMLElement>) => {
    onClick?.(e);
    if (closeOnSelect && !e.defaultPrevented) setOpen(false);
  };

  // Como en un botón `disabled` nativo: ni envía su formulario ni le llega a nadie.
  const block = (e: MouseEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  // El espacio pulsa un botón, pero no un enlace.
  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    if (
      e.key !== " " ||
      e.defaultPrevented ||
      e.currentTarget instanceof HTMLButtonElement
    ) {
      return;
    }
    e.preventDefault();
    if (!e.repeat) e.currentTarget.click();
  };

  const Root: ElementType = asChild
    ? Slot
    : typeof href === "string"
      ? "a"
      : "button";

  return (
    <Root
      {...getItemProps({
        ...rest,
        onClick: handleClick,
        onKeyDown: handleKeyDown,
      })}
      ref={refMerged}
      type={Root === "button" ? (type ?? "button") : type}
      // Sin `href` no hay enlace que seguir: tampoco con el botón central.
      href={isDisabled ? undefined : href}
      onClickCapture={isDisabled ? block : rest.onClickCapture}
      role={
        checked === undefined
          ? "menuitem"
          : multiple
            ? "menuitemcheckbox"
            : "menuitemradio"
      }
      aria-checked={checked}
      aria-disabled={ariaDisabled}
      // Al menú se entra con las flechas: Tab lo pasa de largo.
      tabIndex={-1}
      className={cn(
        "ig-menu-item",
        variant === "danger" && "ig-menu-item-danger",
        checked === true && "ig-menu-item-checked",
        className,
      )}
    />
  );
}
