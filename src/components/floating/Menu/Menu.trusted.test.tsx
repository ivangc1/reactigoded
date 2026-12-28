/**
 * Menu con teclado y puntero de CONFIANZA en Chromium: el foco, las teclas y los
 * estilos que happy-dom no tiene.
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import {
  Activity,
  useEffect,
  useState,
  type AnchorHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "@/components/Button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "@/components/Dialog";
import { Navbar, NavbarActions } from "@/components/Navbar";
import { arbolDe } from "@/test/accesibilidad";
import { contrasteDelTexto, delSistema } from "@/test/colores";
import { emula } from "@/test/emula";
import { letraDelNavegador } from "@/test/letra";
import { quieto } from "@/test/quieto";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuTrigger,
  type MenuItemProps,
  type MenuProps,
} from "./index";

/** Con estado PROPIO: lo de dentro aparece o se va sin repintar lo demás. */
function Suelto({ visible, children }: { visible: boolean; children: ReactNode }) {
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
  return esta ? children : null;
}

/** `+Nombre` es un `Suelto` que aparece y `-Nombre` uno que se va. */
function MenuCon({ items }: { items: string }) {
  return (
    <Menu>
      <MenuTrigger>Abrir</MenuTrigger>
      <MenuContent>
        {items.split(" ").map((n) =>
          /^[+-]/.test(n) ? (
            <Suelto key={n} visible={n.startsWith("-")}>
              <MenuItem>{n.slice(1)}</MenuItem>
            </Suelto>
          ) : (
            <MenuItem key={n}>{n}</MenuItem>
          ),
        )}
      </MenuContent>
    </Menu>
  );
}

afterEach(async () => {
  await letraDelNavegador(16);
  await page.viewport(1280, 800);
});

const boton = () => screen.getByRole("button", { name: "Abrir" });
const item = (nombre: string) => screen.getByRole("menuitem", { name: nombre });
const enPantalla = () => screen.getAllByRole("menuitem").map((e) => e.textContent);

const cambianLosSueltos = () => {
  act(() => {
    window.dispatchEvent(new Event("cambia"));
  });
};

async function tieneElFoco(nombre: string): Promise<void> {
  await waitFor(() => {
    expect(item(nombre)).toHaveFocus();
  });
}

/** Desde el botón, pulsa cada tecla y comprueba a qué item lleva. */
async function recorre(pasos: [tecla: string, destino: string][]): Promise<void> {
  boton().focus();
  for (const [tecla, destino] of pasos) {
    await userEvent.keyboard(tecla);
    await tieneElFoco(destino);
  }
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

describe("Menu: buscar por la letra", () => {
  const Trans = ({ id }: { id: string }) => ({ editar: "Editar", borrar: "Borrar" })[id];

  it("encuentra el texto que pinta un componente", async () => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem><Trans id="editar" /></MenuItem>
          <MenuItem><Trans id="borrar" /></MenuItem>
        </MenuContent>
      </Menu>,
    );
    await recorre([
      ["{ArrowDown}", "Editar"],
      ["b", "Borrar"],
    ]);
  });

  it.each<[string, MenuItemProps]>([
    ["en un botón", {}],
    ["en un enlace", { href: "#seguido" }],
  ])("%s, el espacio de «mi l» es parte del nombre", async (_, props) => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem {...props}>Mi lista</MenuItem>
          <MenuItem {...props}>Mi perfil</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await recorre([
      ["{ArrowDown}", "Mi lista"],
      ["m", "Mi perfil"],
      ["i l", "Mi lista"],
    ]);
    expect(location.hash).toBe("");
  });

  it.each([
    ["e", "Eliminar"],
    ["g", "📁 Guardar"],
    ["v", "#ventas"],
    ["#", "#ventas"],
    ["m", "Mover a otra carpeta"],
    ["p", "Publicar"],
  ])("la «%s» lleva a «%s»: ni un icono delante ni un texto escondido estorban", async (letra, destino) => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>Cortar</MenuItem>
          <MenuItem><span aria-hidden="true">delete</span> Eliminar</MenuItem>
          <MenuItem>📁 Guardar</MenuItem>
          <MenuItem><span aria-hidden="true">tag</span> #ventas</MenuItem>
          <MenuItem><span className="ig-hidden">Llevar</span><span>Mover a otra carpeta</span></MenuItem>
          <MenuItem><span className="ig-invisible">Ya</span> Publicar</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await recorre([["{ArrowDown}", "Cortar"], [letra, destino]]);
  });
});

