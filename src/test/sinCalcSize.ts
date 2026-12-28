// Las hojas como las entienden Firefox y Safari, que no tienen `calc-size()`, en los tests `*.trusted.test.tsx`.
import { expect, onTestFinished } from "vitest";
import base from "@/styles/igoded-base.css?raw";
import componentes from "@/styles/igoded-components.css?raw";

/** Un sitio donde pintar con ellas: `render(…, { container: sinCalcSize() })`. */
export function sinCalcSize(): HTMLElement {
  const anfitrion = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => {
    anfitrion.remove();
  });
  const hoja = (base + componentes)
    .replace(/^\s*[\w-]+: calc-size\(.*;$/gm, "")
    .replace(/(@supports \(width: )calc-size\(.*\)\)/g, "$1nada)");
  expect(hoja).not.toMatch(/: calc-size\(/);
  const [estilo, caja] = [document.createElement("style"), document.createElement("div")];
  estilo.textContent = hoja;
  anfitrion.attachShadow({ mode: "open" }).append(estilo, caja);
  return caja;
}
