import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/Button";
import { Navbar, NavbarActions, NavbarLink, NavbarLogo, NavbarNav } from "./index";

afterEach(() => {
  document.documentElement.style.fontSize = "";
});

it("con la letra al 200 % la barra crece y nada se sale de ella", () => {
  render(
    <Navbar>
      <style>{"* { transition: none !important }"}</style>
      <NavbarLogo href="#inicio">Acme</NavbarLogo>
      <NavbarNav>
        <NavbarLink href="#precios">Precios</NavbarLink>
      </NavbarNav>
      <NavbarActions>
        <Button>Entrar</Button>
      </NavbarActions>
    </Navbar>,
  );
  const barra = screen.getByRole("banner");
  expect(barra.offsetHeight).toBe(64);

  document.documentElement.style.fontSize = "200%";
  const caja = barra.getBoundingClientRect();
  for (const parte of barra.querySelectorAll("a, button")) {
    const { top, bottom } = parte.getBoundingClientRect();
    expect(top).toBeGreaterThanOrEqual(caja.top);
    expect(bottom).toBeLessThanOrEqual(caja.bottom);
  }
});
