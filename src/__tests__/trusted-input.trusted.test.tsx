/**
 * Canario del proyecto Vitest "trusted": la entrada que usan estos tests es de
 * CONFIANZA, y la de los `play()` de las stories no lo es.
 *
 * Escape sobre un `<dialog>` abierto con `showModal()` es una petición de
 * cierre que ejecuta el propio navegador, y solo para una tecla de verdad
 * (`isTrusted === true`). `userEvent` de `vitest/browser`, con el provider de
 * Playwright, pulsa la tecla por CDP: el diálogo se cierra. El `userEvent` de
 * `@testing-library/user-event` (el que reexporta `storybook/test` y usan los
 * `play()`) despacha un `KeyboardEvent` sintético: los listeners de JS lo ven,
 * pero el navegador no ejecuta su acción por defecto y el diálogo sigue
 * abierto. Por eso un `play()` no puede ver que un Escape sobre un Menu dentro
 * de un Dialog cierra también el Dialog.
 *
 * Si el primer test falla, el proyecto ha dejado de usar entrada de confianza
 * (p. ej. otro provider) y ningún test `*.trusted.test.tsx` prueba ya lo que
 * dice. Si falla el control, la entrada sintética ha empezado a disparar
 * comportamiento nativo y el canario ya no discrimina.
 */
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import userEventSintetico from "@testing-library/user-event";

/** `<dialog>` modal con un botón dentro (recibe el foco al abrir). */
function abrirDialogoModal(): { dialog: HTMLDialogElement; teclas: boolean[] } {
  const dialog = document.createElement("dialog");
  const boton = document.createElement("button");
  boton.textContent = "Dentro del diálogo";
  dialog.append(boton);
  document.body.append(dialog);
  dialog.showModal();
  const teclas: boolean[] = [];
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") teclas.push(e.isTrusted);
    },
    { once: true },
  );
  return { dialog, teclas };
}

afterEach(() => {
  for (const d of document.querySelectorAll("dialog")) {
    if (d.open) d.close();
    d.remove();
  }
});

describe("entrada de confianza (proyecto trusted)", () => {
  it("Escape de vitest/browser es de confianza y cierra un <dialog> modal", async () => {
    const { dialog, teclas } = abrirDialogoModal();
    expect(dialog.open).toBe(true);
    await userEvent.keyboard("{Escape}");
    expect(teclas).toEqual([true]);
    expect(dialog.open).toBe(false);
  });

  it("control: el Escape sintético de @testing-library/user-event NO lo cierra", async () => {
    const { dialog, teclas } = abrirDialogoModal();
    await userEventSintetico.keyboard("{Escape}");
    expect(teclas).toEqual([false]);
    expect(dialog.open).toBe(true);
  });
});
