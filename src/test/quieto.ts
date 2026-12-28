/**
 * Espera a que acabe lo que se esté animando y a que el navegador lo avise, en los tests
 * `*.trusted.test.tsx`.
 */
export async function quieto(): Promise<void> {
  const enMarcha = () => document.getAnimations().filter(({ playState }) => playState === "running");
  // Si algo cambia a media transición, esa se cancela y empieza otra en su lugar.
  for (let otras = enMarcha(); otras.length > 0; otras = enMarcha()) {
    await Promise.allSettled(otras.map(({ finished }) => finished));
  }
  await new Promise(requestAnimationFrame);
}
