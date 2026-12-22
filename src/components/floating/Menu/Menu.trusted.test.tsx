/**
 * Menu con teclado de CONFIANZA en Chromium: los items cambian con el menú
 * abierto.
 *
 * Quien tiene el foco no cambia, pero su puesto en la lista sí, y Floating UI
 * solo recoloca su índice cuando un item RECIBE el foco. La primera flecha (o
 * letra) partía del puesto viejo: se saltaba un item o no se movía.
 */
import { act, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./index";

/** Un item con estado PROPIO: al aparecer o irse no repinta a los demás. */
function Suelto({ nombre, visible }: { nombre: string; visible: boolean }) {
  const [esta, setEsta] = useState(visible);
  useEffect(() => {
    const cambia = () => {
      setEsta(!visible);
    };
    window.addEventListener("cambia", cambia);
    return () => {
      window.removeEventListener("cambia", cambia);
    };
  }, [visible]);
  return esta ? <MenuItem>{nombre}</MenuItem> : null;
}

/** `+Nombre` es un `Suelto` que aparece y `-Nombre` uno que se va. */
function MenuCon({ items }: { items: string }) {
  return (
    <Menu>
      <MenuTrigger>Abrir</MenuTrigger>
      <MenuContent>
        {items.split(" ").map((n) =>
          /^[+-]/.test(n) ? (
            <Suelto key={n} nombre={n.slice(1)} visible={n.startsWith("-")} />
          ) : (
            <MenuItem key={n}>{n}</MenuItem>
          ),
        )}
      </MenuContent>
    </Menu>
  );
}

const boton = () => screen.getByRole("button", { name: "Abrir" });
const item = (nombre: string) => screen.getByRole("menuitem", { name: nombre });
const enPantalla = () => screen.getAllByRole("menuitem").map((e) => e.textContent);

const cambianLosSueltos = () => {
  act(() => {
    window.dispatchEvent(new Event("cambia"));
  });
};

async function tieneElFoco(nombre: string): Promise<void> {
  await vi.waitFor(() => {
    expect(item(nombre)).toHaveFocus();
  });
}

/** Abre con el teclado y baja con las flechas hasta `foco`. */
async function abreYBajaHasta(foco: string): Promise<void> {
  boton().focus();
  await userEvent.keyboard("{ArrowDown}");
  for (const nombre of enPantalla()) {
    await tieneElFoco(nombre);
    if (nombre === foco) return;
    await userEvent.keyboard("{ArrowDown}");
  }
}

describe("Menu: los items cambian con el menú abierto", () => {
  it.each([
    ["aparece uno encima", "+Xilo Ana Bea Cris", "Ana", "{ArrowDown}", "Bea"],
    ["aparece uno encima", "+Xilo Ana Bea Cris", "Bea", "{ArrowUp}", "Ana"],
    ["aparece uno encima", "+Xilo Ana Bea Cris", "Ana", "c", "Cris"],
    ["aparece el siguiente", "Ana +Xilo Bea Cris", "Ana", "{ArrowDown}", "Xilo"],
    ["se va el de encima", "-Xilo Ana Bea Cris", "Ana", "{ArrowDown}", "Bea"],
    ["se va el siguiente", "Ana -Xilo Bea Cris", "Ana", "{ArrowDown}", "Bea"],
    ["se va el siguiente", "Ana -Xilo Bea Cris", "Ana", "b", "Bea"],
  ])("%s (%s): con el foco en %s, %s lleva a %s", async (_, items, foco, tecla, destino) => {
    render(<MenuCon items={items} />);
    await abreYBajaHasta(foco);
    cambianLosSueltos();
    expect(enPantalla()).toEqual(items.replace(/-\S+ /, "").replace("+", "").split(" "));
    expect(item(foco)).toHaveFocus();
    await userEvent.keyboard(tecla);
    await tieneElFoco(destino);
  });

  it.each([
    ["aparece uno encima", "Ana Bea Cris", "Xilo Ana Bea Cris", "Ana", "Bea"],
    ["se va el de encima", "Xilo Ana Bea Cris", "Ana Bea Cris", "Ana", "Bea"],
    ["cambia el orden", "Ana Bea Cris", "Cris Ana Bea", "Cris", "Ana"],
  ])("se repinta entero y %s (%s → %s): de %s, la flecha abajo lleva a %s", async (_, antes, despues, foco, destino) => {
    const { rerender } = render(<MenuCon items={antes} />);
    await abreYBajaHasta(foco);
    rerender(<MenuCon items={despues} />);
    expect(enPantalla()).toEqual(despues.split(" "));
    expect(item(foco)).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco(destino);
  });

  it("abierto con el ratón, con el foco en el botón, la letra lleva a su item", async () => {
    render(<MenuCon items="+Xilo Ana Bea Cris" />);
    await userEvent.click(boton());
    await vi.waitFor(() => {
      expect(enPantalla()).toEqual(["Ana", "Bea", "Cris"]);
    });
    cambianLosSueltos();
    expect(boton()).toHaveFocus();
    await userEvent.keyboard("b");
    await tieneElFoco("Bea");
  });
});
