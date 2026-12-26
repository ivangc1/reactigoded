/**
 * Espera a que acabe lo que se esté animando y a que el navegador lo avise, en los tests
 * `*.trusted.test.tsx`.
 */
export async function quieto(): Promise<void> {
  await Promise.all(document.getAnimations().map(({ finished }) => finished));
  await new Promise(requestAnimationFrame);
}