// Quien tiene el foco no cambia, pero su puesto en la lista sí, y Floating UI
// solo recoloca su índice cuando un item RECIBE el foco. La primera flecha (o
// letra) partía del puesto viejo: se saltaba un item o no se movía.
it("las flechas, Inicio, Fin y la letra se saltan los que esconde tu CSS, y vuelven a ellos si se ven", async () => {
  // En una pantalla ancha ya están en una barra.
  render(
    <>
      <style>{"@media (width >= 48rem) { .en-la-barra { display: none } }"}</style>
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem className="en-la-barra">Buscar</MenuItem>
          <MenuItem>Cortar</MenuItem>
          <MenuGroup aria-label="Copias" className="en-la-barra">
            <MenuItem>Duplicar</MenuItem>
          </MenuGroup>
          <MenuItem>Pegar</MenuItem>
          <MenuItem className="en-la-barra">Compartir</MenuItem>
        </MenuContent>
      </Menu>
    </>,
  );
  await recorre([["{ArrowUp}", "Pegar"]]);
  await userEvent.keyboard("{Escape}");
  await recorre([
    ["{ArrowDown}", "Cortar"],
    ["{ArrowDown}", "Pegar"],
    ["{ArrowDown}", "Cortar"],
    ["{ArrowUp}", "Pegar"],
    ["{Home}", "Cortar"],
    ["{End}", "Pegar"],
    ["c", "Cortar"],
  ]);

  await page.viewport(390, 800);
  for (const [tecla, destino] of [["ArrowDown", "Duplicar"], ["End", "Compartir"], ["Home", "Buscar"]] as const) {
    await userEvent.keyboard(`{${tecla}}`);
    await tieneElFoco(destino);
  }
});

describe("Menu abierto con el ratón, con el foco aún en el botón", () => {
  /** Las teclas que se han quedado para el navegador, que con ellas mueve la página. */
  function sueltas(): () => string[] {
    const teclas: KeyboardEvent[] = [];
    const mira = (e: KeyboardEvent) => {
      teclas.push(e);
    };
    window.addEventListener("keydown", mira, { capture: true });
    onTestFinished(() => {
      window.removeEventListener("keydown", mira, { capture: true });
    });
    return () => teclas.filter((e) => !e.defaultPrevented).map((e) => e.key);
  }

  it.each([
    ["{Home}", "Cortar"],
    ["{End}", "Pegar"],
  ])("%s lleva a «%s», y no hace nada más", async (tecla, destino) => {
    const delNavegador = sueltas();
    const alrededor = vi.fn();
    render(
      <Menu onKeyDown={alrededor}>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem className="ig-hidden">Buscar</MenuItem>
          <MenuItem>Cortar</MenuItem>
          <MenuItem>Copiar</MenuItem>
          <MenuItem>Pegar</MenuItem>
          <MenuItem className="ig-hidden">Compartir</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await userEvent.click(boton());
    await screen.findByRole("menu");
    expect(boton()).toHaveFocus();
    await userEvent.keyboard(tecla);
    await tieneElFoco(destino);
    expect(delNavegador()).toEqual([]);
    expect(alrededor).not.toHaveBeenCalled();
  });

  it("cerrado, o con Ctrl, son del navegador", async () => {
    const delNavegador = sueltas();
    render(<MenuCon items="Ana Bea Cris" />);
    boton().focus();
    await userEvent.keyboard("{End}");
    await userEvent.click(boton());
    await screen.findByRole("menu");
    await userEvent.keyboard("{Control>}{End}{/Control}");
    expect(delNavegador()).toEqual(["End", "Control", "End"]);
    expect(boton()).toHaveFocus();
  });
});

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

  // Bea ocupa el puesto de Ana: con el índice aún ahí, la tecla no la movía.
  it.each([
    ["un item", "{ArrowDown}", <MenuItem key="a">Ana</MenuItem>],
    ["un grupo", "b", <MenuGroup key="a"><MenuItem>Ana</MenuItem></MenuGroup>],
  ])("si se va %s con el foco, lo recoge el menú, y %s lleva a Bea", async (_, tecla, seVa) => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <Suelto visible>{seVa}</Suelto>
          <MenuItem>Bea</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await recorre([["{ArrowDown}", "Ana"]]);
    cambianLosSueltos();
    await waitFor(() => {
      expect(screen.getByRole("menu")).toHaveFocus();
    });
    await userEvent.keyboard(tecla);
    await tieneElFoco("Bea");
  });

  it("abierto con el ratón, con el foco en el botón, la letra lleva a su item", async () => {
    render(<MenuCon items="+Xilo Ana Bea Cris" />);
    await userEvent.click(boton());
    await waitFor(() => {
      expect(enPantalla()).toEqual(["Ana", "Bea", "Cris"]);
    });
    cambianLosSueltos();
    expect(boton()).toHaveFocus();
    await userEvent.keyboard("b");
    await tieneElFoco("Bea");
  });
});

