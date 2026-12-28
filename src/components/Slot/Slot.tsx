import {
  Children,
  cloneElement,
  createElement,
  Fragment,
  isValidElement,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefCallback,
  type SyntheticEvent,
} from "react";
import { CAN_PASS_FUNCTIONS } from "@/utils/canPassFunctions";
import { cn } from "@/utils/cn";
import { composeRefs } from "./composeRefs";
import { composeEventHandlers, swallow } from "./composeEventHandlers";

type Fn = (...args: unknown[]) => unknown;

/**
 * Props de `<Slot>`: un solo elemento como hijo, y lo que haya que pasarle.
 *
 * @internal
 */
export interface SlotProps {
  children: ReactNode;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Lo que el componente pone dentro además del contenido (un icono, un
   * `<span>`). Recibe lo que el elemento llevaba dentro.
   */
  wrapChildren?: ((inner: ReactNode) => ReactNode) | undefined;
  /**
   * El elemento no se puede usar. Un enlace sale sin destino, que es como se escribe
   * en HTML uno deshabilitado: así no lo abre ni el botón central del ratón.
   */
  blocked?: boolean | undefined;
  [key: string]: unknown;
}

/**
 * Slot — el motor de `asChild`: en vez de pintar un elemento propio, pasa sus
 * props al único elemento que recibe.
 *
 * ```tsx
 * // Lo que escribe quien usa la librería:
 * <DialogClose asChild>
 *   <Button variant="brand">Aceptar</Button>
 * </DialogClose>
 *
 * // Lo que hace DialogClose:
 * return asChild ? <Slot {...props}>{children}</Slot> : <button {...props}>{children}</button>;
 * ```
 *
 * Cómo se juntan las props:
 *
 * - `className`: las dos. `style`: las dos, y gana la del elemento.
 * - `ref`: las dos reciben el nodo.
 * - Handlers (`onClick`…): primero el del elemento; si llama a
 *   `preventDefault()`, el del componente no corre. Si no se puede pulsar, del
 *   clic no se entera ninguno.
 * - `type`: solo a un `<button>`, que sin él lleva `"button"` y no envía el
 *   formulario, o a un componente, que ya sabrá qué pinta.
 * - `disabled`: en un enlace, que no lo tiene, es `aria-disabled`, sin destino
 *   ni clic.
 * - Lo demás: gana lo que el elemento traiga definido.
 *
 * Con `null` o `false` dentro (`{condición && <Button />}`) no pinta nada. Con
 * un Fragment, un texto o varios elementos tampoco, y lo dice por consola: no
 * hay forma de saber a cuál pasar las props.
 *
 * @internal
 * @server-safe
 */
export function Slot({
  children,
  wrapChildren,
  blocked = false,
  ...slotProps
}: SlotProps): ReactElement | null {
  // `toArray` abre también los nodos perezosos: es como llegan a veces los hijos
  // que un Server Component pasa a un componente de cliente.
  const items = Children.toArray(children);
  const child = items[0];
  if (child === undefined) return null;
  if (items.length > 1 || !isValidElement(child) || child.type === Fragment) {
    if (import.meta.env.DEV) {
      const received =
        items.length > 1
          ? `${String(items.length)} hijos`
          : isValidElement(child)
            ? "un Fragment"
            : "un texto";
      console.error(
        `[reactigoded] \`asChild\` necesita un solo elemento dentro y ha recibido ${received}: ` +
          "no se pinta nada. Envuélvelo todo en un elemento, por ejemplo <a> o <Button>.",
      );
    }
    return null;
  }
  const props = mergeProps(child, slotProps, wrapChildren);
  const isLink = child.type === "a" || props.href !== undefined || props.to !== undefined;
  // El `disabled` que traiga el propio elemento es cosa suya.
  const disabled = isLink && slotProps.disabled === true && props.disabled === true;
  if (disabled) {
    props["aria-disabled"] = true;
    // Sin destino, a un `<a>` ya no llega el foco.
    if (child.type !== "a") props.tabIndex = -1;
    if (CAN_PASS_FUNCTIONS) props.onClickCapture = props.onAuxClickCapture = swallow;
  }
  return blocked || disabled ? block(child, props, isLink) : cloneElement(child, props);
}

