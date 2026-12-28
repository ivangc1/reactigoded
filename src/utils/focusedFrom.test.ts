/** Dentro de un shadow root y de un `<iframe>` se prueba en Chromium: `other-roots.trusted.test.tsx`. */
import { expect, it, onTestFinished } from "vitest";
import { focusedFrom } from "./focusedFrom";

function enLaPagina(html: string): HTMLElement {
  const caja = document.createElement("div");
  caja.innerHTML = html;
  document.body.append(caja);
  onTestFinished(() => {
    caja.remove();
  });
  return caja;
}

it("dice quién tiene el foco, y `null` si no lo tiene nadie", () => {
  const caja = enLaPagina("<button>Guardar</button>");
  const boton = caja.querySelector("button")!;
  expect(focusedFrom(caja)).toBeNull();
  boton.focus();
  expect(focusedFrom(caja)).toBe(boton);
  expect(focusedFrom(null)).toBe(boton);
});

it("desde algo que ya no está en la página, el de la página", () => {
  const boton = enLaPagina("<button>Guardar</button>").querySelector("button")!;
  boton.focus();
  // Un enlace tiene `host`, como un shadow root, pero es el servidor al que va.
  for (const suelto of ["a", "span"]) {
    expect(focusedFrom(document.createElement(suelto)), suelto).toBe(boton);
  }
});
