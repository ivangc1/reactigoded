/**
 * `igoded-reset.css` es opcional: da estilo al HTML nativo y no toca a los
 * componentes, que se ven igual con él que sin él.
 */
import type { ComponentType } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { composeStories } from "@storybook/react-vite";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Breadcrumb, BreadcrumbItem } from "@/components/Breadcrumb";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Dialog, DialogBody, DialogContent } from "@/components/Dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Navbar, NavbarLink, NavbarNav } from "@/components/Navbar";
import { Sidebar, SidebarItem, SidebarNav } from "@/components/Sidebar";
import { Slider } from "@/components/Slider";
import { contrasteDelTexto } from "@/test/colores";
import { esParte } from "@/test/partes";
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
      ...["brand", "secondary", "success", "warning", "danger", "info"].map((v) => `ig-btn ig-tone-${v}`),
      "ig-badge ig-tone-brand",
      "ig-pagination-item ig-pagination-item-active",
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

  it("un enlace dentro de un párrafo se distingue por algo más que el color", () => {
    render(
      <p>
        Hay sitio este viernes. <a href="#salas">Ver las salas</a>
      </p>,
    );
    expect(getComputedStyle(screen.getByRole("link")).textDecorationLine).toBe("underline");
  });

  it("Slider conserva su alto, y con el foco solo lleva anillo el tirador", async () => {
    render(<>{sinTransiciones}<Slider aria-label="Volumen" /></>);
    const slider = screen.getByRole("slider");
    expect(slider.getBoundingClientRect().height).toBe(24);
    await userEvent.tab();
    expect(slider).toHaveFocus();
    expect(getComputedStyle(slider).boxShadow).toBe("none");
    expect(slider.getBoundingClientRect().height).toBe(24);
  });

  it("un `<fieldset>` no lleva marco, y lo ancho que tenga dentro no ensancha la página", () => {
    render(
      <fieldset data-testid="grupo">
        <legend>Tallas</legend>
        <div style={{ overflowX: "auto" }}>
          <div style={{ width: 3000 }} />
        </div>
      </fieldset>,
    );
    const { borderTopWidth, marginLeft, paddingLeft } = getComputedStyle(screen.getByTestId("grupo"));
    expect([borderTopWidth, marginLeft, paddingLeft]).toEqual(["0px", "0px", "0px"]);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  });
});

it("con `--ig-text-base` más grande, la letra crece eso una vez, y el relleno no cambia", () => {
  render(
    <>
      <style>{":root { --ig-text-base: 1.125rem }"}</style>
      {sinTransiciones}
      <p>Texto</p>
      <Button>Guardar</Button>
    </>,
  );
  expect(getComputedStyle(screen.getByText("Texto")).fontSize).toBe("18px");
  const { fontSize, paddingLeft } = getComputedStyle(screen.getByRole("button"));
  expect([parseFloat(fontSize) / 18, paddingLeft]).toEqual([expect.closeTo(0.875, 2), "16px"]);
});

/** Lo que `reset.css` o el navegador le ponen a un botón, un enlace o un párrafo, y su clase tiene que decidir. */
const ASPECTO = [
  "backgroundColor",
  "borderTopLeftRadius",
  "borderTopStyle",
  "borderTopWidth",
  "cursor",
  "filter",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "lineHeight",
  "marginBottom",
  "marginLeft",
  "marginRight",
  "marginTop",
  "opacity",
  "paddingBottom",
  "paddingLeft",
  "paddingRight",
  "paddingTop",
  "textDecorationLine",
  "textShadow",
  "transform",
] as const;

const stories = Object.values(
  import.meta.glob<Parameters<typeof composeStories>[0]>("../components/**/*.stories.tsx", { eager: true }),
).flatMap((modulo) => Object.values<ComponentType>(composeStories(modulo)));

/** Pone a toda la página en ese estado: cambia `:hover` por algo que siempre se cumple y pesa lo mismo. */
const siempre = (estados: string[]): (() => void) => {
  const hojas = [...document.querySelectorAll<HTMLStyleElement>('style[data-vite-dev-id*="/src/styles/"]')];
  const textos = hojas.map((hoja) => hoja.textContent);
  for (const hoja of hojas) {
    for (const estado of estados) {
      hoja.textContent = hoja.textContent.replaceAll(new RegExp(`:${estado}(?![\\w-])`, "g"), ":not(.nada)");
    }
  }
  return () => {
    hojas.forEach((hoja, i) => {
      hoja.textContent = textos[i]!;
    });
  };
};

describe("sin reset.css", () => {
  it.each([
    ["en reposo", []],
    ["con el puntero encima", ["hover"]],
    ["pulsadas", ["hover", "active"]],
    ["deshabilitadas", []],
  ])("las partes de todas las stories, %s, conservan su aspecto", (caso, estados) => {
    const comoAntes = siempre(estados);
    const cambian = new Set<string>();
    let partes = 0;
    for (const Story of stories) {
      const { unmount } = render(
        <>
          {sinTransiciones}
          {/* Lo de la página, que cada parte hereda. Lo pone reset.css; sin él, quien use el DS. */}
          <style>{"html { font-family: var(--ig-font-base); line-height: var(--ig-leading-normal) }"}</style>
          <Story />
        </>,
      );
      const elementos = [...document.body.querySelectorAll("*")].filter(
        (el) => esParte(el) || el.matches(".ig-dialog-header :is(h2, h3)"),
      );
      partes += elementos.length;
      if (caso === "deshabilitadas") {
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
          return ASPECTO.map((propiedad) =>
            // Un borde que mide 0 no se ve, diga lo que diga su estilo.
            propiedad === "borderTopStyle" && estilo.borderTopWidth === "0px" ? "none" : estilo[propiedad],
          );
        });
      const con = aspecto();
      conReset(false);
      const sin = aspecto();
      conReset(true);
      elementos.forEach((el, i) => {
        ASPECTO.forEach((propiedad, j) => {
          // Un `Slider` no tiene texto.
          if (propiedad.startsWith("font") && el.matches("[type='range']")) return;
          if (con[i]![j] !== sin[i]![j]) {
            cambian.add(`${el.className} · ${propiedad}: ${con[i]![j]!} → ${sin[i]![j]!}`);
          }
        });
      });
      unmount();
    }
    comoAntes();
    expect(partes).toBeGreaterThan(1000);
    expect([...cambian]).toEqual([]);
  });
});

