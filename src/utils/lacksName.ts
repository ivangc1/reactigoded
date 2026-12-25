/**
 * Los elementos a los que apunta su `aria-labelledby`; `null` por cada id que no está.
 *
 * @server-safe
 * @internal
 */
export function labelsOf(el: Element): (Element | null)[] {
  const root = el.getRootNode() as Document | ShadowRoot;
  return (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => root.getElementById(id));
}

/**
 * ¿Un lector de pantalla no tendría con qué nombrar este elemento? Aproximado: es para
 * avisar en desarrollo.
 *
 * @param from - Lo que le da nombre además de sus atributos: a un botón, él mismo, por lo
 * que lleva dentro; a un campo, sus etiquetas. A un diálogo, nada.
 *
 * @server-safe
 * @internal
 */
export function lacksName(el: Element, from: Iterable<Element> = []): boolean {
  return !(
    el.getAttribute("aria-label")?.trim() ||
    el.getAttribute("title")?.trim() ||
    [...labelsOf(el), ...from].some(
      (node) =>
        node?.textContent.trim() ||
        node?.querySelector("[aria-label], [alt]:not([alt=''])"),
    )
  );
}
