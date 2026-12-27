"use client";

import {
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type Ref,
} from "react";
import { flushSync } from "react-dom";
import {
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useClick,
  useFloating,
  useInteractions,
  useListNavigation,
  useRole,
  useTypeahead,
  type OpenChangeReason,
} from "@floating-ui/react";
import { cn } from "@/utils/cn";
import { DialogElementContext } from "@/components/Dialog/DialogContext";
import { useControllableState } from "@/hooks/useControllableState";
import { focusedFrom } from "@/utils/focusedFrom";
import { isHidden, watchShown } from "@/utils/isHidden";
import { isShortcut } from "@/utils/isShortcut";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { useLayerDismiss } from "@/components/floating/primitives/useLayerDismiss";
import {
  escapeClipping,
  portalRoot,
  type FloatingPlacement,
} from "@/components/floating/primitives/placement";
import { MenuContext, MenuGroupContext } from "./MenuContext";

export type MenuPlacement = FloatingPlacement;

/** Si el foco puede ir a ese item. A uno que esconde tu CSS, no. */
const isShown = (item: HTMLElement | null | undefined, menu: HTMLElement | null) =>
  item != null && menu !== null && !isHidden(item, menu);

/** Lo que se lee de un item: sin lo que esconde tu CSS ni un icono hecho con letras, que lleva `aria-hidden`. */
function textOf(item: HTMLElement, menu: HTMLElement): string {
  const texts = item.ownerDocument.createTreeWalker(item, NodeFilter.SHOW_TEXT);
  let text = "";
  while (texts.nextNode()) {
    const { nodeValue, parentElement } = texts.currentNode;
    if (parentElement && !isHidden(parentElement, menu)) text += nodeValue ?? "";
  }
  return text.trim();
}