it("con una hoja que quita los márgenes a todo, un diálogo sigue en el centro", () => {
  const abierto = (hoja: string) => (
    <>
      <style>{`dialog { animation: none !important } ${hoja}`}</style>
      <Dialog defaultOpen>
        <DialogContent aria-label="Aviso">
          <DialogBody>Contenido</DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
  const sitio = () => screen.getByRole("dialog").getBoundingClientRect().toJSON() as DOMRect;
  const { rerender } = render(abierto(""));
  const centro = sitio();
  expect(centro.left).toBeGreaterThan(100);
  expect(centro.top).toBeGreaterThan(100);
  rerender(abierto("* { margin: 0 }"));
  expect(sitio()).toEqual(centro);
});

it.each([
  ["con", true],
  ["sin", false],
] as const)("%s reset.css, lo de un Menu, una Sidebar, una Navbar o un Breadcrumb es igual en un enlace que en un botón", (_caso, reset) => {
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
      <Navbar>
        <NavbarNav>
          <NavbarLink href="#uno">Una opción</NavbarLink>
          <NavbarLink asChild>
            <button type="button">Una opción</button>
          </NavbarLink>
        </NavbarNav>
      </Navbar>
      <Breadcrumb>
        <BreadcrumbItem href="#uno">Una opción</BreadcrumbItem>
        <BreadcrumbItem asChild>
          <button type="button">Una opción</button>
        </BreadcrumbItem>
      </Breadcrumb>
    </>,
  );
  conReset(reset);
  for (const clase of [".ig-menu-item", ".ig-sidebar-item", ".ig-navbar-link", ".ig-breadcrumb-item"]) {
    const [enlace, boton] = [...document.querySelectorAll(clase)].map((el) => {
      const { width, height, backgroundColor, color, cursor, fontFamily, fontSize, fontWeight, textAlign } =
        getComputedStyle(el);
      return { width, height, backgroundColor, color, cursor, fontFamily, fontSize, fontWeight, textAlign };
    });
    expect(boton, clase).toEqual(enlace);
  }
});

it.each([
  ["con", true],
  ["sin", false],
] as const)("%s reset.css, un Button es igual en un enlace que en un botón", async (_caso, reset) => {
  conReset(reset);
  const casos = [
    ...(["solid", "outline", "ghost", "link"] as const).map((appearance) => ({ appearance })),
    { block: true },
    { disabled: true },
    { loading: true },
  ];
  render(
    <>
      {sinTransiciones}
      {casos.map((props) => (
        <div key={JSON.stringify(props)}>
          <Button {...props}>Guardar</Button>
          <Button {...props} asChild><a href="#guardar">Guardar</a></Button>
        </div>
      ))}
    </>,
  );
  const aspecto = (el: Element) => {
    const { width, height, color, textAlign, userSelect, pointerEvents, ...estilo } = getComputedStyle(el);
    return [width, height, color, textAlign, userSelect, pointerEvents, ...ASPECTO.map((propiedad) => estilo[propiedad])];
  };
  const parejas = [...document.querySelectorAll("div:has(> .ig-btn)")];
  expect(parejas).toHaveLength(7);
  for (const [i, pareja] of parejas.entries()) {
    const [boton, enlace] = [...pareja.children];
    expect.soft(aspecto(enlace!), JSON.stringify(casos[i])).toEqual(aspecto(boton!));
  }
  await userEvent.hover(screen.getAllByRole("link")[0]!);
  const encima = aspecto(screen.getAllByRole("link")[0]!);
  await userEvent.hover(screen.getAllByRole("button")[0]!);
  expect(encima, "con el puntero encima").toEqual(aspecto(screen.getAllByRole("button")[0]!));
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
        <Card asChild><a href="#ficha" data-testid="a">{dentro}</a></Card>
      </div>
      <div>
        <Card asChild><button type="button" data-testid="button">{dentro}</button></Card>
      </div>
    </>,
  );
  const aspecto = (elemento: string) => {
    const card = screen.getByTestId(elemento);
    const { display, width, height, padding, color, fontSize, fontWeight, textAlign, textDecorationLine, textShadow } =
      getComputedStyle(card);
    const cuerpo = getComputedStyle(card.lastElementChild!).color;
    return { display, width, height, padding, color, cuerpo, fontSize, fontWeight, textAlign, textDecorationLine, textShadow };
  };
  const referencia = aspecto("div");
  expect(referencia).toMatchObject({ display: "flow-root", textShadow: "none" });
  for (const elemento of ["a", "button"]) {
    expect(aspecto(elemento), elemento).toEqual(referencia);
    await userEvent.hover(screen.getByTestId(elemento));
    expect(aspecto(elemento), `${elemento} con el puntero encima`).toEqual(referencia);
  }
});
