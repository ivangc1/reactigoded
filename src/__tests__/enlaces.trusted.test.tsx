/** Los enlaces de Navbar, Sidebar y Breadcrumb, en lo que tienen en común. */
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { BreadcrumbItem } from "@/components/Breadcrumb";
import { NavbarLink } from "@/components/Navbar";
import { Sidebar, SidebarItem } from "@/components/Sidebar";

it.each([
  ["NavbarLink", NavbarLink],
  ["SidebarItem", SidebarItem],
  ["BreadcrumbItem", BreadcrumbItem],
])("%s: con `aria-current`, tuyo o de tu enlace, se ve como con `active`", (_nombre, Enlace) => {
  render(
    <Sidebar>
      <Enlace href="#a" active>Activo</Enlace>
      <Enlace href="#b" aria-current="page">Con aria-current</Enlace>
      <Enlace asChild>
        <a href="#b" aria-current="page">De un router</a>
      </Enlace>
      <Enlace href="#c" aria-current="false">Con «false»</Enlace>
      <Enlace href="#c" active aria-current={false}>Con «false» y active</Enlace>
      <Enlace href="#d">Otro</Enlace>
    </Sidebar>,
  );
  const [activo, conAriaCurrent, deUnRouter, conFalse, conLosDos, otro] = screen.getAllByRole("link").map((el) => {
    const { color, backgroundColor, fontWeight } = getComputedStyle(el);
    return { color, backgroundColor, fontWeight };
  });
  expect(conAriaCurrent).toEqual(activo);
  expect(deUnRouter).toEqual(activo);
  expect(conFalse).toEqual(otro);
  expect(conLosDos).toEqual(otro);
  expect(otro).not.toEqual(activo);
});