describe("Menu: items en grupos", () => {
  const Personas = ({ children }: { children: ReactNode }) => (
    <Menu>
      <MenuTrigger>Abrir</MenuTrigger>
      <MenuContent>
        <MenuGroup>
          <MenuLabel>Equipo</MenuLabel>
          <MenuItem>Ana</MenuItem>
          <MenuItem>Bea</MenuItem>
        </MenuGroup>
        {children}
        <MenuItem>Dani</MenuItem>
      </MenuContent>
    </Menu>
  );
  const invitados = (
    <MenuGroup>
      <MenuLabel>Invitados</MenuLabel>
      <MenuItem>Cris</MenuItem>
    </MenuGroup>
  );

  it("las flechas, Inicio, Fin y la letra pasan de un grupo a otro", async () => {
    render(<Personas>{invitados}</Personas>);
    await recorre([
      ["{ArrowDown}", "Ana"],
      ["{ArrowDown}", "Bea"],
      ["{ArrowDown}", "Cris"],
      ["{ArrowDown}", "Dani"],
      ["{ArrowDown}", "Ana"],
      ["{End}", "Dani"],
      ["{ArrowUp}", "Cris"],
      ["{Home}", "Ana"],
      ["c", "Cris"],
    ]);
  });

  it.each([
    ["aparece", false, "Cris"],
    ["se va", true, "Dani"],
  ])("si un grupo %s con el menú abierto, la flecha sigue el orden de la página", async (_, visible, destino) => {
    render(<Personas><Suelto visible={visible}>{invitados}</Suelto></Personas>);
    await recorre([["{ArrowDown}", "Ana"], ["b", "Bea"]]);
    cambianLosSueltos();
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco(destino);
  });

  describe("un grupo con dos etiquetas se llama como la que se ve", () => {
    const pinta = (css: string) => {
      render(
        <>
          <style>{css}</style>
          <input type="checkbox" />
          <Menu defaultOpen>
            <MenuTrigger>Abrir</MenuTrigger>
            <MenuContent>
              <MenuGroup>
                <MenuLabel className="larga">Ordenar los pedidos por</MenuLabel>
                <MenuLabel className="corta">Orden</MenuLabel>
                <MenuItem>Fecha</MenuItem>
              </MenuGroup>
            </MenuContent>
          </Menu>
        </>,
      );
    };
    const grupo = async (nombre: string) => {
      await waitFor(() => {
        expect(screen.getByRole("group")).toHaveAccessibleName(nombre);
      });
    };

    it.each(["display: none", "visibility: hidden"])("también si cambia con el ancho: `%s`", async (esconde) => {
      pinta(`@media (width >= 40rem) { .corta { ${esconde} } } @media (width < 40rem) { .larga { ${esconde} } }`);
      await grupo("Ordenar los pedidos por");
      await page.viewport(400, 800);
      await grupo("Orden");
      await page.viewport(1280, 800);
      await grupo("Ordenar los pedidos por");
    });

    it.each(["display: none", "visibility: hidden"])("o con algo de fuera, que no avisa: `%s`", async (esconde) => {
      // Sin transiciones, que avisarían al acabar.
      pinta(`body:has(:checked) .larga, body:not(:has(:checked)) .corta { ${esconde} } * { transition: none !important }`);
      await grupo("Ordenar los pedidos por");
      // Ni el propio menú, al acabar de abrirse.
      await quieto();
      screen.getByRole<HTMLInputElement>("checkbox").checked = true;
      await grupo("Orden");
    });

    it("si no se ve ninguna, como la primera", async () => {
      pinta(".larga, .corta { display: none }");
      await grupo("Ordenar los pedidos por");
    });
  });
});

