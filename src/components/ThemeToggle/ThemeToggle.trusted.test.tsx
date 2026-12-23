/**
 * `ThemeToggle` y `useTheme` a la vez, en Chromium: el `MutationObserver`, el
 * evento `storage` y el tema del sistema son los del navegador. La otra pestaña es
 * un documento del mismo origen (un iframe): el navegador avisa aquí de lo que
 * guarda él.
 */
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { useTheme, type Theme } from "@/hooks/useTheme";
import { fondo } from "@/test/colores";
import { ThemeToggle } from "./index";
import readme from "../../../README.md?raw";

const html = document.documentElement;

/** Emula el tema del sistema; con `""` vuelve a ser el de verdad. */
const sistema = (tema: Theme | "") =>
  cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: tema }],
  });

function limpiarTema(): void {
  window.localStorage.clear();
  html.removeAttribute("data-theme");
}

let otraPestana: HTMLIFrameElement;

beforeEach(async () => {
  limpiarTema();
  await sistema("dark");
  otraPestana = document.createElement("iframe");
  document.body.append(otraPestana);
});

afterEach(async () => {
  otraPestana.remove();
  limpiarTema();
  await sistema("");
});

/** El `<input>` está oculto a la vista: el clic va en su etiqueta. */
const pulsarInterruptor = () => userEvent.click(screen.getAllByText("Tema oscuro")[0]!);

/** Los interruptores, `useTheme`, lo que pinta el CSS y lo guardado. */
const esperarTema = (tema: Theme, guardado: Theme | null = tema) =>
  expect
    .poll(() => [
      ...screen.getAllByRole<HTMLInputElement>("switch").map((sw) => (sw.checked ? "dark" : "light")),
      /\((.+)\)/.exec(screen.getByRole("button", { name: /Cambiar/ }).textContent)?.[1],
      fondo(document.body)[0]! > 128 ? "light" : "dark",
      window.localStorage.getItem("theme"),
    ])
    .toEqual([...screen.getAllByRole("switch").map(() => tema), tema, tema, guardado]);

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
      {ajustes && <ThemeToggle />}
    </>
  );
}

const pulsar = (name: RegExp) =>
  userEvent.click(screen.getByRole("button", { name }));

describe.each([
  ["", undefined],
  [" (StrictMode)", StrictMode],
])("ThemeToggle con useTheme%s", (_, wrapper) => {
  const pintar = () => render(<App />, wrapper ? { wrapper } : {});

  it("sigue al sistema, sin guardar nada, hasta que alguien elige; y vuelve al quitar lo elegido", async () => {
    await sistema("light");
    pintar();
    await esperarTema("light", null);
    await sistema("dark");
    await esperarTema("dark", null);
    expect(html).not.toHaveAttribute("data-theme");

    await pulsarInterruptor();
    await esperarTema("light");
    await sistema("light");
    await sistema("dark");
    await esperarTema("light");

    // La receta del README.
    window.localStorage.removeItem("theme");
    html.removeAttribute("data-theme");
    await esperarTema("dark", null);
    await sistema("light");
    await esperarTema("light", null);
  });

  it("manda el último cambio, lo haga quien lo haga", async () => {
    pintar();
    await pulsarInterruptor();
    await esperarTema("light");
    await pulsar(/Cambiar tema/);
    await esperarTema("dark");

    screen.getAllByRole("switch")[1]!.focus();
    await userEvent.keyboard(" ");
    await esperarTema("light");
    otraPestana.contentWindow?.localStorage.setItem("theme", "dark");
    await esperarTema("dark");

    await pulsar(/Cambiar tema \(dark\)/);
    await esperarTema("light");
  });
});

it("abrir los ajustes no voltea la página: gana el último cambio, de useTheme o de otra pestaña", async () => {
  window.localStorage.setItem("theme", "dark");
  html.setAttribute("data-theme", "dark");
  render(<App abiertos={false} />);

  await pulsar(/Cambiar tema/);
  const temas: (string | null)[] = [];
  const observer = new MutationObserver(() => {
    temas.push(html.getAttribute("data-theme"));
  });
  observer.observe(html, { attributeFilter: ["data-theme"] });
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

it("no es un campo del formulario que lo rodee: vaciarlo no lo mueve", async () => {
  render(
    <form>
      <ThemeToggle />
      <button type="reset">Vaciar</button>
    </form>,
  );
  await pulsarInterruptor();
  await pulsar(/Vaciar/);
  const interruptor = screen.getByRole<HTMLInputElement>("switch");
  expect(interruptor.form).toBeNull();
  expect(interruptor).not.toBeChecked();
  expect(html).toHaveAttribute("data-theme", "light");
});

it("el script del README pone el tema guardado, y nada si no hay ninguno", () => {
  const [, script = ""] = /<script>([^<]+)<\/script>/.exec(readme) ?? [];
  const conGuardado = (tema: string | null) => {
    limpiarTema();
    if (tema) window.localStorage.setItem("theme", tema);
    const el = document.createElement("script");
    el.textContent = script;
    document.head.append(el);
    el.remove();
    return html.getAttribute("data-theme");
  };
  expect(script).toContain("localStorage");
  expect(["light", "dark", "system", null].map(conGuardado)).toEqual(["light", "dark", null, null]);
});
