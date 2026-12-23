"use client";

import {
  useCallback,
  useContext,
  useId,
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
  type Placement,
} from "@floating-ui/react";
import { cn } from "@/utils/cn";
import { DialogElementContext } from "@/components/Dialog/DialogContext";
import { useControllableState } from "@/hooks/useControllableState";
import { useIsoLayoutEffect } from "@/utils/useIsoLayoutEffect";
import { useFloatingNode } from "@/components/floating/primitives/useFloatingNode";
import { useLayerDismiss } from "@/components/floating/primitives/useLayerDismiss";
import { MenuContext, MenuGroupContext } from "./MenuContext";

export type MenuAlign = "left" | "right";
export type MenuDirection = "down" | "up";

export interface MenuProps extends HTMLAttributes<HTMLDivElement> {
  /** Estado abierto (modo controlado). Si se omite, el componente gestiona su propio estado. */
  open?: boolean | undefined;
  /** Estado inicial (modo no controlado). Por defecto `false`. */
  defaultOpen?: boolean | undefined;
  /** Callback al abrir/cerrar. Disparado en ambos modos. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Alineación horizontal del menu. Por defecto `"left"`. */
  placement?: MenuAlign | undefined;
  /** Hacia dónde abre verticalmente. Por defecto `"down"`. */
  direction?: MenuDirection | undefined;
  /** Si los `MenuItem` cierran el menu al activarse. Por defecto `true`. */
  closeOnSelect?: boolean | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/**
 * Menu — menú desplegable accesible.
 *
 * Compón con `MenuTrigger`, `MenuContent`, `MenuItem`, `MenuGroup`,
 * `MenuLabel`, `MenuSeparator`. Cierra con ESC, al hacer click fuera y al
 * salir con Tab o Shift+Tab; soporta navegación con ↑/↓/Home/End/Enter/
 * Espacio + typeahead (foco por primera letra) siguiendo el patrón WAI-ARIA
 * APG menu-button.
 *
 * **C-03 (RC1)**: migración a `@floating-ui/react` sobre la capa
 * `floating/primitives/` (compartida con Tooltip + futuros Popover/
 * HoverCard). Reemplaza ~600 LOC hand-rolled de outside-click/escape/
 * arrow-keys por hooks composables FUI con APG menu pattern completo:
 *
 * - `useListNavigation`: flechas + Home/End + loop.
 * - `useTypeahead`: focus por primera letra (APG menu).
 * - `useLayerDismiss({ bubbles.escapeKey: true })`: `useDismiss` de FUI con
 *   cascade dismiss vía `<FloatingTreeRoot>` opt-in (cierra ancestros
 *   registrados) y que consume el Escape que cierra el menú: dentro de un
 *   `Dialog`, ese Escape ya no cierra también el diálogo.
 * - `useFloatingNode`: registro en el tree para anidación.
 * - `<FloatingFocusManager>`: focus trap + return al trigger al cerrar.
 *
 * **Positioning**: FUI completo desde D2/beta.24. `MenuContent` se monta
 * en `<FloatingPortal>` y aplica `floatingStyles` inline con
 * `flip`/`shift`/`offset`; además expone `data-side`/`data-align` para
 * hooks CSS de animación o edge styling. El wrapper `.ig-menu` conserva
 * solo el trigger/contexto, no posiciona ni muestra el content.
 *
 * Modo controlado: pasa `open` + `onOpenChange`. Modo no controlado: omite `open`.
 *
 * @example
 * <Menu>
 *   <MenuTrigger>Acciones ▼</MenuTrigger>
 *   <MenuContent>
 *     <MenuItem onClick={editar}>Editar</MenuItem>
 *     <MenuSeparator />
 *     <MenuItem danger onClick={borrar}>Eliminar</MenuItem>
 *   </MenuContent>
 * </Menu>
 *
 * @example // cascade dismiss con FloatingTreeRoot (Menu dentro de Dialog)
 * <FloatingTreeRoot>
 *   <Dialog open>
 *     <Menu>
 *       <MenuTrigger>...</MenuTrigger>
 *       <MenuContent>...</MenuContent>
 *     </Menu>
 *   </Dialog>
 * </FloatingTreeRoot>
 */
export function Menu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  placement = "left",
  direction = "down",
  closeOnSelect = true,
  className,
  children,
  ref,
  ...rest
}: MenuProps) {
  const reactId = useId();
  const triggerId = `${reactId}-trigger`;
  const menuId = `${reactId}-menu`;

  const { value: open, setValue } = useControllableState<boolean>({
    component: "Menu",
    prop: "open",
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });

  const { nodeId } = useFloatingNode();

  // Mapeo placement DS → FUI placement string. El DS expone props
  // separadas (placement: align horizontal + direction: dirección
  // vertical) por compat con la API antigua; FUI usa un único string.
  const fuiPlacement: Placement =
    direction === "up"
      ? placement === "right"
        ? "top-end"
        : "top-start"
      : placement === "right"
        ? "bottom-end"
        : "bottom-start";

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

  const enDialogo = useContext(DialogElementContext) !== undefined;

  const { refs, context, floatingStyles } = useFloating({
    ...(nodeId !== undefined ? { nodeId } : {}),
    open,
    onOpenChange: (next, _event, reason) => {
      setOpen(next, reason);
    },
    placement: fuiPlacement,
    // Con `absolute`, un diálogo recorta lo que cuelga de él.
    strategy: enDialogo ? "fixed" : "absolute",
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
    whileElementsMounted: autoUpdate,
  });

  // Al cerrarse, el foco que estaba dentro vuelve al botón. FUI lo hace en un
  // microtask, que es tarde: el `Dialog` que abre una opción ya ha apuntado que no
  // lo tenía nadie, y a un campo con `autoFocus` se lo quita.
  const wasOpenRef = useRef(open);
  useIsoLayoutEffect(() => {
    const closed = wasOpenRef.current && !open;
    wasOpenRef.current = open;
    if (!closed || focusLeavesRef.current || document.activeElement !== document.body) {
      return;
    }
    const boton = refs.domReference.current;
    if (boton instanceof HTMLElement) boton.focus({ preventScroll: true });
  }, [open, refs]);

  // Refs de items para useListNavigation/useTypeahead. listRef registra
  // los HTMLElement de cada MenuItem (en orden de aparición); labelsRef
  // registra el texto plano para typeahead matching.
  const listRef = useRef<Array<HTMLElement | null>>([]);
  const labelsRef = useRef<Array<string | null>>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // useClick: trigger toggle con click + Space/Enter (button nativo).
  const click = useClick(context);

  // useLayerDismiss: outside click + Escape (useDismiss de FUI) y consume el
  // Escape que cierra el menú, para que no llegue al <dialog> que lo contenga.
  // bubbles.escapeKey: true para cascade vía FloatingTreeRoot (mismo patrón
  // que Tooltip H-01).
  const dismiss = useLayerDismiss(context, {
    bubbles: { escapeKey: true },
  });

  // useRole: aplica aria-haspopup="menu" al reference, role="menu" al
  // floating, role="menuitem" a items (via getItemProps).
  const role = useRole(context, { role: "menu" });

  // useListNavigation: flechas ↑/↓ entre items, Home/End, wrap.
  // focusItemOnOpen="auto": al abrir por teclado, foca primer/último
  // según la tecla; al abrir por click, NO foca ningún item.
  // disabledIndices=[]: por defecto FUI se salta los items deshabilitados, y el
  // APG los quiere enfocables. También se saltaba los huecos de los que se
  // fueron, pero de esos ya se encarga `alDia`.
  const listNavigation = useListNavigation(context, {
    listRef,
    activeIndex,
    onNavigate: setActiveIndex,
    loop: true,
    focusItemOnOpen: "auto",
    disabledIndices: [],
  });

  // useTypeahead: focus por primera letra (APG menu). Solo aplica
  // cuando el menu está open (guard inline para evitar onMatch
  // disparar fuera del estado abierto). exactOptionalPropertyTypes
  // prohíbe `onMatch: undefined`, así que pasamos siempre un callback
  // que internamente comprueba `open`.
  const typeahead = useTypeahead(context, {
    listRef: labelsRef,
    activeIndex,
    onMatch: (idx: number) => {
      if (open) setActiveIndex(idx);
    },
  });

  // Con el menú abierto, un item que aparece o se va (o un cambio de orden)
  // corre el puesto de los demás, y `activeIndex` sigue señalando el de antes:
  // la primera flecha o letra se saltaba un item o no se movía. FUI solo lo
  // corrige cuando un item RECIBE el foco, así que aquí se ponen al día, antes
  // de que lea la tecla, la lista (en el orden de la página y sin huecos) y el
  // índice del item enfocado, o `null` si el que lo tenía se fue. `flushSync`
  // porque FUI copia `activeIndex` en un efecto y lo necesita en este mismo
  // evento; solo corre si el puesto cambió.
  const alDia = useMemo(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const items = listRef.current
        .flatMap((node, i) =>
          node === null ? [] : [{ node, label: labelsRef.current[i] ?? null }],
        )
        .sort((a, b) =>
          a.node.compareDocumentPosition(b.node) &
          Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1,
        );
      listRef.current = items.map(({ node }) => node);
      labelsRef.current = items.map(({ label }) => label);
      const i = items.findIndex(({ node }) => node === e.target);
      const puesto = i === -1 ? null : i;
      if (puesto === activeIndex) return;
      flushSync(() => {
        setActiveIndex(puesto);
      });
    };
    // También en el botón: abierto con el ratón, el foco sigue ahí.
    return { reference: { onKeyDown }, floating: { onKeyDown } };
  }, [activeIndex]);

  // `alDia` va la primera: FUI llama a los handlers en el orden de la lista.
  const { getReferenceProps, getFloatingProps, getItemProps } =
    useInteractions([alDia, click, dismiss, role, listNavigation, typeahead]);

  // Ref callbacks explícitos en vez de pasar `refs.setReference` suelto.
  // FUI los TIPA como métodos (`setReference(node): void`) aunque los
  // IMPLEMENTA como funciones estables sin `this` — así que extraerlos deja
  // un método sin receptor a ojos de TypeScript. Envolverlos declara lo que
  // realmente son en este contexto: ref callbacks. `refs` es estable en FUI,
  // luego la identidad de estos también lo es y la memoización no cambia.
  const setReference = useCallback(
    (node: HTMLElement | null) => {
      refs.setReference(node);
    },
    [refs],
  );
  const setFloating = useCallback(
    (node: HTMLElement | null) => {
      refs.setFloating(node);
    },
    [refs],
  );
  const ctxValue = useMemo(
    () => ({
      open,
      setOpen,
      triggerId,
      menuId,
      closeOnSelect,
      getReferenceProps,
      getFloatingProps,
      getItemProps,
      listRef,
      labelsRef,
      activeIndex,
      setActiveIndex,
      setReference,
      setFloating,
      context,
      floatingStyles,
      nodeId,
    }),
    [
      open,
      setOpen,
      triggerId,
      menuId,
      closeOnSelect,
      getReferenceProps,
      getFloatingProps,
      getItemProps,
      activeIndex,
      setReference,
      setFloating,
      context,
      floatingStyles,
      nodeId,
    ],
  );

  // D2 (RC1 gate review beta.24): modifier classes `.ig-menu-up`,
  // `.ig-menu-right`, `.ig-menu-open` ELIMINADAS. Pre-D2 controlaban
  // positioning + visibility CSS-driven (overflow:hidden ancestor
  // clipaba el menu, sin flip/shift aplicado). Post-D2:
  //   - positioning via `floatingStyles` inline aplicado en MenuContent.
  //   - data-side/data-align attributes en MenuContent para CSS hooks.
  //   - visibility via unmount-on-close en MenuContent (no CSS hide).
  // El wrapper `.ig-menu` sigue siendo container del trigger (positioning
  // base) pero NO maneja content positioning ni visibility.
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
