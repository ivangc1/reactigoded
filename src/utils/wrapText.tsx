import { isValidElement, type ReactNode } from "react";
import { openFragments } from "./flattenChildren";

/**
 * El contenido de un componente que es un flex, con cada tramo de texto suelto en un `<span>`.
 * Al texto suelto no llega ningún estilo: lo de al lado lo estruja, o una palabra larga se sale.
 *
 * @server-safe
 */
export function wrapText(children: ReactNode): ReactNode {
  const content: ReactNode[] = [];
  let run: ReactNode[] = [];
  let runs = 0;
  const closeRun = () => {
    // El espacio entre dos elementos no se pinta, pero separa las palabras del nombre.
    if (run.every((node) => typeof node !== "object" && String(node).trim() === "")) {
      content.push(...run);
    } else {
      // La `key` cuenta solo los tramos: un icono que va y viene no cambia el texto por otro.
      content.push(<span key={`texto-${String(runs)}`}>{run}</span>);
      runs += 1;
    }
    run = [];
  };
  for (const node of openFragments(children)) {
    if (typeof node !== "object" || (isValidElement(node) && (node.type === "br" || node.type === "wbr"))) {
      run.push(node);
    } else {
      closeRun();
      content.push(node);
    }
  }
  closeRun();
  // Uno solo va sin lista: hay componentes que piden un único hijo, y un `<input>` no admite ni una vacía.
  return content.length > 1 ? content : content[0];
}
