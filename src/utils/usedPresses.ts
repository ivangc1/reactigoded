/**
 * Las pulsaciones que ya han cerrado algo que estaba encima (`useLayerDismiss`). El
 * `Dialog` de debajo no las toma por un clic en su fondo: cada clic cierra una cosa.
 *
 * @server-safe
 * @internal
 */
export const usedPresses = new WeakSet<Event>();
