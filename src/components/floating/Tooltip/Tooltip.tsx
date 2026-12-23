"use client";

import {
  Children,
  cloneElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLProps,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { Slot } from "@/components/Slot";
import {
  FloatingNode,
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useMergeRefs,
} from "@floating-ui/react";
import { cn } from "@/utils/cn";
import { DialogElementContext } from "@/components/Dialog/DialogContext";
import { placementData, type FloatingPlacement } from "../primitives/placement";
import { useFloatingNode } from "../primitives/useFloatingNode";
import { useLayerDismiss } from "../primitives/useLayerDismiss";

const REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
const REACT_MEMO_TYPE = Symbol.for("react.memo");

function getChildTypeName(type: unknown): string {
  if (typeof type === "string") return type;
  if (typeof type === "function") {
    return (
      (type as { displayName?: string }).displayName ??
      (type as { name?: string }).name ??
      "custom component"
    );
  }
  if (type != null && typeof type === "object") {
    const $$typeof = (type as { $$typeof?: symbol }).$$typeof;
    if ($$typeof === REACT_FORWARD_REF_TYPE) {
      const render = (
        type as { render?: { displayName?: string; name?: string } }
      ).render;
      if (render) {
        return render.displayName ?? render.name ?? "ForwardRef";
      }
      return "ForwardRef";
    }
    if ($$typeof === REACT_MEMO_TYPE) {
      return getChildTypeName((type as { type?: unknown }).type);
    }
  }
  return "custom component";
}

// `display:contents` hace que un span no tenga caja propia: para el layout,
// es como si no estuviera. Lo lleva el span del contenido de la burbuja.
const DISPLAY_CONTENTS: CSSProperties = { display: "contents" };

export type TooltipPlacement = FloatingPlacement;

export type TooltipVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface TooltipProps {
  /**
   * La ayuda: un texto, o elementos con texto (`<kbd>`, `<strong>`, `<Trans/>`). El
   * lector de pantalla la lee con lo que envuelve. Sin enlaces ni botones: no se
   * pueden pulsar.
   */
  content: ReactNode;
  /** Posición preferida relativa al child. Por defecto `"top"`. */
  placement?: TooltipPlacement | undefined;
  /** Color del tooltip. */
  variant?: TooltipVariant | undefined;
  /**
   * A qué ayuda: un solo elemento, que se pueda enfocar para que la ayuda salga
   * también con el teclado. No se envuelve en nada: el `Tooltip` le pasa lo suyo. Si
   * es un componente tuyo, tiene que aceptar `ref` y repartir `...rest` en su
   * elemento.
   */
  children: ReactElement;
  /** Delay en ms antes de mostrar al hover. Por defecto `0`. */
  openDelay?: number | undefined;
  /** Delay en ms antes de ocultar al desactivar. Por defecto `0`. */
  closeDelay?: number | undefined;
  /**
   * Dónde se monta la burbuja. Por defecto, el `Dialog` en el que esté y, si no
   * hay, `document.body`. Solo hace falta en un shadow root o en un `<dialog>` que
   * no sea del DS.
   */
  container?: HTMLElement | React.RefObject<HTMLElement | null> | null | undefined;
  /**
   * Cualquier prop adicional (event handlers, `ref`, aria-*, data-*,
   * etc.) que el consumer pase a Tooltip se forwardea al elemento child
   * final via el `<Slot>` primitive (D14 Bloque C beta.27).
   *
   * Habilita el patrón **nested asChild** crítico para el refactor Slot
   * DS-wide:
   *
   * ```tsx
   * <DialogClose asChild>
   *   <Tooltip content="Cancela y cierra">
   *     <Button variant="danger">×</Button>
   *   </Tooltip>
   * </DialogClose>
   * ```
   *
   * El outer Slot de DialogClose pasa props al `<Tooltip>` (close
   * onClick, ref); Tooltip los recibe en este index signature y los
   * forwardea al `<Button>` final via su Slot interno. Resultado: el
   * click en el botón cierra el dialog Y el botón sigue siendo el
   * anchor del tooltip. Pre-D14 Bloque C: Tooltip dropeaba props del
   * outer Slot (codex P2 round 2 sobre #109).
   */
  [key: string]: unknown;
}

/**
 * Tooltip — wrapper que muestra un texto contextual al hacer hover/focus
 * sobre el child. Usa **Floating UI** (`@floating-ui/react`) para
 * positioning robusto:
 *
 * - **Portal-out**: el tooltip vive en un `<FloatingPortal>` al final
 *   de `<body>`, escapando overflow:hidden de cualquier ancestor.
 * - **`flip` + `shift`**: si no cabe en el placement preferido, salta
 *   al opuesto o se desplaza para mantenerse visible en el viewport.
 * - **`offset(8px)`**: separación entre el child y el tooltip.
 * - **`autoUpdate`**: reposicionamiento al scroll/resize/transform.
 *
 * **A11y**:
 * - El child recibe `aria-describedby` apuntando a un `<span hidden>` con
 *   el `content`. Los lectores de pantalla siempre tienen acceso a él
 *   (incluso cuando el portal no está montado).
 * - **La burbuja se puede leer sin prisa** (WCAG 1.4.13): el puntero puede ir
 *   del child a la burbuja sin que se cierre, y si el child tiene el foco del
 *   teclado, sigue abierta aunque el puntero pase y se vaya. Su contenido va
 *   dentro de un `<span inert>`: no recibe ni el foco ni el puntero.
 * - `useLayerDismiss` (el `useDismiss` de FUI que consume el Escape con el
 *   que cierra) oculta el tooltip con Escape; dentro de un `Dialog`, ese
 *   Escape ya no cierra también el diálogo. `outsidePress` desactivado: un
 *   tooltip hover/focus-only no puede dejarse "abierto" por error —
 *   sale del hover/focus ya cierra. Sin esto, FUI montaría un listener
 *   global de pointerdown sobre `document` mientras open, ruido sin
 *   beneficio. Si en el futuro hay un Tooltip click-trigger (poco
 *   probable; usa Popover para eso), reabrir como prop opt-in.
 *
 * **D-01 / M-05 / B-03 / H-01 (RC1)**: refactor a Slot pattern +
 * primitives layer. El Tooltip ya **no renderiza wrapper span**:
 * devuelve el child clonado + el span de la descripción + el portal.
 * Esto cierra:
 *   - **D-01 / M-05**: rompía block-level layouts del consumer porque
 *     todo se envolvía en `<span class="ig-tooltip-wrapper">`.
 *   - **H-01 / B-03**: cascade dismiss vía `<FloatingTreeRoot>` +
 *     `useFloatingNode()` + `<FloatingNode>`. Sin tree, sigue
 *     funcionando independiente.
 *
 * **Migración desde CSS-only (pre-1.0.0-rc.1)**: la API pública
 * (props content/placement/variant) NO cambia. Las clases
 * `ig-tooltip-*` ahora se aplican al
 * elemento del portal en lugar del wrapper. Si tenías reglas CSS
 * dirigidas al wrapper `.ig-tooltip-wrapper` o ref / className en el
 * `<Tooltip>`, ese wrapper ya no existe: aplica los estilos directo
 * al child o envuélvelo manualmente.
 *
 * **Caveat — Tooltip sobre `<button disabled>` en Firefox** (L-03
 * gate review): Firefox NO dispara `mouseenter` / `pointerenter` /
 * `focus` sobre `<button disabled>` (Chrome/Safari sí). El span
 * con `aria-describedby` sigue funcionando para lectores de
 * pantalla, pero el portal visual no aparece al hover. Workaround
 * canónico: envolver el botón en un `<span>` y aplicar
 * `pointer-events: none` al botón disabled (el span recibe los
 * eventos):
 *
 * ```tsx
 * <Tooltip content="Acción no disponible">
 *   <span style={{ display: "inline-block" }}>
 *     <Button disabled style={{ pointerEvents: "none" }}>X</Button>
 *   </span>
 * </Tooltip>
 * ```
 *
 * El DS no aplica este wrapper automáticamente (Slot pattern: cero
 * elementos extras silenciosos).
 *
 * @example
 * <Tooltip content="Eliminar" placement="top">
 *   <IconButton aria-label="Eliminar">×</IconButton>
 * </Tooltip>
 *
 * @example // overflow:hidden ya NO recorta el tooltip (portal-out)
 * <div style={{ overflow: "hidden", width: 100 }}>
 *   <Tooltip content="Texto largo que escapa">
 *     <Button>Hover</Button>
 *   </Tooltip>
 * </div>
 *
 * @example // cascade dismiss con FloatingTreeRoot
 * <FloatingTreeRoot>
 *   <Popover content={<Tooltip content="..."><Button>Y</Button></Tooltip>}>
 *     <Button>X</Button>
 *   </Popover>
 * </FloatingTreeRoot>
 */
export function Tooltip({
  content,
  placement = "top",
  variant,
  children,
  openDelay = 0,
  closeDelay = 0,
  container,
  ...rest
}: TooltipProps) {
  const tooltipId = useId();
  // `toArray` abre los nodos perezosos: es como llegan a veces los hijos que un
  // Server Component pasa a un componente de cliente.
  const [child] = Children.toArray(children) as [
    ReactElement<HTMLProps<HTMLElement>>,
  ];
  // Dentro de un `asChild` (`<DialogClose asChild><Tooltip>…`) llegan las props de
  // fuera: van al hijo.
  const { ref: outerRef, ...outerProps } = rest as Record<string, unknown> & {
    ref?: Ref<HTMLElement>;
  };
  const { nodeId } = useFloatingNode();

  const warnedRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (warnedRef.current) return;
    if (typeof content === "string" && content.trim() === "") {
      warnedRef.current = true;
      console.warn(
        "[reactigoded] <Tooltip content> está vacío: no hay ayuda que ver ni que leer.",
      );
    }
  }, [content]);

  const [isOpen, setIsOpen] = useState(false);
  const dialogElement = useContext(DialogElementContext);
  const root = container ?? dialogElement;

  const { refs, floatingStyles, context } = useFloating({
    // Spread condicional: `useFloatingNodeId` devuelve `string | undefined`
    // y `exactOptionalPropertyTypes: true` prohíbe pasar `undefined`
    // explícito a un `nodeId?: string`. Si no hay tree, omitimos la prop.
    ...(nodeId !== undefined ? { nodeId } : {}),
    open: isOpen,
    onOpenChange: (open, _event, reason) => {
      // WCAG 1.4.13: que se vaya el puntero no la cierra si el child tiene el
      // foco del teclado. Escape, sí.
      const focused = document.activeElement;
      if (
        !open &&
        reason !== "escape-key" &&
        focused?.matches(":focus-visible") &&
        refs.domReference.current?.contains(focused)
      ) {
        return;
      }
      setIsOpen(open);
    },
    placement,
    // Con `absolute`, un diálogo recorta lo que cuelga de él.
    strategy: root === undefined ? "absolute" : "fixed",
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  const hover = useHover(context, {
    move: false,
    delay: { open: openDelay, close: closeDelay },
    // WCAG 1.4.13: de camino a la burbuja no se cierra.
    handleClose: safePolygon(),
  });
  const focus = useFocus(context);
  // L-01: Tooltip es hover/focus-only. `outsidePress: false` evita
  // que FUI monte un listener global de pointerdown en document
  // mientras open — sin beneficio porque el cierre ya lo manejan
  // useHover/useFocus al perder hover o blur. Escape sí queda
  // habilitado (estándar APG: `Escape` cierra cualquier popup).
  //
  // H-01 (RC1): con FloatingTreeRoot, `Escape` se propaga en cascada
  // por el árbol — cierra el tooltip y también los flotantes ancestros
  // (Menu, Popover) registrados como nodos. `bubbles.escapeKey: true`
  // es REQUERIDO para activar la propagación — sin él, `useDismiss`
  // no emite el evento `dismiss` al tree y el cascade efectivamente
  // no funciona (el tooltip se cierra pero los ancestros NO se
  // enteran). Codex P1 review sobre PR #62 detectó el bug en revisión.
  // `bubbles.outsidePress` es irrelevante aquí porque outsidePress
  // está deshabilitado entero. El `Dialog` del DS no es un nodo del
  // árbol sino un `<dialog>` nativo: `useLayerDismiss` consume el Escape
  // que cierra el tooltip para que no cierre también el diálogo.
  const dismiss = useLayerDismiss(context, {
    outsidePress: false,
    bubbles: { escapeKey: true },
  });
  // No usamos `useRole` porque añade un `aria-describedby` dinámico al
  // referencia (apuntando al floating element) que se sobreescribiría
  // con el nuestro al `cloneElement`. Nuestra estrategia a11y es:
  // mantener un `<span role="tooltip">` oculto PERMANENTE como el
  // referente estable de aria-describedby. El portal flotante es
  // decoración visual.
  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    dismiss,
  ]);

  // Ref callbacks explícitos, no `refs.setX` suelto: FUI los TIPA como
  // métodos aunque los IMPLEMENTA como funciones estables sin `this`, así que
  // extraerlos deja un método sin receptor a ojos de TypeScript.
  const setReferenceRef = useCallback(
    (node: HTMLElement | null) => {
      refs.setReference(node);
    },
    [refs],
  );
  const setFloatingRef = useCallback(
    (node: HTMLElement | null) => {
      refs.setFloating(node);
    },
    [refs],
  );

  const referenceRef = useMergeRefs([setReferenceRef, outerRef ?? null]);

  // Un componente propio que no pasa `ref` o `...rest` a su elemento deja el
  // tooltip sin abrirse, y no se nota hasta probarlo. El `aria-describedby`
  // que ponemos abajo viaja con los handlers: si no está en el DOM, ellos
  // tampoco. Dos segundos, porque el child puede tardar en pintar algo.
  const descriptionRef = useRef<HTMLSpanElement>(null);
  const componentName =
    typeof child.type === "string" ? null : getChildTypeName(child.type);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (componentName === null) return;
    const timer = setTimeout(() => {
      const root = descriptionRef.current?.getRootNode() as
        | ParentNode
        | undefined;
      const described = root?.querySelector(
        `[aria-describedby~="${tooltipId}"]`,
      );
      const missing = [
        refs.domReference.current === null && "`ref`",
        !described && "`...rest`",
      ].filter(Boolean);
      if (missing.length === 0) return;
      console.warn(
        `[reactigoded] <Tooltip>: <${componentName}> no pasa ${missing.join(" ni ")} a su elemento del DOM, así que el tooltip no funciona. ` +
          "Acepta `ref` como una prop más y reparte `...rest` en el elemento raíz.",
      );
    }, 2000);
    return () => {
      clearTimeout(timer);
    };
  }, [componentName, refs, tooltipId]);

  // Un elemento puede tener varias descripciones: se suman.
  const describedBy = [
    outerProps["aria-describedby"],
    child.props["aria-describedby"],
    tooltipId,
  ]
    .filter((id) => typeof id === "string" && id !== "")
    .join(" ");

  // D-01 / M-05 (RC1): Slot pattern. Devolvemos un Fragment con:
  //   1. El child clonado (anchor del tooltip).
  //   2. El span oculto de la descripción, con id estable. SSR-friendly
  //      (no portal).
  //   3. Portal flotante condicional (solo cuando isOpen).
  //
  // Sin `<span ig-tooltip-wrapper>` envolviendo: el child mantiene su
  // contexto de layout original (block/inline/grid/etc) sin que el
  // DS introduzca un inline-element silencioso.
  //
  // H-01 / B-03 (RC1): `<FloatingNode id={nodeId}>` envuelve el portal
  // para registrar este float en el FloatingTree (cascade dismiss).
  // Si no hay FloatingTreeRoot ancestor, `nodeId` es `undefined` y
  // omitimos `<FloatingNode>` — el portal funciona igual independiente.
  //
  // Sin `root`, el portal va a `body`. Con `null` (el `<dialog>` se está
  // montando) espera.
  //
  // C-01 extendido (codex P1 follow-up): `inert` neutraliza la interactividad
  // si `content` lleva un `<button>` o un `<a>`: el contenido nunca debe ser
  // tab target. Para contenido interactivo usar Popover. Va en un span propio
  // y no en la burbuja, que entonces no recibiría el puntero; por lo mismo se
  // quita el `tabIndex={-1}` que pone Floating UI: un clic la enfocaría.
  const portal = isOpen && (
    <FloatingPortal {...(root === undefined ? {} : { root })}>
      <span
        role="tooltip"
        aria-labelledby={tooltipId}
        ref={setFloatingRef}
        style={floatingStyles}
        className={cn(
          "ig-tooltip",
          variant && `ig-tooltip-${variant}`,
        )}
        {...placementData(context.placement)}
        {...getFloatingProps({ tabIndex: undefined })}
      >
        <span inert style={DISPLAY_CONTENTS}>
          {content}
        </span>
      </span>
    </FloatingPortal>
  );

  return (
    <>
      <Slot {...getReferenceProps(outerProps)} ref={referenceRef}>
        {cloneElement(child, { "aria-describedby": describedBy })}
      </Slot>
      {/* La descripción está siempre, para que se lea al llegar al elemento y no
          solo con la burbuja a la vista. `aria-describedby` lee lo oculto. */}
      <span ref={descriptionRef} id={tooltipId} hidden>
        {content}
      </span>
      {nodeId === undefined ? (
        portal
      ) : (
        <FloatingNode id={nodeId}>{portal}</FloatingNode>
      )}
    </>
  );
}
