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
  type RefObject,
} from "react";
import { Slot } from "@/components/Slot";
import {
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
import { focusedFrom } from "@/utils/focusedFrom";
import { hasContent } from "@/utils/hasContent";
import { DialogElementContext } from "@/components/Dialog/DialogContext";
import {
  escapeClipping,
  placementData,
  portalRoot,
  type FloatingPlacement,
} from "@/components/floating/primitives/placement";
import { useLayerDismiss } from "@/components/floating/primitives/useLayerDismiss";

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
  | "neutral"
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface TooltipProps {
  /**
   * La ayuda: un texto, o elementos con texto (`<kbd>`, `<strong>`, `<Trans/>`). El
   * lector de pantalla la lee con lo que envuelve, y entera, también lo que lleve
   * `aria-hidden`: para un icono, un `<svg>`. Sin enlaces ni botones: no se pueden
   * pulsar. Con `null` o `false` no sale.
   */
  content: ReactNode;
  /** Dónde sale, si cabe: el lado y con qué borde se alinea. Por defecto `"top"`. */
  placement?: TooltipPlacement | undefined;
  /** De qué color es la burbuja. Por defecto `"neutral"`. */
  variant?: TooltipVariant | undefined;
  /** Una clase para la burbuja: la de un color tuyo, por ejemplo. */
  contentClassName?: string | undefined;
  /**
   * A qué ayuda: un solo elemento, que se pueda enfocar para que la ayuda salga
   * también con el teclado. No se envuelve en nada: el `Tooltip` le pasa lo suyo. Si
   * es un componente tuyo, tiene que aceptar `ref` y repartir `...rest` en su
   * elemento.
   */
  children: ReactElement;
  /**
   * Cuánto hay que dejar el puntero encima para que salga, en ms. Con el teclado sale
   * al momento. Por defecto `0`.
   */
  openDelay?: number | undefined;
  /** Cuánto tarda en irse al quitar el puntero, en ms. Por defecto `0`. */
  closeDelay?: number | undefined;
  /**
   * Dónde se monta la burbuja. Por defecto, en `document.body` y, si lo que explica está
   * en algo que va por encima de la página (un `Dialog`, un `popover`, un toast, algo a
   * pantalla completa), dentro de ello. Solo hace falta en un shadow root o en un `<iframe>`.
   */
  container?: HTMLElement | RefObject<HTMLElement | null> | null | undefined;
}

/**
 * Tooltip — una ayuda breve, que sale al pasar el puntero por algo o al enfocarlo con el
 * teclado y se va con Escape. Nada de alrededor la recorta, y si no cabe donde pides,
 * sale por otro lado.
 *
 * El lector de pantalla la lee como descripción (`aria-describedby`), detrás del nombre
 * y sin sustituirlo: un botón con solo un icono necesita además su `aria-label`.
 *
 * No dejes en ella nada imprescindible: con el dedo solo sale al pulsar, cuando ya es
 * tarde. Para algo que se pulse, `Menu` o `Dialog`.
 *
 * Sobre un `Button` con `disabled` no sale: no le llegan ni el puntero ni el foco. Si hay
 * que decir por qué no se puede, escríbelo al lado.
 *
 * @example
 * <Tooltip content="Se borra sin pasar por la papelera">
 *   <Button variant="danger">Borrar</Button>
 * </Tooltip>
 *
 * @example
 * <Tooltip content="Ctrl + C" placement="right">
 *   <IconButton aria-label="Copiar">⧉</IconButton>
 * </Tooltip>
 */
export function Tooltip({
  content,
  placement = "top",
  variant = "neutral",
  contentClassName,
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
  // Se cierra del todo, y no solo se esconde: si no, saldría sola al volver a haber algo que decir.
  if (isOpen && !hasContent(content)) setIsOpen(false);
  // En el estado, y no solo en la ref: de dónde está depende cómo se coloca la burbuja.
  const [button, setButton] = useState<HTMLElement | null>(null);
  const ownRoot = portalRoot(useContext(DialogElementContext), isOpen ? button : null);
  const root = container ?? ownRoot;

  const { refs, floatingStyles, context } = useFloating({
    open: isOpen,
    onOpenChange: (open, _event, reason) => {
      // WCAG 1.4.13: que se vaya el puntero no la cierra si el child tiene el
      // foco del teclado. Escape, sí.
      const reference = refs.domReference.current;
      const focused = focusedFrom(reference);
      if (
        !open &&
        reason !== "escape-key" &&
        focused?.matches(":focus-visible") &&
        reference?.contains(focused)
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
  // Sin `outsidePress`: se cierra al irse el puntero o el foco, y un clic en
  // otra parte no la quita de lo que sigue enfocado. Con `bubbles`, un Escape
  // cierra a la vez la ayuda de una opción y su menú.
  const dismiss = useLayerDismiss(context, {
    outsidePress: false,
    bubbles: { escapeKey: true },
  });
  // Sin `useRole`: su `aria-describedby` apunta a la burbuja, que solo está mientras
  // se ve.
  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    dismiss,
  ]);

  // Envueltas y no sueltas: Floating UI las declara como métodos, aunque no usan `this`.
  const setReferenceRef = useCallback(
    (node: HTMLElement | null) => {
      refs.setReference(node);
      setButton(node);
    },
    [refs],
  );
  const setFloatingRef = useCallback(
    (node: HTMLElement | null) => {
      escapeClipping(node, ownRoot);
      refs.setFloating(node);
    },
    [refs, ownRoot],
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

  // Sin `root`, a `body`. Con `null` (el `<dialog>` se está montando) espera.
  //
  // `inert`, para que lo que lleve dentro no reciba el foco. Va en un span propio y no
  // en la burbuja, que entonces no recibiría el puntero; y a ella se le quita el
  // `tabIndex={-1}` de Floating UI, para que un clic no la enfoque.
  const portal = isOpen && (
    <FloatingPortal {...(root === undefined ? {} : { root })}>
      <span
        role="tooltip"
        aria-labelledby={tooltipId}
        // Los toasts anuncian lo que entra en ellos, y la ayuda ya se lee con su botón.
        aria-live={ownRoot?.ariaLive ? "off" : undefined}
        ref={setFloatingRef}
        style={floatingStyles}
        className={cn("ig-tooltip", variant !== "neutral" && `ig-tone-${variant}`, contentClassName)}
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
      <Slot
        // El botón no cambia por llevar una ayuda: sin `type`, envía su formulario.
        {...(child.type === "button" && { type: "submit" })}
        {...getReferenceProps(outerProps)}
        ref={referenceRef}
      >
        {cloneElement(child, { "aria-describedby": describedBy })}
      </Slot>
      {/* La descripción está siempre, para que se lea al llegar al elemento y no
          solo con la burbuja a la vista. `aria-describedby` lee lo oculto. */}
      <span ref={descriptionRef} id={tooltipId} hidden>
        {content}
      </span>
      {portal}
    </>
  );
}
