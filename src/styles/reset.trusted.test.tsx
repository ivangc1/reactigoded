/**
 * `igoded-reset.css` es opcional: da estilo al HTML nativo y no toca a los
 * componentes, que se ven igual con él que sin él.
 */
import type { ComponentType } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { composeStories } from "@storybook/react-vite";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Sidebar, SidebarItem, SidebarNav } from "@/components/Sidebar";
import { Slider } from "@/components/Slider";
import { contrasteDelTexto } from "@/test/colores";
import { conReset } from "@/test/reset";

const sinTransiciones = <style>{"* { transition: none !important }"}</style>;

afterEach(() => {
  delete document.documentElement.dataset["theme"];
  conReset(true);
});

describe("con reset.css", () => {
  it.each(["dark", "light"])("tema %s: un enlace con las clases del DS se lee con el puntero encima", async (tema) => {
    document.documentElement.dataset["theme"] = tema;
    const clases = [
      ...["brand", "secondary", "success", "warning", "danger", "info"].map((v) => `ig-btn ig-btn-${v}`),
      "ig-badge ig-badge-brand",
      "ig-pagination-item ig-pagination-active",
    ];
    render(
      <>
        {sinTransiciones}
        {clases.map((clase) => <a key={clase} href="#uno" className={clase}>{clase}</a>)}
      </>,
    );
    const contrastes: Record<string, number> = {};
    for (const enlace of screen.getAllByRole("link")) {
      await userEvent.hover(enlace);
      expect(enlace.matches(":hover")).toBe(true);
      contrastes[enlace.className] = contrasteDelTexto(enlace);
    }
    expect(Object.keys(contrastes)).toHaveLength(8);
    expect(Object.entries(contrastes).filter(([, contraste]) => contraste < 4.5)).toEqual([]);
  });

  it("la barra del Slider conserva su grosor, y con el foco solo lleva anillo el tirador", async () => {
    render(<>{sinTransiciones}<Slider aria-label="Volumen" /></>);
    const slider = screen.getByRole("slider");
    expect(slider.getBoundingClientRect().height).toBe(6);
    await userEvent.tab();
    expect(slider).toHaveFocus();
    expect(getComputedStyle(slider).boxShadow).toBe("none");
    expect(slider.getBoundingClientRect().height).toBe(6);
  });
});

/** Lo que el navegador le pone a un `<button>` y su clase tiene que decidir. */
const ASPECTO = [
  "backgroundColor",
  "borderTopStyle",
  "borderTopWidth",
  "cursor",
  "fontFamily",
  "opacity",
  "textDecorationLine",
] as const;

const stories = Object.values(
  import.meta.glob<Parameters<typeof composeStories>[0]>("../components/**/*.stories.tsx", { eager: true }),
).flatMap((modulo) => Object.values<ComponentType>(composeStories(modulo)));

describe("sin reset.css", () => {
  it.each(["en reposo", "deshabilitadas"])("las partes de todas las stories, %s, conservan su aspecto", (estado) => {
    const cambian = new Set<string>();
    let partes = 0;
    for (const Story of stories) {
      const { unmount } = render(
        <>
          {sinTransiciones}
          {/* Lo pone reset.css; sin él, la página que use el DS. */}
          <style>{"html { font-family: var(--ig-font-base) }"}</style>
          <Story />
        </>,
      );
      // El botón que abre un diálogo o un menú sin `asChild` es uno cualquiera.
      const elementos = [
        ...document.body.querySelectorAll('[class*="ig-"]:not([class*="ig-story"], .ig-dialog-trigger, .ig-menu-trigger)'),
      ];
      partes += elementos.length;
      if (estado === "deshabilitadas") {
        // Las estrellas de un `Rating` de solo lectura nunca se deshabilitan.
        const controles = "button:not([aria-readonly] *), input, select, textarea";
        for (const el of document.querySelectorAll<HTMLButtonElement>(controles)) {
          el.disabled = true;
          if (getComputedStyle(el).cursor !== "not-allowed") cambian.add(`${el.className} no parece deshabilitada`);
        }
      }
      const aspecto = () =>
        elementos.map((el) => {
          const estilo = getComputedStyle(el);
          return ASPECTO.map((propiedad) => estilo[propiedad]);
        });
      const con = aspecto();
      conReset(false);
      const sin = aspecto();
      conReset(true);
      elementos.forEach((el, i) => {
        ASPECTO.forEach((propiedad, j) => {
          if (propiedad === "fontFamily" && !el.textContent) return;
          if (con[i]![j] !== sin[i]![j]) {
            cambian.add(`${el.className} · ${propiedad}: ${con[i]![j]!} → ${sin[i]![j]!}`);
          }
        });
      });
      unmount();
    }
    expect(partes).toBeGreaterThan(1000);
    expect([...cambian]).toEqual([]);
  });
});

it.each([
  ["con", true],
  ["sin", false],
] as const)("%s reset.css, una opción de Menu o de Sidebar es igual si es un enlace que si es un botón", (_caso, reset) => {
  render(
    <>
      {sinTransiciones}
      <Menu defaultOpen>
        <MenuTrigger>Acciones</MenuTrigger>
        <MenuContent aria-label="Acciones">
          <MenuItem href="#uno">Una opción</MenuItem>
          <MenuItem>Una opción</MenuItem>
        </MenuContent>
      </Menu>
      <Sidebar>
        <SidebarNav>
          <SidebarItem href="#uno">Una opción</SidebarItem>
          <SidebarItem>Una opción</SidebarItem>
        </SidebarNav>
      </Sidebar>
    </>,
  );
  conReset(reset);
  for (const clase of [".ig-menu-item", ".ig-sidebar-item"]) {
    const [enlace, boton] = [...document.querySelectorAll(clase)].map((el) => {
      const { width, height, backgroundColor, color, fontFamily, fontSize, fontWeight, textAlign } = getComputedStyle(el);
      return { width, height, backgroundColor, color, fontFamily, fontSize, fontWeight, textAlign };
    });
    expect(boton, clase).toEqual(enlace);
  }
});

it.each([
  ["con", true],
  ["sin", false],
] as const)("%s reset.css, una card es igual si es un enlace o un botón que si no", async (_caso, reset) => {
  conReset(reset);
  const dentro = [<CardHeader key="titulo">Título</CardHeader>, <CardBody key="cuerpo">Contenido</CardBody>];
  render(
    <>
      {sinTransiciones}
      <div>
        <Card data-testid="div">{dentro}</Card>
      </div>
      <div>
        <Card as="a" href="#ficha" data-testid="a">{dentro}</Card>
      </div>
      <div>
        <Card as="button" data-testid="button">{dentro}</Card>
      </div>
    </>,
  );
  const aspecto = (as: string) => {
    const card = screen.getByTestId(as);
    const { display, width, height, padding, color, fontSize, fontWeight, textAlign, textDecorationLine, textShadow } =
      getComputedStyle(card);
    const cuerpo = getComputedStyle(card.lastElementChild!).color;
    return { display, width, height, padding, color, cuerpo, fontSize, fontWeight, textAlign, textDecorationLine, textShadow };
  };
  const referencia = aspecto("div");
  expect(referencia).toMatchObject({ display: "block", textShadow: "none" });
  for (const as of ["a", "button"]) {
    expect(aspecto(as), as).toEqual(referencia);
    await userEvent.hover(screen.getByTestId(as));
    expect(aspecto(as), `${as} con el puntero encima`).toEqual(referencia);
  }
});
