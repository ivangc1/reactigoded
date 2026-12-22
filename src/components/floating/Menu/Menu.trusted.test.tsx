/**
 * Menu con teclado y puntero de CONFIANZA en Chromium: el foco, las teclas y los
 * estilos que happy-dom no tiene.
 */
import { act, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cdp, userEvent } from "vitest/browser";
import { contrasteDelTexto, delSistema } from "@/test/colores";
import { Menu, MenuContent, MenuItem, MenuTrigger, type MenuItemProps } from "./index";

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

// Quien tiene el foco no cambia, pero su puesto en la lista sí, y Floating UI
// solo recoloca su índice cuando un item RECIBE el foco. La primera flecha (o
// letra) partía del puesto viejo: se saltaba un item o no se movía.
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

describe("Menu: items deshabilitados", () => {
  const formas: [string, MenuItemProps][] = [
    ["disabled", { disabled: true, type: "submit", form: "f" }],
    ["aria-disabled", { "aria-disabled": true, type: "submit", form: "f" }],
    ["disabled en un enlace", { href: "#seguido", disabled: true }],
    ["aria-disabled en un enlace", { href: "#seguido", "aria-disabled": "true" }],
  ];

  const reset = [...document.styleSheets].find((hoja) =>
    (hoja.ownerNode as HTMLElement).dataset["viteDevId"]?.endsWith("igoded-reset.css"),
  )!;

  /** Emula el alto contraste de Windows; con `""` vuelve lo real. */
  const emular = (forcedColors: string, colorScheme: string) =>
    cdp().send("Emulation.setEmulatedMedia", {
      features: [
        { name: "forced-colors", value: forcedColors },
        { name: "prefers-color-scheme", value: colorScheme },
      ],
    });

  afterEach(async () => {
    reset.disabled = false;
    await emular("", "");
  });

  it("las flechas, Inicio, Fin y la letra pasan por ellos", async () => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem disabled>Ana</MenuItem>
          <MenuItem>Bea</MenuItem>
          <MenuItem href="#cris" aria-disabled="true">Cris</MenuItem>
        </MenuContent>
      </Menu>,
    );
    boton().focus();
    for (const [tecla, destino] of [
      ["{ArrowDown}", "Ana"],
      ["{ArrowDown}", "Bea"],
      ["{ArrowDown}", "Cris"],
      ["{ArrowDown}", "Ana"],
      ["{End}", "Cris"],
      ["{Home}", "Ana"],
      ["{ArrowUp}", "Cris"],
      ["a", "Ana"],
    ] as const) {
      await userEvent.keyboard(tecla);
      await tieneElFoco(destino);
    }
  });

  it.each(formas)("con %s, ni Enter, ni Espacio, ni el clic hacen nada", async (_, props) => {
    const nada = vi.fn();
    render(
      <>
        <form id="f" onSubmit={nada} />
        <Menu>
          <MenuTrigger>Abrir</MenuTrigger>
          <MenuContent onClick={nada}>
            <MenuItem {...props} onClick={nada}>Borrar</MenuItem>
          </MenuContent>
        </Menu>
      </>,
    );
    boton().focus();
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco("Borrar");
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    // `force`: Playwright esperaría a que se habilitara.
    await userEvent.click(item("Borrar"), { force: true });
    expect(nada).not.toHaveBeenCalled();
    expect(location.hash).toBe("");
    expect(item("Borrar")).toHaveFocus();
  });

  it("uno que se deshabilita al elegirlo conserva el foco, y las flechas siguen desde él", async () => {
    function Pasos() {
      const [hecho, setHecho] = useState(false);
      return (
        <Menu closeOnSelect={false}>
          <MenuTrigger>Abrir</MenuTrigger>
          <MenuContent>
            <MenuItem>Ana</MenuItem>
            <MenuItem disabled={hecho} onClick={() => { setHecho(true); }}>Bea</MenuItem>
            <MenuItem>Cris</MenuItem>
          </MenuContent>
        </Menu>
      );
    }
    render(<Pasos />);
    await abreYBajaHasta("Bea");
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => {
      expect(item("Bea")).toHaveAttribute("aria-disabled", "true");
    });
    expect(item("Bea")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco("Cris");
  });

  it("reabierto con menos items, la flecha arriba lleva al último", async () => {
    const { rerender } = render(<MenuCon items="Ana Bea Cris" />);
    await abreYBajaHasta("Ana");
    await userEvent.keyboard("{Escape}");
    rerender(<MenuCon items="Ana Bea" />);
    await vi.waitFor(() => {
      expect(boton()).toHaveFocus();
    });
    await userEvent.keyboard("{ArrowUp}");
    await tieneElFoco("Bea");
  });

  it.each([
    ["con", false],
    ["sin", true],
  ])("%s reset.css se ven apagados, y el puntero encima no los cambia", async (_, sinReset) => {
    reset.disabled = sinReset;
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          {formas.flatMap(([forma, props]) => [
            <MenuItem key={forma} {...props}>{forma}</MenuItem>,
            <MenuItem key={`${forma} danger`} {...props} danger>{forma}</MenuItem>,
            <MenuItem key={`${forma} active`} {...props} active>{forma}</MenuItem>,
          ])}
        </MenuContent>
      </Menu>,
    );
    const aspecto = (el: Element) => {
      const { opacity, cursor, color, backgroundColor, filter, textShadow } = getComputedStyle(el);
      return { opacity, cursor, color, backgroundColor, filter, textShadow };
    };
    // Con el ratón: abierto con el teclado, el foco que da el puntero lleva anillo.
    await userEvent.click(boton());
    await screen.findByRole("menu");
    const items = document.querySelectorAll(".ig-menu-item");
    expect(items).toHaveLength(12);
    for (const el of items) {
      const enReposo = aspecto(el);
      expect.soft(enReposo, el.outerHTML).toMatchObject({ opacity: "0.5", cursor: "not-allowed" });
      await userEvent.hover(el);
      expect.soft(aspecto(el), el.outerHTML).toEqual(enReposo);
    }
    // Tampoco se encoge mientras se pulsa, como hace el reset con los botones.
    const [transform] = await Promise.all([
      vi.waitFor(() => {
        expect(items[0]!.matches(":active")).toBe(true);
        return getComputedStyle(items[0]!).transform;
      }),
      userEvent.click(items[0]!, { force: true, delay: 200 }),
    ]);
    expect(transform).toBe("none");
  });

  it("con el foco del teclado, el anillo se ve entero y el contenido sigue apagado", async () => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem disabled>
            Borrar <kbd>Supr</kbd>
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    boton().focus();
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco("Borrar Supr");
    const { opacity, boxShadow, webkitTextFillColor } = getComputedStyle(item("Borrar Supr"));
    expect(opacity).toBe("1");
    expect(boxShadow).toMatch(/^rgb\(.*rgb\(/);
    expect(webkitTextFillColor).toMatch(/ \/ 0\.5\)$/);
    // Y una sola vez: el <kbd> no hereda además el texto a medias del item.
    const kbd = getComputedStyle(screen.getByText("Supr"));
    expect(kbd.opacity).toBe("0.5");
    expect(kbd.webkitTextFillColor).toBe(kbd.color);
  });

  it.each(["dark", "light"])("con colores forzados (paleta %s) van en GrayText y se leen, también con el foco", async (paleta) => {
    await emular("active", paleta);
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem disabled>
            Borrar <kbd>Supr</kbd>
          </MenuItem>
          <MenuItem disabled danger href="#x">Vaciar</MenuItem>
          <MenuItem disabled active>
            Por fecha <kbd>F</kbd>
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    boton().focus();
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco("Borrar Supr");
    const items = [...document.querySelectorAll(".ig-menu-item")];
    // En el elegido, al revés: el gris es el relleno.
    expect(
      items.map((el) => getComputedStyle(el)[el.matches(".ig-menu-item-active") ? "backgroundColor" : "color"]),
    ).toEqual(items.map(() => delSistema("GrayText")));
    for (const el of document.querySelectorAll(".ig-menu-item, .ig-menu-item *")) {
      const { opacity, color, webkitTextFillColor } = getComputedStyle(el);
      expect.soft(opacity, el.outerHTML).toBe("1");
      expect.soft(webkitTextFillColor, el.outerHTML).toBe(color);
      expect.soft(contrasteDelTexto(el), el.outerHTML).toBeGreaterThan(4.5);
    }
  });
});
