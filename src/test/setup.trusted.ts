// Setup del proyecto Vitest "trusted" (tests `*.trusted.test.tsx` en Chromium
// real). Corre DESPUÉS de `./setup.ts` (jest-dom, cleanup, política de consola
// y reset de registries, compartidos con la suite unit).
import { beforeAll, beforeEach } from "vitest";
import { cdp } from "vitest/browser";

// El CSS del DS, como lo carga un consumer y como lo carga Storybook
// (`.storybook/preview.tsx`): sin él no hay layout real ni anillo de foco, y el
// hit-testing del puntero o el posicionamiento de los flotantes no significan
// nada.
import "../styles/igoded-design.css";
import "../styles/igoded-reset.css";

// `@testing-library/react` marca el entorno como «act» en su `beforeAll`: así
// React avisa de cualquier actualización fuera de `act()`. Aquí las
// actualizaciones las provoca el navegador (teclas y puntero de confianza,
// timers reales), fuera de cualquier `act()`, y el aviso sería ruido que la
// política de consola de `./setup.ts` convertiría en fallo. `render()` sigue
// envolviendo su montaje en `act()` y restaura este valor al salir.
beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
    false;
});

// Lo que simula un fichero y el sitio en el que deja el puntero siguen ahí en el siguiente, y lo que montara
// saldría con otro aspecto. Cada uno empieza como si fuera el primero.
const sacaElPuntero = () => cdp().send("Input.dispatchMouseEvent", { type: "mouseMoved", x: -1, y: -1 });

beforeAll(async () => {
  await cdp().send("Emulation.setEmulatedMedia", { media: "", features: [] });
  await sacaElPuntero();
});

beforeEach(async () => {
  if (document.documentElement.matches(":hover")) await sacaElPuntero();
});
