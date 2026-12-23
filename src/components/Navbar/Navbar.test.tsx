import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  Navbar,
  NavbarLogo,
  NavbarNav,
  NavbarLink,
  NavbarActions,
  NavbarMenuButton,
} from "./index";

describe("Navbar", () => {
  it("renderiza un <header> con la clase ig-navbar", () => {
    render(<Navbar data-testid="nb">x</Navbar>);
    const el = screen.getByTestId("nb");
    expect(el.tagName).toBe("HEADER");
    expect(el).toHaveClass("ig-navbar");
  });

  describe.each([
    [{ position: "sticky" as const }, "ig-navbar-sticky"],
    [{ position: "fixed" as const }, "ig-navbar-fixed"],
    [{ glass: true }, "ig-navbar-glass"],
  ] as const)("modifier %o", (props, klass) => {
    it(`aplica clase ${klass}`, () => {
      render(<Navbar data-testid="nb" {...props} />);
      expect(screen.getByTestId("nb")).toHaveClass(klass);
    });
  });

  it("NavbarLogo sin href renderiza <div>; con href renderiza <a>", () => {
    const { rerender } = render(
      <NavbarLogo data-testid="b">App</NavbarLogo>,
    );
    expect(screen.getByTestId("b").tagName).toBe("DIV");
    rerender(
      <NavbarLogo data-testid="b" href="/home">
        App
      </NavbarLogo>,
    );
    const a = screen.getByTestId("b");
    expect(a.tagName).toBe("A");
    expect(a).toHaveAttribute("href", "/home");
    expect(a).toHaveClass("ig-navbar-logo");
  });

  it("NavbarNav usa <nav> con aria-label por defecto 'Principal'", () => {
    render(
      <NavbarNav>
        <NavbarLink href="#">x</NavbarLink>
      </NavbarNav>,
    );
    expect(screen.getByRole("navigation", { name: "Principal" })).toHaveClass(
      "ig-navbar-nav",
    );
  });

  it("NavbarLink active: aplica aria-current y la clase active", () => {
    render(
      <NavbarNav>
        <NavbarLink href="/inicio" active>
          Inicio
        </NavbarLink>
        <NavbarLink href="/about">About</NavbarLink>
      </NavbarNav>,
    );
    const inicio = screen.getByRole("link", { name: "Inicio" });
    const about = screen.getByRole("link", { name: "About" });
    expect(inicio).toHaveAttribute("aria-current", "page");
    expect(inicio).toHaveClass("ig-navbar-link", "ig-navbar-link-active");
    expect(about).not.toHaveAttribute("aria-current");
    expect(about).not.toHaveClass("ig-navbar-link-active");
  });

  it("NavbarLink: tu `aria-current` llega, y gana al de `active`", () => {
    render(
      <>
        <NavbarLink href="/a" aria-current="location">A</NavbarLink>
        <NavbarLink href="/b" aria-current="step" active>B</NavbarLink>
      </>,
    );
    const puestos = screen.getAllByRole("link").map((el) => el.getAttribute("aria-current"));
    expect(puestos).toEqual(["location", "step"]);
  });

  it("NavbarActions usa <div class=ig-navbar-actions>", () => {
    render(
      <NavbarActions data-testid="a">
        <button>x</button>
      </NavbarActions>,
    );
    expect(screen.getByTestId("a")).toHaveClass("ig-navbar-actions");
  });

  it("NavbarMenuButton: se llama «Menú», no envía formularios y tus atributos ganan", () => {
    render(
      <>
        <NavbarMenuButton />
        <NavbarMenuButton aria-label="Secciones" aria-expanded aria-controls="menu" type="submit" />
      </>,
    );
    expect(screen.getByRole("button", { name: "Menú" })).toHaveAttribute("type", "button");
    const tuyo = screen.getByRole("button", { name: "Secciones", expanded: true });
    expect(tuyo).toHaveAttribute("aria-controls", "menu");
    expect(tuyo).toHaveAttribute("type", "submit");
  });

  it("NavbarMenuButton: es cuadrado, salvo si lleva texto", () => {
    render(
      <>
        <NavbarMenuButton />
        <NavbarMenuButton aria-label="Con tu icono"><svg /></NavbarMenuButton>
        <NavbarMenuButton>Secciones</NavbarMenuButton>
      </>,
    );
    const cuadrados = screen.getAllByRole("button").map((boton) => boton.classList.contains("ig-btn-icon"));
    expect(cuadrados).toEqual([true, true, false]);
  });
});