// APG: Tab y Shift+Tab sacan el foco del menú y lo cierran.
describe("Menu: salir con Tab", () => {
  function Entre(props: Omit<MenuProps, "children">) {
    return (
      <>
        <button>Antes</button>
        <Menu {...props}>
          <MenuTrigger>Abrir</MenuTrigger>
          <MenuContent>
            <MenuItem>Ana</MenuItem>
            <MenuItem>Bea</MenuItem>
          </MenuContent>
        </Menu>
        <button>Después</button>
      </>
    );
  }

  const atras = () => userEvent.tab({ shift: true });
  const seCierra = () =>
    waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

  it("Shift+Tab desde un item cierra el menú y deja el foco en el botón", async () => {
    render(<Entre />);
    await abreYBajaHasta("Bea");
    await atras();
    await seCierra();
    expect(boton()).toHaveFocus();
    await atras();
    expect(screen.getByRole("button", { name: "Antes" })).toHaveFocus();
  });

  it("también desde el propio menú, que tiene el foco cuando el puntero sale de los items", async () => {
    render(<Entre />);
    await userEvent.click(boton());
    await screen.findByRole("menu");
    await userEvent.hover(item("Ana"));
    await userEvent.hover(document.body);
    await waitFor(() => {
      expect(screen.getByRole("menu")).toHaveFocus();
    });
    await atras();
    await seCierra();
    expect(boton()).toHaveFocus();
  });

  it("dentro de un Dialog y con `asChild`, cierra el menú y no el diálogo", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-label="Ficha">
          <Menu>
            <MenuTrigger asChild>
              <Button>Abrir</Button>
            </MenuTrigger>
            <MenuContent>
              <MenuItem>Ana</MenuItem>
            </MenuContent>
          </Menu>
        </DialogContent>
      </Dialog>,
    );
    await abreYBajaHasta("Ana");
    await atras();
    await seCierra();
    expect(boton()).toHaveFocus();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("con un padre que no lo cierra, el foco sale igual al botón", async () => {
    const onOpenChange = vi.fn();
    render(<Entre open onOpenChange={onOpenChange} />);
    await screen.findByRole("menu");
    await userEvent.click(item("Bea"));
    onOpenChange.mockClear();
    await atras();
    expect(boton()).toHaveFocus();
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  const evita = { onKeyDown: (e: { preventDefault(): void }) => { e.preventDefault(); } };
  it.each([
    ["MenuItem", <MenuContent key="c"><MenuItem {...evita}>Ana</MenuItem></MenuContent>],
    ["MenuContent", <MenuContent key="c" {...evita}><MenuItem>Ana</MenuItem></MenuContent>],
  ])("un `preventDefault()` en el onKeyDown de %s manda", async (_, contenido) => {
    render(<Menu><MenuTrigger>Abrir</MenuTrigger>{contenido}</Menu>);
    boton().focus();
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco("Ana");
    await atras();
    expect(item("Ana")).toHaveFocus();
  });

  it("en un diálogo que vive dentro del menú, Shift+Tab es del diálogo", async () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>Ana</MenuItem>
          <Dialog defaultOpen>
            <DialogContent aria-label="Confirmar">
              <button>No</button>
              <button>Sí</button>
            </DialogContent>
          </Dialog>
        </MenuContent>
      </Menu>,
    );
    (await screen.findByRole("button", { name: "Sí" })).focus();
    await atras();
    expect(screen.getByRole("button", { name: "No" })).toHaveFocus();
  });

  it.each([
    ["Tab", false, "Después"],
    ["Shift+Tab", true, "Antes"],
  ])("abierto con el ratón, %s va del botón al control de al lado y lo cierra", async (_, shift, destino) => {
    render(<Entre />);
    await userEvent.click(boton());
    await screen.findByRole("menu");
    await userEvent.tab({ shift });
    await seCierra();
    expect(screen.getByRole("button", { name: destino })).toHaveFocus();
  });

  it("Tab lleva al siguiente control y lo cierra", async () => {
    render(<Entre />);
    await abreYBajaHasta("Ana");
    await userEvent.tab();
    await seCierra();
    expect(screen.getByRole("button", { name: "Después" })).toHaveFocus();
  });
});

const DONDE: [string, (menu: ReactNode) => ReactNode][] = [
  ["en la página", (menu) => menu],
  ["en un Dialog", (menu) => (
    <Dialog defaultOpen><DialogContent aria-label="Ficha">{menu}</DialogContent></Dialog>
  )],
];

it.each(DONDE)("%s, lo que no cabe en la ventana salta de línea o se desplaza por dentro", async (_, donde) => {
  await page.viewport(320, 400);
  const correo = "nombre.apellido.apellido@departamento.empresa.example.com";
  const items = Array.from({ length: 40 }, (_, i) => `n${String(i + 1)}`);
  render(donde(<MenuCon items={[correo, ...items].join(" ")} />));
  await recorre([["{ArrowDown}", correo], ["{End}", "n40"]]);
  const menu = screen.getByRole("menu");
  const { top, right, bottom } = menu.getBoundingClientRect();
  expect(top).toBeGreaterThan(boton().getBoundingClientRect().bottom);
  expect(bottom).toBeLessThan(400);
  expect(right).toBeLessThan(document.documentElement.clientWidth);
  expect(menu.scrollWidth).toBe(menu.clientWidth);
  expect(item("n40").getBoundingClientRect().bottom).toBeLessThan(bottom);
});

it.each(DONDE)("%s, cabe en un móvil con la letra muy grande", async (_, donde) => {
  await page.viewport(360, 740);
  await letraDelNavegador(32);
  render(donde(<MenuCon items="Ver" />));
  await userEvent.click(boton());
  await waitFor(() => {
    const { left, top, right } = screen.getByRole("menu").getBoundingClientRect();
    expect(top).toBeGreaterThan(boton().getBoundingClientRect().bottom);
    expect(left).toBeGreaterThan(0);
    expect(right).toBeLessThan(document.documentElement.clientWidth);
  });
});

it("abierto desde una Navbar fija, se ve por encima de ella", async () => {
  render(
    <Navbar position="sticky">
      <NavbarActions>
        <Menu defaultOpen>
          <MenuTrigger>Abrir</MenuTrigger>
          <MenuContent>
            <MenuItem>Perfil</MenuItem>
          </MenuContent>
        </Menu>
      </NavbarActions>
    </Navbar>,
  );
  const menu = await screen.findByRole("menu");
  await waitFor(() => {
    const { left, top } = menu.getBoundingClientRect();
    expect(top).toBeGreaterThan(boton().getBoundingClientRect().bottom);
    expect(menu).toContainElement(document.elementFromPoint(left + 20, top + 2) as HTMLElement);
  });
  expect(menu.getBoundingClientRect().top).toBeLessThan(screen.getByRole("banner").getBoundingClientRect().bottom);
});

