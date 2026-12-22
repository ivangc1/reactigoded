/**
 * Pone o quita `igoded-reset.css`, que `setup.trusted.ts` carga siempre y para
 * quien usa el DS es opcional. Quien lo quita, lo repone en un `afterEach`.
 */
export function conReset(puesto: boolean): void {
  const hoja = document.querySelector<HTMLStyleElement>(
    'style[data-vite-dev-id$="igoded-reset.css"]',
  );
  if (!hoja) throw new Error("No se encuentra igoded-reset.css.");
  hoja.disabled = !puesto;
}
