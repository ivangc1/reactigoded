// Lo que pinta el navegador, punto a punto: para las partes de un control que
// `getComputedStyle` no enseña, en los tests `*.trusted.test.tsx`.
import { page } from "vitest/browser";

/** Una foto de `el`. Devuelve el color de un punto, contando desde su esquina. */
export const fotografiar = async (el: Element) => {
  const datos = await page.screenshot({ element: el, save: false });
  const foto = await createImageBitmap(await (await fetch(`data:image/png;base64,${datos}`)).blob());
  const lienzo = new OffscreenCanvas(foto.width, foto.height).getContext("2d");
  if (!lienzo) throw new Error("Este navegador no da un contexto 2d.");
  lienzo.drawImage(foto, 0, 0);
  return (x: number, y: number) => [...lienzo.getImageData(x, y, 1, 1).data.subarray(0, 3)];
};
