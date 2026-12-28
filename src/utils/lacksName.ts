/**
 * Los elementos a los que apunta su `aria-labelledby`; `null` por cada id que no está. Si
 * él mismo no está en la página, no hay dónde buscarlos.
 *
 * @server-safe
 * @internal
 */
export function labelsOf(el: Element): (Element | null)[] {
  if (!el.isConnected) return [];
  const root = el.getRootNode() as Document | ShadowRoot;
  return (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => root.getElementById(id));
}

/**
 * ¿Un lector de pantalla no tendría con qué nombrar este elemento? Aproximado: es para
 * avisar en desarrollo. De uno que aún no está en la página no se sabe, y dice que no.
 *
 * @param from - Lo que le da nombre además de sus atributos: a un botón, él mismo, por lo
 * que lleva dentro; a un campo, sus etiquetas. A un diálogo, nada.
 *
 * @server-safe
 * @internal
 */
export function lacksName(el: Element, from: Iterable<Element> = []): boolean {
  return (
    el.isConnected &&
    !(
      el.getAttribute("aria-label")?.trim() ||
      el.getAttribute("title")?.trim() ||
      [...labelsOf(el), ...from].some(
        (node) =>
          node?.textContent.trim() ||
          node?.querySelector("[aria-label], [alt]:not([alt=''])"),
      )
    )
  );
}