describe("Menu: React toca su botón con el menú abierto", () => {
  const cambia = vi.fn();
  const menu = (botones: ReactNode, defaultOpen = false) => (
    <Menu defaultOpen={defaultOpen} onOpenChange={cambia}>
      {botones}
      <MenuContent><MenuItem>Editar</MenuItem></MenuContent>
    </Menu>
  );

  beforeEach(() => {
    cambia.mockClear();
  });

  it("si lo quita, se cierra", async () => {
    render(menu(<Suelto visible><MenuTrigger>Abrir</MenuTrigger></Suelto>));
    await userEvent.click(boton());
    await screen.findByRole("menu");
    cambianLosSueltos();
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(cambia.mock.calls).toEqual([[true], [false]]);
  });

  it("si lo quita con el menú cerrado, no avisa", () => {
    render(menu(<Suelto visible><MenuTrigger>Abrir</MenuTrigger></Suelto>));
    cambianLosSueltos();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(cambia).not.toHaveBeenCalled();
  });

  it("si pone otro en su lugar, sigue abierto y va a su lado", async () => {
    render(
      menu(
        <>
          <Suelto visible><MenuTrigger>Abrir</MenuTrigger></Suelto>
          <Suelto visible={false}><MenuTrigger style={{ marginInlineStart: 90 }}>Más</MenuTrigger></Suelto>
        </>,
      ),
    );
    await userEvent.click(boton());
    await screen.findByRole("menu");
    cambianLosSueltos();
    await expect.poll(() => screen.getByRole("menu").getBoundingClientRect().left).toBe(90);
    expect(cambia.mock.calls).toEqual([[true]]);
  });

  it("si aún no lo ha puesto, lo espera abierto", async () => {
    render(menu(<Suelto visible={false}><MenuTrigger>Abrir</MenuTrigger></Suelto>, true));
    cambianLosSueltos();
    await waitFor(() => {
      expect(item("Editar")).toBeVisible();
    });
    expect(cambia).not.toHaveBeenCalled();
  });

  it("si lo esconde un momento con todo lo demás, al volver sigue abierto", async () => {
    const app = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>{menu(<MenuTrigger>Abrir</MenuTrigger>, true)}</Activity>
    );
    const { rerender } = render(app("visible"));
    await screen.findByRole("menu");
    rerender(app("hidden"));
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    rerender(app("visible"));
    await waitFor(() => {
      expect(item("Editar")).toBeVisible();
    });
    expect(cambia).not.toHaveBeenCalled();
  });
});

