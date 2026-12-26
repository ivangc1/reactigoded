/**
 * Lo que cambia con el ancho de la pantalla cambia a la vez: `Navbar`, `ig-container` y los
 * prefijos. Se mide en `rem`, como los componentes: cuenta la letra que cada cual tiene puesta en
 * su navegador.
 */
import type { ReactElement } from "react";
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { page } from "vitest/browser";
import { letraDelNavegador } from "@/test/letra";
import { Avatar } from "@/components/Avatar";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Navbar, NavbarLogo, NavbarMenuButton } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { Skeleton } from "@/components/Skeleton";
import { Textarea } from "@/components/Textarea";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { Toast } from "@/components/Toast";
import { createGenerator } from "../tools/generator.ts";
import tokens from "./igoded-tokens.css?raw";
import utilities from "./igoded-utilities.css?raw";

const { css } = createGenerator({ utilities, tokens }).generate(["md:ig-underline", "max-md:ig-italic"]);

afterEach(async () => {
  await letraDelNavegador(16);
  await page.viewport(1280, 800);
});

it.each([
  [16, 767, "640px", "pequeña"],
  [16, 768, "768px", "mediana"],
  [32, 1535, "1280px", "pequeña"],
  [32, 1536, "1536px", "mediana"],
])("con la letra a %i px, una pantalla de %i", async (letra, ancho, contenedor, pantalla) => {
  await letraDelNavegador(letra);
  await page.viewport(ancho, 800);
  render(
    <>
      <style>{css}</style>
      <Navbar>
        <NavbarMenuButton />
      </Navbar>
      <p className="ig-container md:ig-underline max-md:ig-italic">Texto</p>
    </>,
  );
  const { maxWidth, textDecorationLine, fontStyle } = getComputedStyle(screen.getByText("Texto"));
  expect({ maxWidth, textDecorationLine, fontStyle, boton: screen.queryAllByRole("button").length }).toEqual(
    pantalla === "pequeña"
      ? { maxWidth: contenedor, textDecorationLine: "none", fontStyle: "italic", boton: 1 }
      : { maxWidth: contenedor, textDecorationLine: "underline", fontStyle: "normal", boton: 0 },
  );
});

const PUNTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'/%3E";

it.each<[string, "width" | "height", string, ReactElement]>([
  ["Sidebar", "width", ".ig-sidebar", <Sidebar />],
  ["Sidebar plegada", "width", ".ig-sidebar", <Sidebar defaultCollapsed />],
  ["Navbar", "height", ".ig-navbar", <Navbar />],
  ["el logo de Navbar", "height", "img", <NavbarLogo><img src={PUNTO} alt="Marca" /></NavbarLogo>],
  ["Menu", "width", ".ig-menu-content", <Menu defaultOpen><MenuTrigger>Más</MenuTrigger><MenuContent><MenuItem>Ver</MenuItem></MenuContent></Menu>],
  ["Toast", "width", ".ig-toast", <div style={{ display: "flex" }}><Toast>Listo</Toast></div>],
  ["Toast, con un texto largo", "width", ".ig-toast", <Toast>{"Un texto largo. ".repeat(20)}</Toast>],
  ["Textarea", "height", "textarea", <Textarea aria-label="Notas" />],
  ["Skeleton", "height", ".ig-skeleton", <Skeleton shape="card" />],
  ["el punto de Timeline", "width", ".ig-timeline-dot", <Timeline><TimelineItem title="Hoy" /></Timeline>],
  ["el estado de Avatar", "width", ".ig-avatar-status", <Avatar size="xs" initials="AG" status="online" />],
])("con la letra al doble, mide el doble: %s", async (_, lado, selector, componente) => {
  render(componente);
  const medida = () => Math.round(document.querySelector(selector)!.getBoundingClientRect()[lado]);
  const normal = medida();
  await letraDelNavegador(32);
  await expect.poll(medida).toBe(normal * 2); // `Sidebar` y `Textarea` cambian poco a poco.
});
