/** Lo que dice docs/Contrast.mdx, medido en el navegador. */
import { afterEach, expect, it } from "vitest";
import { apilar, contraste, delSistema } from "@/test/colores";
import doc from "../../docs/Contrast.mdx?raw";

const color = (nombre: string) => apilar([delSistema(nombre)]);
const pares = [...doc.matchAll(/\{ fg: "([^"]+)", bg: "([^"]+)", ratio: ([\d.]+) \}/g)].map(
  ([, fg = "", bg = "", ratio]) => [`var(${fg})`, `var(${bg})`, Number(ratio)] as const,
);

const pon = (tema: string) => {
  document.documentElement.dataset["theme"] = tema;
};
/** El contraste en el tema en que menos tiene, sin redondear hacia arriba. */
const elMenor = (fg: string, bg: string) => {
  const medidos = ["light", "dark"].map((tema) => {
    pon(tema);
    return contraste(color(fg), color(bg));
  });
  return Math.floor(Math.min(...medidos) * 10) / 10;
};

afterEach(() => {
  delete document.documentElement.dataset["theme"];
  document.querySelector("style[data-receta]")?.remove();
});

it("cada par de texto y fondo tiene el contraste escrito", () => {
  expect(pares.length).toBeGreaterThan(8);
  expect(pares.map(([fg, bg]) => [fg, bg, elMenor(fg, bg)])).toEqual(pares);
});

it("el texto normal, el secundario y los seis colores se leen sobre los cinco fondos", () => {
  const textos = ["text-body", "text-muted", "brand", "secondary", "success", "warning", "danger", "info"];
  const fondos = ["base", "surface", "sunken", "elevated", "muted"];
  const medidas = textos.flatMap((t) => fondos.map((f) => [t, f, elMenor(`var(--ig-${t})`, `var(--ig-bg-${f})`)] as const));
  expect(medidas.filter(([, , medida]) => medida < 4.5)).toEqual([]);
});

it("entre los dos tonos del foco hay 9:1 o más", () => {
  expect(elMenor("var(--ig-secondary)", "var(--ig-bg-base)")).toBeGreaterThanOrEqual(9);
});

it("la receta para cambiar un color vale en los dos temas", () => {
  const [, receta = "", claro = "", oscuro = ""] = /```css\n([^`]*light-dark\((#\w+), (#\w+)\)[^`]*)```/.exec(doc) ?? [];
  const hoja = document.head.appendChild(document.createElement("style"));
  hoja.dataset["receta"] = "";
  hoja.textContent = receta;
  const visto = ["light", "dark"].map((tema) => {
    pon(tema);
    return color("var(--ig-text-muted)");
  });
  expect(visto).toEqual([color(claro), color(oscuro)]);
});
