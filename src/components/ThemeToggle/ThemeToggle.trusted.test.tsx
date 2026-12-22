/**
 * `ThemeToggle` y `useTheme` a la vez, en Chromium: el `MutationObserver` y el
 * evento `storage` son los del navegador. La otra pestaña es un documento del
 * mismo origen (un iframe): el navegador avisa aquí de lo que guarda él.
 */
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { useTheme } from "@/hooks/useTheme";
import { ThemeToggle } from "./index";

function limpiarTema(): void {
  window.localStorage.removeItem("theme");
  document.documentElement.removeAttribute("data-theme");
}

let otraPestana: HTMLIFrameElement;

beforeEach(() => {
  limpiarTema();
  otraPestana = document.createElement("iframe");
  document.body.append(otraPestana);
});

afterEach(() => {
  otraPestana.remove();
  limpiarTema();
});

const interruptor = () => screen.getByRole("switch");
/** El `<input>` está oculto a la vista: el clic va en su etiqueta. */
const pulsarInterruptor = () =>
  userEvent.click(screen.getByText(/^(Dark|Light)$/));

/** El interruptor, la página y lo guardado dicen `tema`. */
const esperarTema = (tema: "light" | "dark") =>
  expect
    .poll(() => [
      interruptor().getAttribute("aria-checked"),
      document.documentElement.getAttribute("data-theme"),
      window.localStorage.getItem("theme"),
    ])
    .toEqual([String(tema === "dark"), tema, tema]);

/** Un botón que cambia el tema con `useTheme` y unos ajustes que se abren. */
function App({ abiertos = true }: { abiertos?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const [ajustes, setAjustes] = useState(abiertos);
  return (
    <>
      <button type="button" onClick={toggleTheme}>
        Cambiar tema ({theme})
      </button>
      <button
        type="button"
        onClick={() => {
          setAjustes((a) => !a);
        }}
      >
        Ajustes
      </button>
      {ajustes && <ThemeToggle />}
    </>
  );
}

const pulsar = (name: RegExp) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("ThemeToggle con useTheme y otra pestaña", () => {
  it.each([
    ["", undefined],
    [" (StrictMode)", StrictMode],
  ])("manda el último cambio, lo haga quien lo haga%s", async (_, wrapper) => {
    render(<App />, wrapper ? { wrapper } : {});
    await esperarTema("dark");

    await pulsarInterruptor();
    await esperarTema("light");
    await pulsar(/Cambiar tema/);
    await esperarTema("dark");

    interruptor().focus();
    await userEvent.keyboard(" ");
    await esperarTema("light");
    otraPestana.contentWindow?.localStorage.setItem("theme", "dark");
    await esperarTema("dark");

    await pulsar(/Cambiar tema \(dark\)/);
    await esperarTema("light");
  });

  it("abrir los ajustes no voltea la página: gana el último cambio, de useTheme o de otra pestaña", async () => {
    window.localStorage.setItem("theme", "dark");
    document.documentElement.setAttribute("data-theme", "dark");
    render(<App abiertos={false} />);

    await pulsar(/Cambiar tema/);
    const temas: (string | null)[] = [];
    const observer = new MutationObserver(() => {
      temas.push(document.documentElement.getAttribute("data-theme"));
    });
    observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    await pulsar(/Ajustes/);
    await esperarTema("light");
    expect(temas).toEqual([]);
    observer.disconnect();

    // Cerrados los ajustes, el último cambio es de la otra pestaña.
    await pulsar(/Ajustes/);
    otraPestana.contentWindow?.localStorage.setItem("theme", "dark");
    await pulsar(/Ajustes/);
    await esperarTema("dark");
  });
});
