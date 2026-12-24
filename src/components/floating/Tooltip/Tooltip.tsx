"use client";

import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { Slot } from "@/components/Slot";

/**
 * Extrae texto plano de un ReactNode arbitrario. Usado para el span
 * sr-only del Tooltip — garantiza que el referente de aria-describedby
 * contiene solo string (sin focusables que crearían un focus trap
 * invisible al estar dentro de un elemento sr-only fuera del viewport).
 *
 * Resuelve simultáneamente:
 * - Codex P1 sobre PR #52 (original): ReactNode interactivo en sr-only
 *   atrapaba focus al teclado de forma invisible.
 * - Codex P1 post-audit: `inert` en sr-only rompía aria-describedby
 *   al excluir el subárbol del a11y tree.
 *
 * Net result: el sr-only renderiza solo string puro, sin necesidad de
 * `inert`. aria-describedby resuelve correctamente. Cero focus traps.
 *
 * Mapping:
 * - `string` / `number` → `String(node)`
 * - `boolean` / `null` / `undefined` → `""`
 * - `Array` → concat recursivo (`join("")`)
 * - `ReactElement` → recursión sobre `props.children`
 * - Otros (Portal, función, símbolo) → `""`
 *
 * **Nota M-04 (codex P2 sobre PR #89 round 2)**: la concat con `""`
 * (sin separador) es correcta porque JSX ya preserva los espacios en
 * los strings literales adyacentes a elementos. `<>Hello <b>World</b>!</>`
 * serializa children como `["Hello ", <b>"World"</b>, "!"]` — el
 * espacio entre "Hello" y "World" vive al final de "Hello ", no debe
 * añadirse. Inyectar `" "` rompe casos legítimos de tokens contiguos
 * como `["v1", ".2"]` → "v1 .2" (debería ser "v1.2") o
 * `["foo", "@", "bar.com"]` → "foo @ bar.com". El consumer es dueño
 * de los espacios; el helper solo serializa lo que React entrega.
 */
function extractText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join("");
  }
  if (isValidElement(node)) {
    const children = (node.props as { children?: ReactNode }).children;
    return extractText(children);
  }
  return "";
}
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

// M-04 (RC1): los 12 placements de Floating UI. 4 sides × 3 alignments
// (base, -start, -end). Floating UI ya posiciona vía inline styles —
// la clase `ig-tooltip-place-${placement}` queda como hook informativo
// para consumers que quieran reglas CSS dirigidas (no añadimos reglas
// concretas en el DS porque rompería el contrato "vacías en CSS").
export type TooltipPlacement =
  | "top"
  | "top-start"
  | "top-end"
  | "right"
  | "right-start"
  | "right-end"
  | "bottom"
  | "bottom-start"
  | "bottom-end"
  | "left"
  | "left-start"
  | "left-end";