export interface MenuProps extends HTMLAttributes<HTMLDivElement> {
  /** Si está abierto, cuando lo lleva tu app. Sin él, se lleva solo. */
  open?: boolean | undefined;
  /** Si empieza abierto, cuando se lleva solo. Por defecto `false`. */
  defaultOpen?: boolean | undefined;
  /** Avisa al abrirse y al cerrarse. Si llevas `open`, cámbialo aquí. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /**
   * Dónde se abre: el lado del botón y con qué borde suyo se alinea. Si ahí no cabe,
   * va al lado contrario. Por defecto `"bottom-start"`: debajo, desde donde empieza
   * el botón.
   */
  placement?: MenuPlacement | undefined;
  /** Si se cierra al elegir un `MenuItem`. Por defecto `true`. */
  closeOnSelect?: boolean | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Menu — un botón que abre una lista de cosas que hacer, o de opciones entre las que
 * elegir. Dentro van un `MenuTrigger` y un `MenuContent` con sus `MenuItem`.
 *
 * Con el teclado: ↑ y ↓ recorren la lista, Inicio y Fin van a los extremos, una letra
 * lleva al que empieza por ella, y Enter o Espacio lo eligen. Se cierra al elegir, con
 * Escape, al salir con Tab, al pulsar fuera y si desaparece su botón, como al girar el móvil.
 *
 * Nada de alrededor lo recorta. Si no cabe donde pides, sale por el otro lado, y si es
 * muy largo se desplaza por dentro.
 *
 * @example
 * <Menu>
 *   <MenuTrigger asChild>
 *     <Button>Acciones</Button>
 *   </MenuTrigger>
 *   <MenuContent>
 *     <MenuItem onClick={editar}>Editar</MenuItem>
 *     <MenuDivider />
 *     <MenuItem variant="danger" onClick={borrar}>Borrar</MenuItem>
 *   </MenuContent>
 * </Menu>
 */
export function Menu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  placement = "bottom-start",
  closeOnSelect = true,
  className,
  children,
  ref,
  ...rest
}: MenuProps) {
  const { value: open, setValue } = useControllableState<boolean>({
    component: "Menu",
    prop: "open",
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  // Si se cierra porque el foco se va a otro control, no hay que devolverlo. Aún no ha
  // llegado, y parecería que no lo tiene nadie.
  const focusLeavesRef = useRef(false);
  const setOpen = useCallback(
    (next: boolean, reason?: OpenChangeReason) => {
      focusLeavesRef.current = reason === "focus-out";
      setValue(next);
    },
    [setValue],
  );

  // En el estado, y no solo en la ref: de dónde está depende de dónde cuelga la lista.
  const [button, setButton] = useState<HTMLElement | null>(null);
  const root = portalRoot(useContext(DialogElementContext), open ? button : null);

  const { refs, context, floatingStyles } = useFloating<HTMLElement>({
    open,
    onOpenChange: (next, _event, reason) => {
      setOpen(next, reason);
    },
    placement,
    middleware: [
      offset(4),
      flip(),
      shift({ padding: 4 }),
      size({
        padding: 4,
        apply: ({ availableHeight, elements }) => {
          elements.floating.style.setProperty(
            "--ig-menu-max-height",
            `${String(Math.max(80, availableHeight))}px`,
          );
        },
      }),
    ],
    // Si tu CSS quita su botón con el menú abierto, como uno que solo sale en el móvil al
    // girarlo, no queda al lado de qué ponerlo: se cierra. Solo si antes se veía: en jsdom no
    // ocupa sitio nada.
    //
    // Uno invisible (`visibility: hidden`) sí lo ocupa, y cuenta solo desde que cambia la
    // ventana: el que se ve con el puntero en su fila se esconde al ir hacia el menú.
    whileElementsMounted: (reference, menu, update) => {
      const button = reference as Element;
      const { defaultView: view, documentElement } = button.ownerDocument;
      let wasSeen = false;
      let stopWatching: (() => void) | undefined;
      const look = () => {
        const { width, height } = button.getBoundingClientRect();
        const isSeen = width + height > 0 && !(stopWatching && isHidden(button, documentElement));
        if (wasSeen && !isSeen) setOpen(false);
        else update();
        wasSeen = isSeen;
      };
      const watch = () => {
        stopWatching = watchShown(button, look);
      };
      // Delante de lo que escucha `autoUpdate`: cuando llame a `look`, ya cuenta lo invisible.
      view?.addEventListener("resize", watch, { once: true });
      const stopUpdating = autoUpdate(button, menu, look);
      return () => {
        stopUpdating();
        view?.removeEventListener("resize", watch);
        stopWatching?.();
      };
    },
  });

  // Al cerrarse, el foco que estaba dentro vuelve al botón. Floating UI lo hace en un
  // microtask, que es tarde: el `Dialog` que abre una opción ya ha apuntado que no lo
  // tenía nadie, y a un campo con `autoFocus` se lo quita.
  const wasOpenRef = useRef(open);
  useIsoLayoutEffect(() => {
    const closed = wasOpenRef.current && !open;
    wasOpenRef.current = open;
    const boton = refs.domReference.current;
    if (closed && !focusLeavesRef.current && !focusedFrom(boton)) {
      boton?.focus({ preventScroll: true });
    }
  }, [open, refs]);

  // Si a su botón lo quita React, lo mismo que si lo esconde tu CSS. Se mira en la ref, que ya está al
  // día: al volver de `<Activity>` o de `<Suspense>`, el estado aún dice que no hay botón.
  const hadButtonRef = useRef(false);
  useIsoLayoutEffect(() => {
    const hasButton = refs.domReference.current !== null;
    if (open && hadButtonRef.current && !hasButton) setOpen(false);
    hadButtonRef.current = hasButton;
  }, [open, button, refs, setOpen]);

  // Los elementos de los `MenuItem`, y lo que se lee de cada uno, para buscar por la letra.
  const listRef = useRef<Array<HTMLElement | null>>([]);
  const textsRef = useRef<Array<string | null>>([]);
  const typingRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const click = useClick(context);

  // Con `bubbles`, un Escape cierra a la vez un menú y el que lleva dentro, o
  // la ayuda de una opción.
  const dismiss = useLayerDismiss(context, {
    bubbles: { escapeKey: true },
  });

  // El `role`, `aria-haspopup`, `aria-expanded` y `aria-controls`.
  const role = useRole(context, { role: "menu" });

  // `"auto"`: abierto con el teclado enfoca el primero o el último, según la flecha; con
  // el ratón, ninguno. `disabledIndices`, solo los que no se ven, que si no las flechas no
  // pasan de ahí. Sin él se salta los deshabilitados, y quien usa un lector de pantalla
  // tiene que saber que están.
  const listNavigation = useListNavigation(context, {
    listRef,
    activeIndex,
    onNavigate: setActiveIndex,
    loop: true,
    focusItemOnOpen: "auto",
    disabledIndices: (i) => !isShown(listRef.current[i], refs.floating.current),
  });

  const typeahead = useTypeahead(context, {
    listRef: textsRef,
    activeIndex,
    onMatch: (idx: number) => {
      // Con el menú cerrado, escribir en el botón no lleva a ninguno.
      if (open) setActiveIndex(idx);
    },
    // Un emoji delante no se puede escribir: «📁 Abrir» se encuentra también con la «a».
    findMatch: (all, typed) => {
      const starts = (text: string) => text.toLocaleLowerCase().startsWith(typed.toLocaleLowerCase());
      return all.find(
        (text) => text && (starts(text) || starts(text.replace(/^[^\p{L}\p{N}]+/u, ""))),
      );
    },
    onTypingChange: (typing) => {
      typingRef.current = typing;
    },
  });

  // Un item que aparece, se va o cambia de sitio con el menú abierto corre el puesto de
  // los demás, y `activeIndex` seguiría señalando el de antes: la primera flecha o letra
  // se saltaría uno o no se movería. Antes de que Floating UI lea la tecla se ponen al
  // día la lista (en el orden de la página y sin huecos), los textos y el puesto del
  // enfocado, `null` si se ha ido. `flushSync`, porque copia `activeIndex` en un efecto y
  // lo necesita en este mismo evento; solo corre si el puesto cambió.
  const alDia = useMemo(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const items = listRef.current
        .filter((item) => item !== null)
        .sort((a, b) =>
          a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1,
        );
      listRef.current = items;
      const menu = refs.floating.current;
      textsRef.current = items.map((item) => menu && textOf(item, menu));
      const i = items.findIndex((item) => item === e.target);
      const puesto = i === -1 ? null : i;
      if (puesto === activeIndex) return;
      flushSync(() => {
        setActiveIndex(puesto);
      });
    };
    // También en el botón: abierto con el ratón, el foco sigue ahí. De Inicio y Fin no se ocupa
    // ahí Floating UI, y lo que se movería es la página.
    const onButtonKeyDown = (e: KeyboardEvent) => {
      onKeyDown(e);
      const toEnd = e.key === "End";
      if (!open || !(toEnd || e.key === "Home") || isShortcut(e)) return;
      e.preventDefault();
      e.stopPropagation();
      const shown = (item: HTMLElement | null) => isShown(item, refs.floating.current);
      const items = listRef.current;
      setActiveIndex(toEnd ? items.findLastIndex(shown) : items.findIndex(shown));
    };
    return { reference: { onKeyDown: onButtonKeyDown }, floating: { onKeyDown } };
  }, [activeIndex, open, refs]);

  // `alDia`, la primera: los manejadores corren en el orden de la lista.
  const { getReferenceProps, getFloatingProps, getItemProps } =
    useInteractions([alDia, click, dismiss, role, listNavigation, typeahead]);

  // Envueltas y no sueltas: Floating UI las declara como métodos, aunque no usan `this`.
  const setReference = useCallback(
    (node: HTMLElement | null) => {
      refs.setReference(node);
      setButton(node);
    },
    [refs],
  );
  const setFloating = useCallback(
    (node: HTMLElement | null) => {
      escapeClipping(node);
      refs.setFloating(node);
    },
    [refs],
  );
  const ctxValue = useMemo(
    () => ({
      open,
      setOpen,
      closeOnSelect,
      getReferenceProps,
      getFloatingProps,
      getItemProps,
      listRef,
      typingRef,
      setReference,
      setFloating,
      context,
      floatingStyles,
      root,
    }),
    [
      open,
      setOpen,
      closeOnSelect,
      getReferenceProps,
      getFloatingProps,
      getItemProps,
      setReference,
      setFloating,
      context,
      floatingStyles,
      root,
    ],
  );

  return (
    <MenuContext.Provider value={ctxValue}>
      {/* Si este menú vive en un grupo de otro, sus etiquetas no son de ese grupo. */}
      <MenuGroupContext.Provider value={null}>
        <div ref={ref} className={cn("ig-menu", className)} {...rest}>
          {children}
        </div>
      </MenuGroupContext.Provider>
    </MenuContext.Provider>
  );
}
