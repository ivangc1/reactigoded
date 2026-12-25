import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/Button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/Dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { NavbarMenuButton } from "@/components/Navbar";
import { Sidebar, SidebarToggle } from "@/components/Sidebar";
import { wrapText } from "./wrapText";

describe("wrapText", () => {
  it.each<[string, ReactNode, string]>([
    ["un texto", "Guardar", "<span>Guardar</span>"],
    ["textos y valores seguidos, en uno solo", <>Borrar {3} de {"diez"}</>, "<span>Borrar 3 de diez</span>"],
    ["un salto de línea, con el texto", <>Guardar<br />cambios<wbr />ya</>, "<span>Guardar<br>cambios<wbr>ya</span>"],
    ["un texto a cada lado de un icono", <>Ir <i /> y volver</>, "<span>Ir </span><i></i><span> y volver</span>"],
    ["dentro de un Fragment", <><i /><>{" "}Guardar</></>, "<i></i><span> Guardar</span>"],
    ["el espacio entre dos elementos, tal cual", <><b>Guardar</b> <kbd>S</kbd></>, "<b>Guardar</b> <kbd>S</kbd>"],
    ["lo que no pinta nada", [false, null, undefined, ""], ""],
  ])("%s", (_, children, html) => {
    const { container } = render(<p>{wrapText(children)}</p>);
    expect(container.firstElementChild!.innerHTML).toBe(html);
  });

  it("un icono que va y viene no cambia el texto por otro", () => {
    const pinta = (icono: ReactNode) => <p>{wrapText([icono, "Guardar"])}</p>;
    const { rerender } = render(pinta(false));
    const texto = screen.getByText("Guardar");
    rerender(pinta(<i key="i" />));
    expect(screen.getByText("Guardar")).toBe(texto);
    rerender(pinta(null));
    expect(screen.getByText("Guardar")).toBe(texto);
  });

  it("sin nada, o con un solo elemento, no da una lista", () => {
    expect(wrapText(undefined)).toBeUndefined();
    expect(wrapText(<b>Guardar</b>)).toMatchObject({ type: "b" });
  });
});

const menu = (item: ReactNode) => (
  <Menu defaultOpen>
    <MenuTrigger>Más</MenuTrigger>
    <MenuContent>{item}</MenuContent>
  </Menu>
);

it.each([
  ["Button", <Button key="b">Abrir</Button>],
  ["Button, en un enlace", <Button key="e" asChild><a href="#abrir">Abrir</a></Button>],
  ["DialogTrigger", <Dialog key="d"><DialogTrigger>Abrir</DialogTrigger></Dialog>],
  ["DialogClose", <DialogClose key="c">Abrir</DialogClose>],
  ["MenuTrigger", <Menu key="m"><MenuTrigger>Abrir</MenuTrigger></Menu>],
  ["MenuItem", menu(<MenuItem>Abrir</MenuItem>)],
  ["MenuItem, con `href`", menu(<MenuItem href="#abrir">Abrir</MenuItem>)],
  ["MenuItem, en tu enlace", menu(<MenuItem asChild><a href="#abrir">Abrir</a></MenuItem>)],
  ["NavbarMenuButton", <NavbarMenuButton key="n">Abrir</NavbarMenuButton>],
  ["SidebarToggle", <Sidebar key="s"><SidebarToggle>Abrir</SidebarToggle></Sidebar>],
])("%s pone su texto en un `<span>`", (_, pieza) => {
  render(pieza);
  const texto = screen.getByText("Abrir");
  expect(texto.tagName).toBe("SPAN");
  expect(texto.parentElement!.matches(".ig-btn, .ig-menu-item")).toBe(true);
});