export type TooltipVariant =
  | "brand"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface TooltipProps {
  /**
   * Contenido del tooltip. Acepta `string` (recomendado para a11y) o
   * `ReactNode` para casos con formatting (negrita, links, fragmentos).
   *
   * **A11y — preferir string**: el SR-only `<span role="tooltip">` que
   * contiene este valor es el referente de `aria-describedby` del child.
   * Los SR (NVDA, VoiceOver, JAWS) leen el contenido del elemento. Con
   * `string` el comportamiento está garantizado. Con `ReactNode`
   * (`<strong>`, `<a>`, fragments) los SR pueden saltar nodos o leer
   * en orden inesperado dependiendo del rol semántico — el consumer
   * es responsable de que el contenido sea announce-friendly.
   *
   * Si necesitas formatting rich con interacción (links clickables,
   * botones), considera `Popover` (1.1.0+) en lugar de Tooltip.
   *
   * C-01 (gate review): pre-RC1 era `string` puro. Ampliado a
   * `string | ReactNode` para alinear con `Popover.content` y
   * `HoverCard.content` futuros (evitar dos APIs hermanas con tipos
   * incompatibles para conceptos similares).
   */
  text: string | ReactNode;
  /** Posición preferida relativa al child. Por defecto `"top"`. */
  placement?: TooltipPlacement | undefined;
  /** Color del tooltip. */
  variant?: TooltipVariant | undefined;
  /**
   * Elemento envuelto (típicamente un `<button>` o `<a>`). Debe ser
   * un único `ReactElement` HTML — no string, fragment, array ni
   * `ReactNode` arbitrario. El componente inyecta refs / handlers /
   * `aria-describedby` vía `cloneElement`, lo que requiere un nodo
   * elemento concreto.
   *
   * H-18 (gate review): el tipo previo `ReactNode` permitía
   * `<Tooltip text="x">texto</Tooltip>` o arrays/fragments en
   * tiempo de tipos, pero el control no quedaba asociado al SR.
   * `ReactElement<HTMLProps<HTMLElement>>` rechaza ese caso en
   * compile-time.
   *
   * D-01 / M-05 (gate review, RC1): el child se renderiza directo
   * (Slot pattern) — no envuelto en un `<span>`. Tooltip era pre-RC1
   * un wrapper `<span class="ig-tooltip-wrapper">` que rompía
   * block-level layouts y obligaba a CSS extra. La eliminación es
   * **breaking** (consumer con reglas dirigidas a `.ig-tooltip-wrapper`
   * pierden el target) y se refleja en CHANGELOG.
   */
  children: ReactElement<HTMLProps<HTMLElement>>;
  /** Delay en ms antes de mostrar al hover. Por defecto `0`. */
  openDelay?: number | undefined;
  /** Delay en ms antes de ocultar al desactivar. Por defecto `0`. */
  closeDelay?: number | undefined;
  /**
   * Contenedor donde se monta el portal del tooltip. Por defecto
   * `document.body`. También aplica para CSS containment / shadow roots.
   *
   * **Caso típico — Tooltip dentro de Dialog**: `<Dialog>` usa
   * `<dialog>.showModal()` que crea un top-layer del browser. Si el
   * portal del tooltip queda en `document.body`, aparece *detrás* del
   * backdrop del dialog (invisible al usuario). Pasar el ref del
   * dialog como container hace que el portal viva dentro del top-layer
   * y se renderice por encima del backdrop.
   *
   * Patrón canónico (decisión C-02 documentada en
   * `docs/decisions/C-02-modal-tooltip-portal.md`):
   *
   * ```tsx
   * function MiPantalla({ open, onOpenChange }: MiPantallaProps) {
   *   const dialogRef = useRef<HTMLDialogElement>(null);
   *   return (
   *     <Dialog open={open} onOpenChange={onOpenChange}>
   *       <DialogContent ref={dialogRef}>
   *         <DialogBody>
   *           <Tooltip text="Eliminar" container={dialogRef}>
   *             <Button>×</Button>
   *           </Tooltip>
   *         </DialogBody>
   *       </DialogContent>
   *     </Dialog>
   *   );
   * }
   * ```
   *
   * El `ref` va en `DialogContent`, que es el `<dialog>`. `Dialog` es solo el
   * provider: no crea DOM ni acepta `ref`.
   *
   * Acepta `HTMLElement` directo o un `RefObject` (Floating UI
   * resuelve ambos).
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
   *   <Tooltip text="Cancela y cierra">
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
 * - El child recibe `aria-describedby` apuntando al span sr-only que
 *   contiene el `text`. Los lectores de pantalla siempre tienen
 *   acceso al texto (incluso cuando el portal no está montado).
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
 * devuelve el child clonado + un sr-only span sibling + el portal.
 * Esto cierra:
 *   - **D-01 / M-05**: rompía block-level layouts del consumer porque
 *     todo se envolvía en `<span class="ig-tooltip-wrapper">`.
 *   - **H-01 / B-03**: cascade dismiss vía `<FloatingTreeRoot>` +
 *     `useFloatingNode()` + `<FloatingNode>`. Sin tree, sigue
 *     funcionando independiente.
 *
 * **Migración desde CSS-only (pre-1.0.0-rc.1)**: la API pública
 * (props text/placement/variant) NO cambia. Las clases
 * `ig-tooltip-place-*` y `ig-tooltip-*` ahora se aplican al
 * elemento del portal en lugar del wrapper. Si tenías reglas CSS
 * dirigidas al wrapper `.ig-tooltip-wrapper` o ref / className en el
 * `<Tooltip>`, ese wrapper ya no existe: aplica los estilos directo
 * al child o envuélvelo manualmente.
 *
 * **Caveat — Tooltip sobre `<button disabled>` en Firefox** (L-03
 * gate review): Firefox NO dispara `mouseenter` / `pointerenter` /
 * `focus` sobre `<button disabled>` (Chrome/Safari sí). El SR-only
 * span con `aria-describedby` sigue funcionando para lectores de
 * pantalla, pero el portal visual no aparece al hover. Workaround
 * canónico: envolver el botón en un `<span>` y aplicar
 * `pointer-events: none` al botón disabled (el span recibe los
 * eventos):
 *
 * ```tsx
 * <Tooltip text="Acción no disponible">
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
 * <Tooltip text="Eliminar" placement="top">
 *   <Button icon aria-label="Eliminar">×</Button>
 * </Tooltip>
 *
 * @example // overflow:hidden ya NO recorta el tooltip (portal-out)
 * <div style={{ overflow: "hidden", width: 100 }}>
 *   <Tooltip text="Texto largo que escapa">
 *     <Button>Hover</Button>
 *   </Tooltip>
 * </div>
 *
 * @example // cascade dismiss con FloatingTreeRoot
 * <FloatingTreeRoot>
 *   <Popover content={<Tooltip text="..."><Button>Y</Button></Tooltip>}>
 *     <Button>X</Button>
 *   </Popover>
 * </FloatingTreeRoot>
 */
export function Tooltip({
  text,
  placement = "top",
  variant,
  children,
  openDelay = 0,
  closeDelay = 0,
  container,
  ...outerSlotProps
}: TooltipProps) {
  const tooltipId = useId();
  const { nodeId } = useFloatingNode();

  // L-02 (gate review): dev warn cuando `text` es empty / solo
  // whitespace. Es prop requerida (TS no permite undefined) pero el
  // consumer puede pasar "" o " " accidentalmente — el SR no lee
  // nada y el portal visual queda vacío. El warn explícito ayuda a
  // detectarlo antes de QA.
  //
  // C-01: text amplió a `string | ReactNode`. El warn solo aplica al
  // caso string (ReactNode arbitrario puede ser un fragmento
  // condicional legítimamente vacío en algún branch — no warneamos
  // false positives para ese caso).
  const warnedTextRef = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (warnedTextRef.current) return;
    if (typeof text === "string" && text.trim() === "") {
      warnedTextRef.current = true;
      console.warn(
        `[reactigoded] <Tooltip text=${JSON.stringify(text)}> está vacío o es solo whitespace; el SR no anuncia nada y el tooltip visual queda vacío.`,
      );
    }
  }, [text]);

  const [isOpen, setIsOpen] = useState(false);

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
  // mantener un `<span role="tooltip">` SR-only PERMANENTE como el
  // referente estable de aria-describedby. El portal flotante es
  // decoración visual.
  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    dismiss,
  ]);

  // Preservar el `ref` del child (consumer puede tener uno para foco
  // programático, mediciones, analytics, etc.) mergeándolo con
  // `refs.setReference` de Floating UI vía `useMergeRefs`. Si el
  // child no tiene ref, el merge funciona igual (Floating UI tolera
  // null en el array).
  //
  // H-18 (gate review): `children` ahora es `ReactElement<HTMLProps<
  // HTMLElement>>` por contrato de tipos, así que el cast a-mano y el
  // guard runtime `isValidElement` desaparecen — TS los garantiza
  // en compile-time. Consumer JS sin TS verá un crash inmediato si
  // pasa string/array/fragment al cloneElement, lo cual es señal
  // clara mejor que el warn silencioso anterior.
  // Ref callbacks explícitos, no `refs.setX` suelto: FUI los TIPA como
  // métodos aunque los IMPLEMENTA como funciones estables sin `this`, así que
  // extraerlos deja un método sin receptor a ojos de TypeScript. Envolverlos
  // declara lo que son aquí —ref callbacks— y `refs` es estable, luego estos
  // también.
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

  const refSeenRef = useRef(false);
  const probeRef = useCallback((node: Element | null) => {
    if (node !== null) refSeenRef.current = true;
  }, []);

  const childRef = children.props.ref ?? null;
  const referenceRef = useMergeRefs([setReferenceRef, probeRef, childRef]);

  // Un componente propio que no pasa `ref` o `...rest` a su elemento deja el
  // tooltip sin abrirse, y no se nota hasta probarlo. El `aria-describedby`
  // que ponemos abajo viaja con los handlers: si no está en el DOM, ellos
  // tampoco. Dos segundos, porque el child puede tardar en pintar algo.
  const srOnlyRef = useRef<HTMLSpanElement>(null);
  const componentName =
    typeof children.type === "string" ? null : getChildTypeName(children.type);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (componentName === null) return;
    const timer = setTimeout(() => {
      const root = srOnlyRef.current?.getRootNode() as ParentNode | undefined;
      const described = root?.querySelector(
        `[aria-describedby~="${tooltipId}"]`,
      );
      const missing = [
        !refSeenRef.current && "`ref`",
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
  }, [componentName, tooltipId]);

  // Inyectar handlers/refs de Floating UI MERGEADOS con los del child:
  // - `getReferenceProps(children.props)` pasa los props existentes,
  //   así Floating UI fusiona `onMouseEnter`/`onFocus`/`onBlur`/etc.
  //   del consumer con sus propios listeners en lugar de pisarlos.
  // - `referenceRef` (mergeado arriba) preserva cualquier ref del
  //   consumer en lugar de sobreescribirlo.
  // - `aria-describedby` al final para que NO sea pisado (apunta al
  //   sr-only span persistente, no al portal).
  //
  // Codex P2 round 1 sobre #112 (D14 Bloque C): aria-describedby es una
  // ID-list ARIA (space-separated). Cuando un outer Slot wrapper
  // (`<Foo asChild>`) o el consumer pasa aria-describedby directo a
  // Tooltip via la nueva API forwardeada, hay que CONCATENAR — no
  // "child wins" como las default merge rules de Slot harían. Por eso
  // incluimos `outerSlotProps["aria-describedby"]` en el combined
  // ANTES de cloneElement. El Slot wrap posterior aplica child-wins
  // sobre el resultado: como el child ya contiene los IDs del outer
  // dentro de combined, no se pierde nada (idempotente).
  const outerDescribedBy =
    typeof outerSlotProps["aria-describedby"] === "string"
      ? outerSlotProps["aria-describedby"]
      : undefined;
  const childDescribedBy = children.props["aria-describedby"];
  const combined = [outerDescribedBy, childDescribedBy, tooltipId]
    .filter((s): s is string => typeof s === "string" && s.length > 0)
    .join(" ");
  const referenceProps = getReferenceProps(children.props);

  const child = cloneElement(children, {
    ...referenceProps,
    ref: referenceRef,
    "aria-describedby": combined,
  });

  // D-01 / M-05 (RC1): Slot pattern. Devolvemos un Fragment con:
  //   1. El child clonado (anchor del tooltip).
  //   2. SR-only span sibling con id estable y texto plano — referente
  //      permanente de aria-describedby. SSR-friendly (no portal).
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
  // H-04 (gate review): `container` permite anclar el portal a otro
  // contenedor que no sea `document.body`. Caso típico: Tooltip
  // dentro de un Dialog (<dialog>.showModal() crea top-layer); sin
  // root, el portal va a body y queda detrás del backdrop. Spread
  // condicional (NO `root={container ?? null}`): exactOptionalPropertyTypes
  // prohíbe `undefined` explícito y `root={null}` FUI lo trata como
  // "no montar el portal" (verificado: 15 tests rotos con esa firma).
  // Solo OMITIR la prop activa el default (body).
  //
  // C-01 extendido (codex P1 follow-up): `inert` neutraliza la interactividad
  // si `text` es ReactNode con `<button>`/`<a>`: el contenido nunca debe ser
  // tab target. Para contenido interactivo usar Popover. Va en un span propio
  // y no en la burbuja, que entonces no recibiría el puntero; por lo mismo se
  // quita el `tabIndex={-1}` que pone Floating UI: un clic la enfocaría.
  //
  // C-01: `data-tooltip-content` solo se setea cuando text es string
  // (serializable como atributo HTML). Para ReactNode el atributo
  // sería '[object Object]', inútil. Spread condicional respeta
  // exactOptionalPropertyTypes.
  const portal = isOpen && (
    <FloatingPortal {...(container ? { root: container } : {})}>
      <span
        ref={setFloatingRef}
        style={floatingStyles}
        className={cn(
          "ig-tooltip",
          `ig-tooltip-place-${placement}`,
          variant && `ig-tooltip-${variant}`,
        )}
        {...(typeof text === "string"
          ? { "data-tooltip-content": text }
          : {})}
        {...getFloatingProps({ tabIndex: undefined })}
      >
        <span inert style={DISPLAY_CONTENTS}>
          {text}
        </span>
      </span>
    </FloatingPortal>
  );

  // D14 Bloque C beta.27: forward outer Slot props al child final via
  // Slot primitive. Habilita el patrón nested asChild (edge case #6
  // de D14):
  //   <DialogClose asChild>
  //     <Tooltip text="...">
  //       <Button>X</Button>
  //     </Tooltip>
  //   </DialogClose>
  //
  // DialogClose's outer Slot clona Tooltip pasando close-onClick + ref.
  // Tooltip recibe esos props en `outerSlotProps` (...rest del
  // destructure) y los forwardea al child clonado via Slot interno.
  // Resultado: el click en Button cierra el dialog Y el Button es el
  // anchor del tooltip.
  //
  // Si `outerSlotProps` está vacío (uso normal de Tooltip sin outer
  // wrapper), evitamos el Slot wrapper para no añadir trabajo
  // redundante — el cloned `child` ya tiene todos los props mergeados
  // por la propia cloneElement de Tooltip.
  const hasOuterProps = Object.keys(outerSlotProps).length > 0;
  const slottedChild = hasOuterProps ? (
    <Slot {...outerSlotProps}>{child}</Slot>
  ) : (
    child
  );

  return (
    <>
      {slottedChild}
      {/* Codex P1 post-audit sobre PR #52: el sr-only contiene SOLO
          string plano extraído del ReactNode `text`. Esta solución
          resuelve simultáneamente:
            (a) el codex P1 original sobre #52 — ReactNode interactivo
                aquí atrapaba focus invisible al teclado, y
            (b) el codex P1 post-audit — `inert` en sr-only rompía
                aria-describedby al excluir del a11y tree.
          Net: sin focusables posibles → no se necesita `inert`. El
          aria-describedby resuelve a string puro (lo que el SR debe
          anunciar). El portal flotante sí renderiza el ReactNode
          completo y mantiene `inert` por separado (decoración visual). */}
      <span
        ref={srOnlyRef}
        id={tooltipId}
        role="tooltip"
        className="ig-sr-only"
      >
        {extractText(text)}
      </span>
      {nodeId === undefined ? (
        portal
      ) : (
        <FloatingNode id={nodeId}>{portal}</FloatingNode>
      )}
    </>
  );
}
