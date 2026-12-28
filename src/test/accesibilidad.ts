// El árbol de accesibilidad de Chromium, para los tests `*.trusted.test.tsx`: lo
// que recibe un lector de pantalla, no lo que se deduce de los atributos.
import { cdp } from "vitest/browser";

/**
 * Los nodos de `el` y su contenido, uno por línea: rol, nombre y propiedades
 * (`button "Datos" focusable expanded`). Sin los nodos de texto, y de las
 * relaciones (`controls`) solo el nombre: salen si el otro elemento existe.
 */
export async function arbolDe(el: Element): Promise<string[]> {
  // `cdp()` habla con la página que lleva el iframe de los tests. El elemento se le da en una
  // variable: marcarlo con un atributo despertaría a quien vigile los suyos.
  const ventana: { ax?: Element } = window as object;
  ventana.ax = el;
  const { result } = await cdp().send("Runtime.evaluate", {
    expression: '[...document.querySelectorAll("iframe")].map((f) => f.contentWindow.ax).find(Boolean)',
  });
  delete ventana.ax;
  if (result.objectId === undefined) throw new Error("No se encuentra el elemento.");
  const { nodes } = await cdp().send("Accessibility.queryAXTree", { objectId: result.objectId });
  return nodes
    .filter((nodo) => !nodo.ignored && nodo.role?.type === "role")
    .map((nodo) =>
      [
        String(nodo.role?.value),
        JSON.stringify(nodo.name?.value),
        ...(nodo.properties ?? [])
          .filter(({ value }) => value.value !== false && value.value !== "false")
          .map(({ name, value }) =>
            value.value === true || value.relatedNodes ? name : `${name}=${String(value.value)}`,
          ),
      ].join(" "),
    );
}
