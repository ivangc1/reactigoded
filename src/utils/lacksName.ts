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
  const root = el.getRootNode() as Document | ShadowRoot;
  const labels = (el.getAttribute("aria-labelledby") ?? "")
    .split(/\s+/)
    .map((id) => root.getElementById(id));
  return !(
    el.getAttribute("aria-label")?.trim() ||
    el.getAttribute("title")?.trim() ||
    [...labels, ...from].some(
      (node) =>
        node?.textContent.trim() ||
        node?.querySelector("[aria-label], [alt]:not([alt=''])"),
    )
  );
}