/** Lo que vale en cualquier etiqueta. Lo demás que recibe el `Link` de un router solo lo entiende él. */
const GLOBAL_ATTRIBUTE = /^(?:aria-.+|data-.+|children|className|dir|id|lang|ref|role|style|tabIndex|title)$/;

/**
 * Una ref que deja sin destino al `<a>` que pinta el `Link` de un router, y se lo devuelve al soltarlo. Se lo pone él, y
 * lo cambia cuando quiere: uno relativo depende de la página en la que estás.
 */
function withoutHref(): RefCallback<HTMLElement> {
  let release: (() => void) | undefined;
  // Se suelta con `null` y no con una limpieza: React Router no la llama.
  return (node) => {
    release?.();
    release = undefined;
    // Un componente de clase no da un elemento. Y en el servidor no hay refs.
    if (typeof MutationObserver === "undefined" || node?.nodeType !== 1) return;
    let href: string | null = null;
    const drop = () => {
      href = node.getAttribute("href") ?? href;
      node.removeAttribute("href");
    };
    drop();
    const observer = new MutationObserver(drop);
    observer.observe(node, { attributeFilter: ["href"] });
    release = () => {
      observer.disconnect();
      if (href !== null && !node.hasAttribute("href")) node.setAttribute("href", href);
    };
  };
}

/**
 * Un enlace sale sin destino. Al `Link` de un router se le quita en la página; en un Server Component, que no admite
 * funciones, sale en su lugar un `<a>`, y lo que no es un enlace, con `disabled`.
 */
function block(child: ReactElement, props: Record<string, unknown>, isLink: boolean): ReactElement {
  const isAnchor = child.type === "a";
  const role = props.role ?? "link";
  if (!isAnchor && CAN_PASS_FUNCTIONS) {
    const ref = composeRefs(props.ref as Ref<HTMLElement> | undefined, withoutHref());
    return cloneElement(child, isLink ? { ...props, role, ref } : props);
  }
  const blocked: Record<string, unknown> = isLink
    ? { ...props, href: undefined, disabled: undefined, role }
    : { ...props, disabled: true };
  if (isAnchor || !isLink) return cloneElement(child, blocked);
  return createElement("a", Object.fromEntries(Object.entries(blocked).filter(([name]) => GLOBAL_ATTRIBUTE.test(name))));
}

function mergeProps(
  child: ReactElement,
  slotProps: Record<string, unknown>,
  wrapChildren: SlotProps["wrapChildren"],
): Record<string, unknown> {
  const childProps = (child.props ?? {}) as Record<string, unknown>;
  const merged: Record<string, unknown> = { ...slotProps };
  // En un enlace no vale, y convertiría un campo de texto en un botón.
  if (child.type === "button") merged.type ??= "button";
  else if (typeof child.type === "string") delete merged.type;

  for (const key of Object.keys(childProps)) {
    const childValue = childProps[key];
    const slotValue = merged[key];
    if (slotValue === swallow) continue;

    if (key === "className") {
      merged[key] = orFunction(childValue, (value) =>
        cn(slotValue as string | undefined, value as string | undefined),
      );
    } else if (key === "style") {
      merged[key] = orFunction(childValue, (value) => ({
        ...(slotValue as CSSProperties | undefined),
        ...(value as CSSProperties | undefined),
      }));
    } else if (key === "ref") {
      merged[key] = composeRefs(
        slotValue as Ref<HTMLElement> | undefined,
        childValue as Ref<HTMLElement> | undefined,
      );
    } else if (
      typeof slotValue === "function" &&
      typeof childValue === "function" &&
      /^on[A-Z]/.test(key)
    ) {
      merged[key] = composeEventHandlers(
        childValue as (e: SyntheticEvent) => void,
        slotValue as (e: SyntheticEvent) => void,
      );
    } else if (childValue !== undefined) {
      // Un `onClick={quizá}` que vale `undefined` no borra lo que pone el
      // componente.
      merged[key] = childValue;
    }
  }

  if (wrapChildren !== undefined) {
    merged.children = orFunction(childProps.children, (inner) =>
      wrapChildren(inner as ReactNode),
    );
  }
  return merged;
}

/**
 * `NavLink` de React Router admite funciones en `className`, `style` y
 * `children`: se aplica el cambio a lo que devuelvan.
 */
function orFunction(value: unknown, change: (value: unknown) => unknown) {
  return typeof value === "function"
    ? (...args: unknown[]) => change((value as Fn)(...args))
    : change(value);
}
