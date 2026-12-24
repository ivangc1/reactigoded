/**
 * Al imprimir, `design.css` no cambia la página, y los componentes salen con el tema
 * claro, también si la página está en oscuro. Recorre las stories de todos: uno nuevo
 * entra solo.
 */
import type { ComponentType } from "react";
import { afterEach, expect, it } from "vitest";
import { composeStories } from "@storybook/react-vite";
import { render, screen } from "@testing-library/react";
import { cdp } from "vitest/browser";
import { apilar, contraste } from "@/test/colores";
import { conReset } from "@/test/reset";

/** Sin `ThemeToggle`, que enseña qué tema está puesto. */
const stories = Object.values(
  import.meta.glob<Parameters<typeof composeStories>[0]>(
    ["../components/**/*.stories.tsx", "!../components/ThemeToggle/**"],
    { eager: true },
  ),
).flatMap((modulo) => Object.values<ComponentType>(composeStories(modulo)));

const sinAnimaciones = <style>{"* { animation: none !important; transition: none !important }"}</style>;

const PARTES = [undefined, "::before", "::after"];

/** Con `""` vuelve a ser la pantalla. */
const emular = (media: "print" | "") => cdp().send("Emulation.setEmulatedMedia", { media });

afterEach(async () => {
  delete document.documentElement.dataset["theme"];
  conReset(true);
  await emular("");
});

it("la página se queda como está", async () => {
  conReset(false);
  document.documentElement.dataset["theme"] = "light";
  render(
    <main style={{ color: "rgb(200 0 0)", background: "yellow" }}>
      <nav>Índice</nav>
      <h2>Título</h2>
      <p style={{ textShadow: "0 0 2px red" }}>
        <a href="https://ejemplo.test/uno">Enlace</a>
      </p>
      <table>
        <tbody>
          <tr>
            <td>Celda</td>
          </tr>
        </tbody>
      </table>
    </main>,
  );
  const aspecto = () =>
    [document.body, ...document.body.querySelectorAll("main, main *")].flatMap((el) =>
      PARTES.map((parte) => {
        const estilo = getComputedStyle(el, parte);
        return Object.fromEntries([...estilo].map((propiedad) => [propiedad, estilo.getPropertyValue(propiedad)]));
      }),
    );
  const enPantalla = aspecto();
  await emular("print");
  expect(aspecto()).toEqual(enPantalla);
});

it("en una página oscura, los componentes salen con los colores del tema claro", async () => {
  const colores = (tema: string) =>
    stories.map((Story) => {
      document.documentElement.dataset["theme"] = tema;
      const { baseElement, unmount } = render(<>{sinAnimaciones}<Story /></>);
      const vistos = [...baseElement.querySelectorAll("[class*='ig-']")].flatMap((el) =>
        PARTES.map((parte) => {
          const { color, backgroundColor, backgroundImage, borderColor, boxShadow, colorScheme } = getComputedStyle(el, parte);
          return [el.classList.value, color, backgroundColor, backgroundImage, borderColor, boxShadow, colorScheme].join(" | ");
        }),
      );
      unmount();
      return vistos;
    });
  await emular("print");
  const claro = colores("light");
  expect(claro.flat().length).toBeGreaterThan(5000);
  expect(colores("dark")).toEqual(claro);
});

it("lo que no se vería sin su fondo sale con él, aunque el navegador no los imprima", async () => {
  await emular("print");
  const papel = apilar([]);
  const transparente = (color: string) => /[,/] 0\)$/.test(color);
  const sePierde = new Set<string>();
  let vistos = 0;
  for (const Story of stories) {
    const { baseElement, unmount } = render(<>{sinAnimaciones}<Story /></>);
    // Un `Skeleton` es un hueco: en papel sobra.
    for (const el of baseElement.querySelectorAll("[class*='ig-']:not(.ig-skeleton)")) {
      if (!el.checkVisibility({ opacityProperty: true })) continue;
      const conTexto = [...el.childNodes].some((nodo) => nodo.nodeType === Node.TEXT_NODE && nodo.textContent?.trim());
      for (const parte of PARTES) {
        const { content, color, backgroundColor, borderTopWidth, width, height, printColorAdjust } = getComputedStyle(el, parte);
        if (parte && content === "none") continue;
        const soloRelleno =
          (parte ? content === '""' : !el.textContent.trim()) &&
          borderTopWidth === "0px" &&
          !transparente(backgroundColor) &&
          Math.min(parseFloat(width), parseFloat(height)) <= 32;
        const textoClaro = conTexto && !parte && contraste(apilar([color]), papel) < 3;
        if (!soloRelleno && !textoClaro) continue;
        vistos++;
        if (printColorAdjust !== "exact") sePierde.add(`${el.classList.value} ${parte ?? ""}`);
      }
    }
    unmount();
  }
  expect([...sePierde]).toEqual([]);
  expect(vistos).toBeGreaterThan(200);
});

it("no salen los botones, los menús ni la navegación", async () => {
  const deLaPantalla = ["Button", "Breadcrumb", "Navbar", "Pagination", "Sidebar"];
  const modulos = import.meta.glob<Parameters<typeof composeStories>[0]>("../components/*/*.stories.tsx", { eager: true });
  await emular("print");
  for (const nombre of deLaPantalla) {
    const Story = Object.values<ComponentType>(composeStories(modulos[`../components/${nombre}/${nombre}.stories.tsx`]!))[0]!;
    const { unmount } = render(<Story />);
    expect(screen.queryAllByRole("button"), nombre).toEqual([]);
    expect(screen.queryAllByRole("link"), nombre).toEqual([]);
    unmount();
  }
});