// Lo que solo sale en un móvil se esconde al girarlo.
describe("Menu: tu CSS esconde algo con el menú abierto", () => {
  const alGirar = (css: string) => `@media (width >= 48rem) { .en-el-movil { ${css} } }`;

  beforeEach(async () => {
    await page.viewport(390, 800);
  });

  const enOtro = (menu: ReactNode) => (
    <Menu defaultOpen><MenuTrigger>Fuera</MenuTrigger><MenuContent>{menu}</MenuContent></Menu>
  );

  it.each([
    ["con «display: none»", "display: none", (menu: ReactNode) => menu],
    ["con «visibility: hidden»", "visibility: hidden", (menu: ReactNode) => menu],
    ["en un menú dentro de otro", "display: none", enOtro],
  ])("si es el item que tiene el foco, %s, lo recoge el menú y las flechas siguen", async (_, css, donde) => {
    render(
      <>
        <style>{alGirar(css)}</style>
        {donde(
          <Menu>
            <MenuTrigger>Abrir</MenuTrigger>
            <MenuContent>
              <MenuItem className="en-el-movil">Buscar</MenuItem>
              <MenuItem>Cortar</MenuItem>
            </MenuContent>
          </Menu>,
        )}
      </>,
    );
    await recorre([["{ArrowDown}", "Buscar"]]);
    await page.viewport(1280, 800);
    await waitFor(() => {
      expect(screen.getByRole("menu", { name: "Abrir" })).toHaveFocus();
    });
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco("Cortar");
  });

  it("si un item se esconde al llevar el foco a un campo, se lo queda el campo", async () => {
    render(
      <>
        <input aria-label="Nombre" />
        <Menu>
          <MenuTrigger>Abrir</MenuTrigger>
          <MenuContent>
            <MenuItem
              onClick={(e) => {
                e.currentTarget.style.display = "none";
                screen.getByRole("textbox").focus();
              }}
            >
              Renombrar
            </MenuItem>
          </MenuContent>
        </Menu>
      </>,
    );
    await recorre([["{ArrowDown}", "Renombrar"]]);
    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  // Sin sitio al que arrimarse, se iba a la esquina de la página. Invisible, seguía ahí solo.
  describe.each(["display: none", "visibility: hidden", "visibility: hidden; transition: visibility 0.2s"])("con «%s»", (css) => {
    it.each([
      ["su botón", { className: "en-el-movil" }, {}],
      ["lo que envuelve a su botón", {}, { className: "en-el-movil" }],
    ])("si es %s, se cierra", async (_, suyo, deFuera) => {
      const cambia = vi.fn();
      render(
        <div {...deFuera}>
          <style>{alGirar(css)}</style>
          <Menu onOpenChange={cambia}>
            <MenuTrigger {...suyo}>Abrir</MenuTrigger>
            <MenuContent><MenuItem>Editar</MenuItem></MenuContent>
          </Menu>
        </div>,
      );
      await userEvent.click(boton());
      await screen.findByRole("menu");
      await page.viewport(1280, 800);
      await waitFor(() => {
        expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      });
      expect(cambia.mock.calls).toEqual([[true], [false]]);
    });
  });

  it("si es su botón y lo esconde tu app al enterarse, se cierra", async () => {
    function Barra() {
      const [ancha, setAncha] = useState(false);
      useEffect(() => {
        const consulta = matchMedia("(width >= 48rem)");
        const cambia = () => { setAncha(consulta.matches); };
        consulta.addEventListener("change", cambia);
        return () => { consulta.removeEventListener("change", cambia); };
      }, []);
      return <div className={ancha ? "ig-invisible" : undefined}><MenuCon items="Editar" /></div>;
    }
    render(<Barra />);
    await userEvent.click(boton());
    await screen.findByRole("menu");
    await page.viewport(1280, 800);
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
  });

  it("si lo llevas tú y no lo cierras, se te pide una sola vez", async () => {
    const cambia = vi.fn();
    render(
      <>
        <style>{alGirar("visibility: hidden")}</style>
        <Menu open onOpenChange={cambia}>
          <MenuTrigger className="en-el-movil">Abrir</MenuTrigger>
          <MenuContent><MenuItem>Editar</MenuItem></MenuContent>
        </Menu>
      </>,
    );
    await screen.findByRole("menu");
    await page.viewport(1280, 800);
    await waitFor(() => {
      expect(cambia).toHaveBeenCalledWith(false);
    });
    await page.viewport(1200, 800);
    await quieto();
    await quieto();
    expect(cambia).toHaveBeenCalledOnce();
  });

  it.each([
    ["sin que cambiara la ventana", []],
    ["con la ventana cambiada dos veces", [400, 410]],
  ])("si es su botón y ya lo habías cerrado, %s, no avisa", async (_, anchos) => {
    const cambia = vi.fn();
    render(
      <>
        <style>{alGirar("visibility: hidden")}</style>
        <Menu onOpenChange={cambia}>
          <MenuTrigger className="en-el-movil">Abrir</MenuTrigger>
          <MenuContent><MenuItem>Editar</MenuItem></MenuContent>
        </Menu>
      </>,
    );
    const suyo = boton();
    await userEvent.click(suyo);
    await screen.findByRole("menu");
    for (const ancho of anchos) {
      await page.viewport(ancho, 800);
      await quieto();
    }
    await userEvent.keyboard("{Escape}");
    await page.viewport(1280, 800);
    await waitFor(() => {
      expect(suyo).not.toBeVisible();
    });
    await quieto();
    await quieto();
    expect(cambia.mock.calls).toEqual([[true], [false]]);
  });

  it.each(["", "transition: visibility 0.1s"])("si su botón solo se ve con el puntero en su fila («%s»), sigue abierto", async (css) => {
    onTestFinished(() => { window.scrollTo(0, 0); });
    render(
      <>
        <style>{`.fila button { ${css} } .fila:not(:hover) button { visibility: hidden }`}</style>
        <div className="fila" style={{ paddingBlock: 40 }}>Acta <MenuCon items="Editar Borrar" /></div>
        <div style={{ height: 2000 }} />
      </>,
    );
    const suyo = document.querySelector(".fila button")!;
    await userEvent.hover(screen.getByText("Acta"));
    await userEvent.click(suyo);
    await userEvent.hover(await screen.findByRole("menuitem", { name: "Borrar" }));
    await waitFor(() => {
      expect(suyo).not.toBeVisible();
    });
    // Al desplazar la página se vuelve a colocar.
    window.scrollTo(0, 10);
    await quieto();
    await quieto();
    expect(window.scrollY).toBe(10);
    expect(suyo).not.toBeVisible();
    expect(item("Borrar")).toBeVisible();
  });
});

describe("Menu: el nodo del que cuelga es un `<div>` más de `body`", () => {
  // Contaba en el `gap`, y con esa regla mediría lo que la ventana.
  it("abrirlo no mueve ni tapa lo demás", async () => {
    render(
      <>
        <style>{`
          body { display: grid; gap: 80px; align-content: center }
          body > div { min-height: 100vh; background: white }
        `}</style>
        <MenuCon items="Editar" />
      </>,
    );
    const antes = boton().getBoundingClientRect();
    await userEvent.click(boton());
    await screen.findByRole("menu");
    expect(boton().getBoundingClientRect().top).toBe(antes.top);
    expect(document.elementFromPoint(antes.left + 1, antes.top + antes.height / 2)).toBe(boton());
  });

  it("un lector de pantalla lo lee detrás de su botón, y no al final de la página", async () => {
    render(<><MenuCon items="Editar" /><button>Después</button></>);
    await userEvent.click(boton());
    const orden = async () =>
      (await arbolDe(document.body)).flatMap((nodo) => /^(?:button|menu) "[^"]*"/.exec(nodo) ?? []);
    await expect.poll(orden).toEqual(['button "Abrir"', 'menu "Abrir"', 'button "Después"']);
  });
});

// Colgado de `body`, el menú queda detrás del diálogo; y sin subir a la capa de arriba, el
// diálogo lo recorta.
describe("Menu: dentro de un Dialog más pequeño que él", () => {
  const OCHO = ["Ver", "Editar", "Duplicar", "Mover", "Compartir", "Descargar", "Archivar", "Borrar"];

  // A media aparición: si no, la mitad de las veces ya habría terminado.
  const aMedias = ".ig-dialog { animation-play-state: paused !important; animation-delay: -100ms !important }";

  const ficha = (elegir: () => void, abiertos: boolean) => (
    <Dialog defaultOpen={abiertos}>
      <DialogTrigger>Ficha</DialogTrigger>
      <DialogContent size="sm" aria-label="Ficha">
        <DialogBody>
          <Menu defaultOpen={abiertos}>
            <MenuTrigger>Abrir</MenuTrigger>
            <MenuContent>
              {OCHO.map((n) => <MenuItem key={n} onClick={elegir}>{n}</MenuItem>)}
            </MenuContent>
          </Menu>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );

  const seTocan = () =>
    screen.getAllByRole("menuitem").filter((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return document.elementFromPoint(left + width / 2, top + height / 2) === el;
    });

  it.each([
    ["abiertos los dos de entrada", true, false],
    ["abierto con el botón, en un diálogo dentro de otro", false, true],
  ])("%s, todos sus items se pueden tocar", async (_, abiertos, dentroDeOtro) => {
    const elegir = vi.fn();
    render(
      <>
        <style>{aMedias}</style>
        {dentroDeOtro ? (
          <Dialog defaultOpen>
            <DialogContent aria-label="Lista">{ficha(elegir, abiertos)}</DialogContent>
          </Dialog>
        ) : (
          ficha(elegir, abiertos)
        )}
      </>,
    );
    if (!abiertos) {
      await userEvent.click(screen.getByRole("button", { name: "Ficha" }));
      await userEvent.click(boton());
    }
    await waitFor(() => {
      expect(seTocan()).toHaveLength(8);
    });
    await userEvent.click(item("Borrar"));
    expect(elegir).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Ficha" })).toBeInTheDocument();
  });
});

describe("Menu: al elegir, el foco no se pierde", () => {
  /** Lo que hace `autoFocus`. */
  const enfocar = (campo: HTMLInputElement | null) => campo?.focus();

  function Archivo() {
    const [borrar, setBorrar] = useState(false);
    const [renombrar, setRenombrar] = useState(false);
    return (
      <>
        {renombrar && <input ref={enfocar} aria-label="Nombre" />}
        <Menu>
          <MenuTrigger>Abrir</MenuTrigger>
          <MenuContent>
            <MenuItem onClick={() => { setRenombrar(true); }}>Renombrar</MenuItem>
            <MenuItem onClick={() => { setBorrar(true); }}>Borrar</MenuItem>
          </MenuContent>
        </Menu>
        <Dialog open={borrar} onOpenChange={setBorrar}>
          <DialogContent aria-label="¿Borrarlo?">
            <DialogClose />
          </DialogContent>
        </Dialog>
      </>
    );
  }

  it.each([
    ["ratón", async () => {
      await userEvent.click(boton());
      await userEvent.click(item("Borrar"));
    }],
    ["teclado", async () => {
      boton().focus();
      await userEvent.keyboard("{ArrowUp}");
      await waitFor(() => { expect(item("Borrar")).toHaveFocus(); });
      await userEvent.keyboard("{Enter}");
    }],
  ])("al cerrar el Dialog que ha abierto, vuelve al botón del menú (con %s)", async (_, elegir) => {
    render(<Archivo />);
    await elegir();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cerrar" })).toHaveFocus();
    });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(boton()).toHaveFocus();
  });

  it("si monta un campo que se enfoca solo, se lo queda", async () => {
    render(<Archivo />);
    await userEvent.click(boton());
    await userEvent.click(item("Renombrar"));
    // FUI lo devolvía en un microtask.
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });
});

