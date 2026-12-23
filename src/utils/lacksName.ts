/**
 * ¿Un lector de pantalla no tendría con qué nombrar este elemento? Aproximado: es para
 * avisar en desarrollo.
 *
 * @param fromContent - Si lo que lleva dentro también le da nombre, como a un botón. A
 * un diálogo, no.
 *
 * @server-safe
 * @internal
 */
export function lacksName(el: Element, fromContent = false): boolean {
  const root = el.getRootNode() as Document | ShadowRoot;
  const labels = (el.getAttribute("aria-labelledby") ?? "")
    .split(/\s+/)
    .map((id) => root.getElementById(id));
  return !(
    el.getAttribute("aria-label")?.trim() ||
    el.getAttribute("title")?.trim() ||
    [...labels, fromContent ? el : null].some(
      (node) =>
        node?.textContent.trim() ||
        node?.querySelector("[aria-label], [alt]:not([alt=''])"),
    )
  );
}
