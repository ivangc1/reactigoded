// Lo que pinta el navegador en un trozo de página, para comparar dos en los tests `*.trusted.test.tsx`.

import type { HTMLAttributes, ReactElement } from "react";
import { render } from "@testing-library/react";

/**
 * Cada propiedad calculada de `raices`, de lo que llevan dentro y de sus pseudoelementos, una por línea. Sin las
 * variables, que no se ven.
 */
export const aspecto = (raices: Iterable<Element>, partes = ["::before", "::after"]): string[] =>
  [...raices]
    .flatMap((raiz) => [raiz, ...raiz.querySelectorAll("*")])
    .flatMap((el) =>
      [null, ...partes].flatMap((parte) => {
        const quien = `${[el.localName, ...el.classList].join(".")}${parte ?? ""}`;
        const estilo = getComputedStyle(el, parte);
        return [...estilo]
          .filter((propiedad) => !propiedad.startsWith("--"))
          .map((propiedad) => `${quien} ${propiedad}: ${estilo.getPropertyValue(propiedad)}`);
      }),
    );

/** El aspecto de `pieza`, sola en la página y dentro de un `<div>` con esas props. */
export const ver = (pieza: ReactElement, fuera: HTMLAttributes<HTMLDivElement> = {}, partes?: string[]): string[] => {
  const { container, unmount } = render(<div {...fuera}>{pieza}</div>);
  const visto = aspecto(container.querySelectorAll(":scope > div > *"), partes);
  unmount();
  return visto;
};

const valor = (linea = ": nada"): string => linea.slice(linea.indexOf(": ") + 2);

/** Lo que cambia de un aspecto a otro, elemento a elemento, aunque no tengan las mismas clases. */
export const diferencias = (uno: string[], otro: string[]): string[] =>
  Array.from({ length: Math.max(uno.length, otro.length) }, (_, i) => i)
    .filter((i) => valor(uno[i]) !== valor(otro[i]))
    .map((i) => `${uno[i] ?? "nada"} ≠ ${valor(otro[i])}`);
