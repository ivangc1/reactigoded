/** En cuántos trozos queda cada palabra de un texto, y en cuántas líneas, el texto entero. */
export function trozos(texto: Text) {
  const mide = (desde: number, hasta: number) => {
    const trozo = document.createRange();
    trozo.setStart(texto, desde);
    trozo.setEnd(texto, hasta);
    return trozo.getClientRects().length;
  };
  return {
    lineas: mide(0, texto.length),
    palabras: [...texto.data.matchAll(/\S+/g)].map(({ 0: palabra, index }) => mide(index, index + palabra.length)),
  };
}