describe("MenuItem con asChild", () => {
  const ir = vi.fn();
  afterEach(() => {
    ir.mockClear();
  });

  /** Como el `Link` de un router: cambia de página sin cargarla. */
  function Link({
    to,
    onClick,
    children,
    ...rest
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
    return (
      <a
        {...rest}
        href={to}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          e.preventDefault();
          ir(to);
        }}
      >
        {children}
      </a>
    );
  }

  const elegir: [string, () => Promise<void>][] = [
    ["el ratón", () => userEvent.click(item("Ajustes"), { force: true })],
    ["Enter", () => userEvent.keyboard("{Enter}")],
    ["Espacio", () => userEvent.keyboard(" ")],
  ];

  async function abreCon(ajustes: ReactElement) {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>{ajustes}</MenuContent>
      </Menu>,
    );
    boton().focus();
    await userEvent.keyboard("{ArrowDown}");
    await tieneElFoco("Ajustes");
  }

  it.each(elegir)("con %s se sigue el enlace del router, y el menú se cierra", async (_, elige) => {
    await abreCon(
      <MenuItem asChild className="mia">
        <Link to="/ajustes" className="suya">Ajustes</Link>
      </MenuItem>,
    );
    expect(item("Ajustes")).toHaveClass("ig-menu-item mia suya", { exact: true });
    await elige();
    expect(ir).toHaveBeenCalledExactlyOnceWith("/ajustes");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(boton()).toHaveFocus();
  });

  it.each(elegir)("deshabilitado, con %s no pasa nada", async (_, elige) => {
    await abreCon(
      <MenuItem asChild disabled>
        <Link to="/ajustes" onClick={ir}>Ajustes</Link>
      </MenuItem>,
    );
    await elige();
    expect(ir).not.toHaveBeenCalled();
    expect(item("Ajustes")).toHaveFocus();
  });

  // El navegador pulsa el botón con las dos teclas, y el `<div>` con ninguna.
  describe.each([
    ["un botón", <button key="b">Ajustes</button>],
    ["un `<div>`", <div key="d">Ajustes</div>],
  ])("%s propio", (_, propio) => {
    it.each(elegir)("con %s se elige una sola vez, y el menú se cierra", async (_, elige) => {
      await abreCon(
        <MenuItem asChild onClick={ir}>
          {propio}
        </MenuItem>,
      );
      await elige();
      expect(ir).toHaveBeenCalledOnce();
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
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

  afterEach(async () => {
    reset.disabled = false;
    await emula();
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
    await recorre([
      ["{ArrowDown}", "Ana"],
      ["{ArrowDown}", "Bea"],
      ["{ArrowDown}", "Cris"],
      ["{ArrowDown}", "Ana"],
      ["{End}", "Cris"],
      ["{Home}", "Ana"],
      ["{ArrowUp}", "Cris"],
      ["a", "Ana"],
    ]);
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
    await waitFor(() => {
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
    await waitFor(() => {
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
            <MenuItem key={`${forma} danger`} {...props} variant="danger">{forma}</MenuItem>,
            <MenuItem key={`${forma} checked`} {...props} checked>{forma}</MenuItem>,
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
      expect.soft(enReposo, el.outerHTML).toMatchObject({ opacity: "0.65", cursor: "not-allowed" });
      await userEvent.hover(el);
      expect.soft(aspecto(el), el.outerHTML).toEqual(enReposo);
    }
    // Tampoco se encoge mientras se pulsa, como hace el reset con los botones.
    const [transform] = await Promise.all([
      waitFor(() => {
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
    expect(webkitTextFillColor).toMatch(/ \/ 0\.65\)$/);
    // Y una sola vez: el <kbd> no hereda además el texto a medias del item.
    const kbd = getComputedStyle(screen.getByText("Supr"));
    expect(kbd.opacity).toBe("0.65");
    expect(kbd.webkitTextFillColor).toBe(kbd.color);
  });

  it.each(["dark", "light"])("con colores forzados (paleta %s) van en GrayText y se leen, también con el foco", async (paleta) => {
    await emula({ "forced-colors": "active", "prefers-color-scheme": paleta });
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem disabled>
            Borrar <kbd>Supr</kbd>
          </MenuItem>
          <MenuItem disabled variant="danger" href="#x">Vaciar</MenuItem>
          <MenuItem disabled checked>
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
      items.map((el) => getComputedStyle(el)[el.matches(".ig-menu-item-checked") ? "backgroundColor" : "color"]),
    ).toEqual(items.map(() => delSistema("GrayText")));
    for (const el of document.querySelectorAll(".ig-menu-item, .ig-menu-item *")) {
      const { opacity, color, webkitTextFillColor } = getComputedStyle(el);
      expect.soft(opacity, el.outerHTML).toBe("1");
      expect.soft(webkitTextFillColor, el.outerHTML).toBe(color);
      expect.soft(contrasteDelTexto(el), el.outerHTML).toBeGreaterThan(4.5);
    }
  });
});

it("en una fila, su botón no se encoge por lo que tiene al lado", () => {
  render(
    <div style={{ display: "flex", width: 500 }}>
      <input className="ig-input" aria-label="Buscar" />
      <Button>Más acciones</Button>
      <Menu>
        <MenuTrigger>Más acciones</MenuTrigger>
      </Menu>
      <Menu>
        <MenuTrigger asChild>
          <Button>Más acciones</Button>
        </MenuTrigger>
      </Menu>
    </div>,
  );
  const [suelto, ...enMenu] = screen.getAllByRole("button").map((boton) => boton.offsetWidth);
  expect(enMenu).toEqual([suelto, suelto]);
});
