"use client";

const HIDDEN = '[aria-hidden="true"], [hidden], [inert]';

/**
 * Si se esconde él, con todo lo que lleva dentro. De lo que tiene alrededor no dice nada, y por
 * eso no usa `checkVisibility()`: puede ir dentro de algo que aún no se ve, como un diálogo
 * cerrado.
 *
 * @internal
 */
export function hidesSubtree(el: Element): boolean {
  if (el.matches(HIDDEN)) return true;
  const { display, contentVisibility } = getComputedStyle(el);
  return display === "none" || contentVisibility === "hidden";
}

/**
 * Si no se ve por su `visibility`. Lo de dentro sí puede verse, con `visibility: visible`. Se
 * hereda: si es la de `root`, quien se esconde es algo de más afuera, y no cuenta.
 *
 * @internal
 */
export function isInvisible(el: Element, root: Element): boolean {
  const { visibility } = getComputedStyle(el);
  return visibility !== "visible" && visibility !== getComputedStyle(root).visibility;
}

/**
 * Si no se ve nada de él, ni de lo que lleva dentro, por algo que hay de aquí a `root`, sin
 * contar `root`.
 *
 * @internal
 */
export function isHidden(el: Element, root: Element): boolean {
  for (let up: Element | null = el; up && up !== root; up = up.parentElement) {
    if (hidesSubtree(up)) return true;
  }
  return (
    isInvisible(el, root) &&
    [...el.querySelectorAll("*")].every((one) => isInvisible(one, root) || isHidden(one, root))
  );
}

interface WatchOptions {
  /** Lo de dentro que puede dejar su sitio a otro igual de grande. */
  inside?: Iterable<Element> | undefined;
  /**
   * Además, cuatro veces por segundo: si tu CSS cambia `visibility` con un `:has()`, no avisa nada
   * de lo demás. Solo para lo que tiene que estar siempre al día, como un nombre.
   */
  often?: boolean | undefined;
  /** Solo importa si se ve él: no avisa cada vez que cambia algo de dentro. */
  itself?: boolean | undefined;
}

/**
 * Llama a `onChange` cuando en `el` puede verse otra cosa sin que React lo haya pintado: cambian la
 * ventana, lo que lleva dentro, o el tamaño o un atributo de lo que lo envuelve, o acaba una
 * transición. Y al pulsar Tab, que es cuando le importa a unas pestañas. Devuelve cómo dejar de mirar.
 *
 * @internal
 */
export function watchShown(
  el: Element,
  onChange: () => void,
  { inside = [], often = false, itself = false }: WatchOptions = {},
): () => void {
  const changes = new MutationObserver(onChange);
  const all = !itself;
  changes.observe(el, { attributes: true, characterData: all, childList: all, subtree: all });
  // Cualquiera puede ser un contenedor de `@container`. En jsdom no hay `ResizeObserver`.
  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(onChange);
  for (const one of [el, ...inside]) sizes?.observe(one);
  for (let up = el.parentElement; up; up = up.parentElement) {
    changes.observe(up, { attributes: true });
    sizes?.observe(up);
  }
  const listening = new AbortController();
  const { signal } = listening;
  // La suya: un `<iframe>` cambia de tamaño sin que lo haga la página.
  const view = el.ownerDocument.defaultView ?? window;
  view.addEventListener("resize", onChange, { signal });
  view.addEventListener("keydown", (e) => { if (e.key === "Tab") onChange(); }, { signal, capture: true });
  // `visibility: hidden` no llega hasta que acaba la transición.
  const root = el.getRootNode();
  root.addEventListener("transitionend", onChange, { signal });
  root.addEventListener("animationend", onChange, { signal });
  // En jsdom, donde nada mide nada, no: con el reloj de mentira de un test, no se acabaría nunca.
  const hasLayout = view.document.documentElement.clientWidth > 0;
  const timer = often && hasLayout ? view.setInterval(onChange, 250) : undefined;
  return () => {
    changes.disconnect();
    sizes?.disconnect();
    listening.abort();
    view.clearInterval(timer);
  };
}
