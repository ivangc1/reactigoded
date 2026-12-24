// Contraste de lo que pinta el navegador, para los tests `*.trusted.test.tsx`.
// Dibuja los colores calculados en un lienzo de un píxel: así resuelve también
// `oklch()`, `color-mix()` y las transparencias.

type Rgb = readonly number[];

const lienzo = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
if (!lienzo) throw new Error("Este navegador no da un contexto 2d.");

/** El color que resulta de pintar unos encima de otros. */
export const apilar = (colores: string[]): Rgb => {
  for (const color of ["white", ...colores]) {
    lienzo.fillStyle = color;
    lienzo.fillRect(0, 0, 1, 1);
  }
  return [...lienzo.getImageData(0, 0, 1, 1).data.subarray(0, 3)];
};

const ancestros = (el: Element | null): Element[] => (el ? [...ancestros(el.parentElement), el] : []);

/**
 * Lo que se ve en `el` al pintar encima `colores`. La opacidad de un elemento
 * atenúa su grupo entero: el fondo, el texto y lo que lleva dentro.
 */
export const pintado = (el: Element, colores: string[] = []): Rgb => {
  const pinta = ([actual, ...dentro]: Element[], detras: Rgb): Rgb => {
    const base = `rgb(${detras.join(" ")})`;
    if (!actual) return apilar([base, ...colores]);
    const { backgroundColor, opacity } = getComputedStyle(actual);
    const grupo = pinta(dentro, apilar([base, backgroundColor]));
    return detras.map((v, i) => v + ((grupo[i] ?? v) - v) * Number(opacity));
  };
  return pinta(ancestros(el), [255, 255, 255]);
};

const luminancia = (color: Rgb): number => {
  const [r = 0, g = 0, b = 0] = color.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contraste WCAG entre dos colores. */
export const contraste = (a: Rgb, b: Rgb): number => {
  const [claro = 0, oscuro = 0] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
};

/** Lo que se ve detrás del contenido de `el`. */
export const fondo = (el: Element): Rgb => pintado(el);

/** Contraste de un color pintado dentro de `el` con lo que tiene detrás. */
export const contrasteDentro = (el: Element, color: string): number =>
  contraste(pintado(el, [color]), fondo(el));

/** El valor de un color del sistema (`Canvas`, `Highlight`…). */
export const delSistema = (nombre: string): string => {
  const sonda = document.body.appendChild(document.createElement("i"));
  sonda.style.color = nombre;
  const { color } = getComputedStyle(sonda);
  sonda.remove();
  return color;
};

/**
 * Contraste del texto de `el`, atenuado por su opacidad, con lo que tiene
 * detrás. Con colores forzados eso es una placa del color del fondo que pinta el
 * navegador, salvo con `forced-color-adjust: none`.
 */
export const contrasteDelTexto = (el: Element): number => {
  const estilo = getComputedStyle(el);
  const conPlaca =
    matchMedia("(forced-colors: active)").matches &&
    estilo.getPropertyValue("forced-color-adjust") !== "none";
  if (!conPlaca) return contrasteDentro(el, estilo.color);
  const placa = delSistema("Canvas");
  const color = `color-mix(in srgb, ${estilo.color} calc(${estilo.opacity} * 100%), transparent)`;
  return contraste(apilar([placa, color]), apilar([placa]));
};
