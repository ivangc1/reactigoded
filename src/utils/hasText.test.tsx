/** Los botones que traen nombre se llaman como el texto que les pongas. */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DialogClose } from "@/components/Dialog";
import { NavbarMenuButton } from "@/components/Navbar";
import { Sidebar, SidebarToggle } from "@/components/Sidebar";

describe.each([
  ["DialogClose", DialogClose, "Cerrar"],
  ["NavbarMenuButton", NavbarMenuButton, "Menú"],
  ["SidebarToggle", SidebarToggle, "Barra lateral"],
])("%s", (_, Boton, suyo) => {
  it.each([
    ["nada", undefined, suyo],
    ["un aspa", "X", suyo],
    ["un icono", <svg key="i" aria-hidden="true" />, suyo],
    ["un icono de una fuente", <i key="i" aria-hidden="true">menu</i>, suyo],
    ["texto", "Cancelar", "Cancelar"],
    ["texto a trozos", ["Volver a ", "Ada"], "Volver a Ada"],
    ["texto dentro de algo", <b key="t">Cancelar</b>, "Cancelar"],
    ["un icono y texto", [<i key="i" aria-hidden="true">close</i>, "Cancelar"], "Cancelar"],
  ])("con %s", (_nombre, dentro, nombre) => {
    render(
      <Sidebar>
        <Boton>{dentro}</Boton>
      </Sidebar>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName(nombre);
  });
});
