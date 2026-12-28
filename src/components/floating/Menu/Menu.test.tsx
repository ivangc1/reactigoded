import { describe, it, expect, vi } from "vitest";
import { allowIncidentalConsoleError } from "@/test-utils/allowIncidentalConsoleError";
import { createRef, StrictMode, useState, type ComponentProps, type ReactNode } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Dialog, DialogContent } from "@/components/Dialog";
import { perezoso } from "@/test/perezoso";
import { Menu } from "./Menu";
import { MenuTrigger } from "./MenuTrigger";
import { MenuContent } from "./MenuContent";
import { MenuItem, type MenuItemProps } from "./MenuItem";
import { MenuDivider } from "./MenuDivider";
import { MenuLabel } from "./MenuLabel";
import { MenuGroup, type MenuGroupProps } from "./MenuGroup";
import { useMenu } from "./MenuContext";

// Floating UI coloca lo que flota después de pintar, fuera de `act`, y aquí la posición
// no se mira. Cualquier otro `console.error` falla.
allowIncidentalConsoleError(
  /An update to .* inside a test was not wrapped in act/,
);

describe("Menu — uncontrolled", () => {
  it.each([
    [undefined, "bottom", "start"],
    ["top-end", "top", "end"],
    ["right", "right", "center"],
  ] as const)("con placement %s sale en %s, alineado en %s", (placement, side, align) => {
    render(
      <Menu defaultOpen placement={placement}>
        <MenuTrigger>x</MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const content = screen.getByRole("menu");
    expect(content).toHaveAttribute("data-side", side);
    expect(content).toHaveAttribute("data-align", align);
    expect(content).toHaveAttribute("data-state", "open");
  });

  it("trigger toggleea y MenuContent se monta/desmonta + aria-expanded", () => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: /abrir/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("click fuera cierra el menu (MenuContent desmontado)", () => {
    render(
      <div>
        <Menu defaultOpen>
          <MenuTrigger>Abrir</MenuTrigger>
          <MenuContent>
            <MenuItem>Uno</MenuItem>
          </MenuContent>
        </Menu>
        <button>Fuera</button>
      </div>,
    );
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole("button", { name: /fuera/i }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("ESC cierra el menu y devuelve foco al trigger", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: /abrir/i });
    trigger.focus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("activar un item cierra el menu (closeOnSelect=true por defecto)", () => {
    const onClick = vi.fn();
    render(
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={onClick}>Editar</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: /abrir/i });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("menuitem", { name: /editar/i }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("closeOnSelect=false mantiene el menu abierto al activar item", () => {
    render(
      <Menu defaultOpen closeOnSelect={false}>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: /abrir/i });
    fireEvent.click(screen.getByRole("menuitem", { name: /uno/i }));
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });
});

describe("Menu — controlled", () => {
  it("respeta open/onOpenChange y no muta solo", () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => { setOpen(true); }}>Externo</button>
          <Menu open={open} onOpenChange={setOpen}>
            <MenuTrigger>Abrir</MenuTrigger>
            <MenuContent>
              <MenuItem>Uno</MenuItem>
            </MenuContent>
          </Menu>
        </>
      );
    }
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: /abrir/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: /externo/i }));
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("dispara onOpenChange al togglear desde el trigger", () => {
    const onOpenChange = vi.fn();
    render(
      <Menu open={false} onOpenChange={onOpenChange}>
        <MenuTrigger>x</MenuTrigger>
      </Menu>,
    );
    fireEvent.click(screen.getByRole("button", { name: /x/i }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});

describe("Menu — keyboard", () => {
  // happy-dom no siempre dice bien quién tiene el foco: se mira a quién se le pide. El de
  // verdad se prueba en `Menu.trusted.test.tsx`.
  it("ArrowDown en trigger abre y FUI invoca .focus() en primer item", async () => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
          <MenuItem>Dos</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: /abrir/i });
    const focusSpy = vi.spyOn(HTMLElement.prototype, "focus");
    trigger.focus();
    focusSpy.mockClear();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await waitFor(() => {
      const focusedFirst = focusSpy.mock.contexts.some((el) => {
        const node = el as HTMLElement;
        return (
          node.getAttribute("role") === "menuitem" &&
          node.textContent === "Uno"
        );
      });
      expect(focusedFirst).toBe(true);
    });
    focusSpy.mockRestore();
  });

  it("ArrowUp en trigger abre y FUI invoca .focus() en último item", async () => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
          <MenuItem>Dos</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: /abrir/i });
    const focusSpy = vi.spyOn(HTMLElement.prototype, "focus");
    trigger.focus();
    focusSpy.mockClear();
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    await waitFor(() => {
      const focusedLast = focusSpy.mock.contexts.some((el) => {
        const node = el as HTMLElement;
        return (
          node.getAttribute("role") === "menuitem" &&
          node.textContent === "Dos"
        );
      });
      expect(focusedLast).toBe(true);
    });
    focusSpy.mockRestore();
  });

  it("ArrowDown/ArrowUp en items hace ciclo y Home/End van a extremos", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>A</MenuItem>
          <MenuItem>B</MenuItem>
          <MenuItem>C</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const a = screen.getByRole("menuitem", { name: "A" });
    const b = screen.getByRole("menuitem", { name: "B" });
    const c = screen.getByRole("menuitem", { name: "C" });

    a.focus();
    fireEvent.keyDown(a, { key: "ArrowDown" });
    expect(b).toHaveFocus();

    fireEvent.keyDown(b, { key: "End" });
    expect(c).toHaveFocus();

    fireEvent.keyDown(c, { key: "ArrowDown" });
    expect(a).toHaveFocus();

    fireEvent.keyDown(a, { key: "ArrowUp" });
    expect(c).toHaveFocus();

    fireEvent.keyDown(c, { key: "Home" });
    expect(a).toHaveFocus();
  });

  it("las flechas pasan por los items deshabilitados (APG: se enfocan, no se activan)", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem>A</MenuItem>
          <MenuItem disabled>B</MenuItem>
          <MenuItem>C</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const a = screen.getByRole("menuitem", { name: "A" });
    a.focus();
    fireEvent.keyDown(a, { key: "ArrowDown" });
    expect(screen.getByRole("menuitem", { name: "B" })).toHaveFocus();
  });

  it("ArrowDown desde trigger enfoca el primer item aunque esté deshabilitado (anchor)", async () => {
    render(
      <Menu>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem href="#a" aria-disabled="true">
            Bloqueado
          </MenuItem>
          <MenuItem href="#b">Activo</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: /abrir/i });
    const focusSpy = vi.spyOn(HTMLElement.prototype, "focus");
    trigger.focus();
    focusSpy.mockClear();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    await waitFor(() => {
      const focusedBlocked = focusSpy.mock.contexts.some((el) => {
        const node = el as HTMLElement;
        return (
          node.getAttribute("role") === "menuitem" &&
          node.textContent === "Bloqueado"
        );
      });
      expect(focusedBlocked).toBe(true);
    });
    focusSpy.mockRestore();
  });
});

describe("MenuItem — variantes y href", () => {
  it("el que borra lleva el color, y el elegido, ig-menu-item-checked", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>x</MenuTrigger>
        <MenuContent>
          <MenuItem variant="danger">Del</MenuItem>
          <MenuItem variant="neutral">Edi</MenuItem>
          <MenuItem checked>Sel</MenuItem>
        </MenuContent>
      </Menu>,
    );
    expect(screen.getByRole("menuitem", { name: /del/i })).toHaveClass(
      "ig-tone-danger",
    );
    expect(screen.getByRole("menuitem", { name: /edi/i })).toHaveClass("ig-menu-item", { exact: true });
    expect(
      screen.getByRole("menuitemradio", { name: /sel/i, checked: true }),
    ).toHaveClass("ig-menu-item-checked");
  });

  it("renderiza <a> cuando recibe href", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>x</MenuTrigger>
        <MenuContent>
          <MenuItem href="/perfil">Perfil</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const item = screen.getByRole("menuitem", { name: /perfil/i });
    expect(item.tagName).toBe("A");
    expect(item).toHaveAttribute("href", "/perfil");
  });
});

// Las teclas, el foco y el aspecto se prueban en `Menu.trusted.test.tsx`.
describe("MenuItem deshabilitado", () => {
  const conItem = (props: MenuItemProps) => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>x</MenuTrigger>
        <MenuContent>
          <MenuItem {...props}>Borrar</MenuItem>
        </MenuContent>
      </Menu>,
    );
    return screen.getByRole("menuitem", { name: "Borrar" });
  };

  it.each<[string, MenuItemProps]>([
    ["disabled", { disabled: true }],
    ["aria-disabled", { "aria-disabled": "true" }],
    ["disabled en un enlace", { href: "/borrar", disabled: true }],
    ["aria-disabled en un enlace", { href: "/borrar", "aria-disabled": true }],
  ])("%s: aria-disabled, sin `disabled` nativo ni `href`, y el clic no lo activa", (_, props) => {
    const onClick = vi.fn();
    const item = conItem({ ...props, onClick, onClickCapture: onClick });
    expect(item).toHaveAttribute("aria-disabled", "true");
    expect(item.getAttributeNames()).not.toContain("disabled");
    expect(item.getAttributeNames()).not.toContain("href");
    expect(item.tagName).toBe("href" in props ? "A" : "BUTTON");
    // `false`: alguien ha llamado a `preventDefault()`.
    expect(fireEvent.click(item)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
    expect(item).toBeInTheDocument();
  });

  it.each([
    ["un `<a>`", "a"],
    ["el `Link` de un router", ({ children, ...props }: ComponentProps<"a">) => <a {...props}>{children}</a>],
  ])("asChild con %s deshabilitado: no lo abre ni el botón central del ratón", (_, Link) => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem asChild disabled>
            <Link href="/borrar">Borrar</Link>
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    const item = screen.getByRole("menuitem", { name: "Borrar" });
    expect(item).toHaveAttribute("aria-disabled", "true");
    expect(item).not.toHaveAttribute("href");
    // `false`: el navegador no hace lo suyo, que sería abrirlo en otra pestaña.
    expect(fireEvent(item, new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }))).toBe(false);
  });

  it("disabled={false} no deja rastro y aria-disabled={false} se respeta: los dos se activan", () => {
    const onClick = vi.fn();
    const item = conItem({ disabled: false, onClick });
    expect(item).not.toHaveAttribute("aria-disabled");
    fireEvent.click(item);
    const otro = conItem({ "aria-disabled": false, onClick });
    expect(otro).toHaveAttribute("aria-disabled", "false");
    fireEvent.click(otro);
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe("MenuDivider y MenuLabel", () => {
  it("MenuDivider tiene role=separator y clase", () => {
    const { container } = render(<MenuDivider />);
    const sep = container.querySelector('[role="separator"]');
    expect(sep).toHaveClass("ig-menu-divider");
  });

  it("MenuLabel aplica ig-menu-label", () => {
    render(<MenuLabel data-testid="h">Sección</MenuLabel>);
    expect(screen.getByTestId("h")).toHaveClass("ig-menu-label");
  });

  it("desmontar mientras está abierto limpia listeners globales (pointerdown/keydown)", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");
    const { unmount } = render(
      <Menu defaultOpen>
        <MenuTrigger>x</MenuTrigger>
        <MenuContent>
          <MenuItem>A</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const addedTypes = addSpy.mock.calls.map((c) => c[0]);
    expect(addedTypes).toContain("pointerdown");
    expect(addedTypes).toContain("keydown");
    addSpy.mockClear();
    removeSpy.mockClear();
    unmount();
    const removedTypes = removeSpy.mock.calls.map((c) => c[0]);
    expect(removedTypes).toContain("pointerdown");
    expect(removedTypes).toContain("keydown");
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});

describe("MenuGroup", () => {
  // En StrictMode, que registra cada etiqueta dos veces.
  const abierto = (contenido: ReactNode) => (
    <StrictMode>
      <Menu defaultOpen>
        <MenuTrigger>Ver</MenuTrigger>
        <MenuContent>{contenido}</MenuContent>
      </Menu>
    </StrictMode>
  );
  const grupo = () => screen.getByRole("group");

  it("cada grupo se llama como su MenuLabel, sin escribir ids", () => {
    render(
      abierto(
        <>
          <MenuGroup>
            <MenuLabel>Ordenar por</MenuLabel>
            <MenuItem checked>Fecha</MenuItem>
          </MenuGroup>
          <MenuGroup>
            <MenuLabel>Ver como</MenuLabel>
            <MenuItem checked>Lista</MenuItem>
          </MenuGroup>
        </>,
      ),
    );
    expect(screen.getByRole("group", { name: "Ordenar por" })).toHaveTextContent("Fecha");
    expect(screen.getByRole("group", { name: "Ver como" })).toHaveTextContent("Lista");
  });

  it("si la MenuLabel trae `id`, usa ese", () => {
    render(abierto(<MenuGroup><MenuLabel id="mio">Ordenar por</MenuLabel></MenuGroup>));
    expect(grupo()).toHaveAttribute("aria-labelledby", "mio");
    expect(grupo()).toHaveAccessibleName("Ordenar por");
  });

  it.each<[string, string, MenuGroupProps]>([
    ["aria-label", "Orden", { "aria-label": "Orden" }],
    ["aria-labelledby", "De fuera", { "aria-labelledby": "fuera" }],
    ["aria-labelledby={undefined}", "Ordenar por", { "aria-labelledby": undefined }],
  ])("con %s en el grupo, el nombre es «%s»", (_, nombre, props) => {
    render(
      <>
        <span id="fuera">De fuera</span>
        {abierto(<MenuGroup {...props}><MenuLabel>Ordenar por</MenuLabel></MenuGroup>)}
      </>,
    );
    expect(grupo()).toHaveAccessibleName(nombre);
  });

  it("la etiqueta puede aparecer e irse, y sin ella no hay aria-labelledby", () => {
    const con = (etiqueta: ReactNode) =>
      abierto(<MenuGroup>{etiqueta}<MenuItem>Fecha</MenuItem></MenuGroup>);
    const { rerender } = render(con(null));
    expect(grupo()).not.toHaveAttribute("aria-labelledby");
    rerender(con(<MenuLabel>Ordenar por</MenuLabel>));
    expect(grupo()).toHaveAccessibleName("Ordenar por");
    rerender(con(null));
    expect(grupo()).not.toHaveAttribute("aria-labelledby");
  });

  it("con dos etiquetas gana la primera; si se va, la otra", () => {
    const con = (...nombres: string[]) =>
      abierto(<MenuGroup>{nombres.map((n) => <MenuLabel key={n}>{n}</MenuLabel>)}</MenuGroup>);
    const { rerender } = render(con("Primera", "Segunda"));
    expect(grupo()).toHaveAccessibleName("Primera");
    rerender(con("Segunda"));
    expect(grupo()).toHaveAccessibleName("Segunda");
    rerender(con());
    expect(grupo()).not.toHaveAttribute("aria-labelledby");
  });

  it("una MenuLabel fuera de un grupo sigue sin id", () => {
    render(abierto(<MenuLabel>Suelta</MenuLabel>));
    expect(screen.getByText("Suelta")).not.toHaveAttribute("id");
  });

  it("la etiqueta suelta de un menú que vive en el grupo no da nombre al grupo", () => {
    render(abierto(<MenuGroup>{abierto(<MenuLabel>Formatos</MenuLabel>)}</MenuGroup>));
    expect(screen.getByText("Formatos")).toBeInTheDocument();
    expect(grupo()).not.toHaveAttribute("aria-labelledby");
  });

  it("reenvía ref, className y data-* al elemento", () => {
    const ref = { current: null as HTMLDivElement | null };
    render(<MenuGroup ref={ref} className="mio" data-testid="g" />);
    expect(screen.getByTestId("g")).toBe(ref.current);
    expect(grupo()).toBe(ref.current);
    expect(ref.current).toHaveClass("mio", { exact: true });
  });
});

describe("useMenu fuera de provider", () => {
  it("lanza error útil", () => {
    function Boom() {
      useMenu();
      return null;
    }
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Boom />)).toThrow(/Menu/);
    spy.mockRestore();
  });
});

describe("Menu — className merge", () => {
  it("Menu root, Trigger y Item conservan su clase base con className consumer", () => {
    const { container } = render(
      <Menu className="my-dd extra">
        <MenuTrigger className="my-trigger">Abrir</MenuTrigger>
        <MenuContent className="my-menu">
          <MenuItem className="my-item">Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const root = container.querySelector(".ig-menu");
    expect(root).toHaveClass("ig-menu");
    expect(root).toHaveClass("my-dd");
    expect(root).toHaveClass("extra");

    const trigger = screen.getByRole("button", { name: /abrir/i });
    expect(trigger).toHaveClass("ig-btn", "my-trigger", { exact: true });
  });
});

// A un enlace el navegador le hace el clic de Enter, pero no el del espacio.
describe("MenuItem con href: las teclas que lo eligen", () => {
  it("Space en <a> menuitem activa onClick (sintético)", () => {
    const onClick = vi.fn();
    render(
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem href="/perfil" onClick={onClick}>
            Perfil
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    const item = screen.getByRole("menuitem", { name: /perfil/i });
    item.focus();
    fireEvent.keyDown(item, { key: " " });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("Space en <a> menuitem aria-disabled NO activa onClick", () => {
    const onClick = vi.fn();
    render(
      <Menu defaultOpen>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem href="/perfil" aria-disabled onClick={onClick}>
            Perfil
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    const item = screen.getByRole("menuitem", { name: /perfil/i });
    item.focus();
    fireEvent.keyDown(item, { key: " " });
    expect(onClick).not.toHaveBeenCalled();
  });

  it("mantener pulsado el espacio lo elige una sola vez", () => {
    const onClick = vi.fn();
    render(
      <Menu defaultOpen closeOnSelect={false}>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem href="/perfil" onClick={onClick}>
            Perfil
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    const item = screen.getByRole("menuitem", { name: /perfil/i });
    item.focus();
    fireEvent.keyDown(item, { key: " ", repeat: false });
    for (let i = 0; i < 5; i++) {
      fireEvent.keyDown(item, { key: " ", repeat: true });
    }
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("Enter lo elige una sola vez", () => {
    const onClick = vi.fn();
    render(
      <Menu defaultOpen closeOnSelect={false}>
        <MenuTrigger>Abrir</MenuTrigger>
        <MenuContent>
          <MenuItem href="/perfil" onClick={onClick}>
            Perfil
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    const item = screen.getByRole("menuitem", { name: /perfil/i });
    item.focus();
    // El clic que hace el navegador con Enter, aquí a mano.
    fireEvent.keyDown(item, { key: "Enter" });
    fireEvent.click(item);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("MenuContent", () => {
  it.each<[donde: string, en: (dentro: ReactNode) => ReactNode]>([
    ["en la página", (dentro) => dentro],
    [
      "en un Dialog",
      (dentro) => (
        <Dialog defaultOpen>
          <DialogContent aria-label="Ajustes">{dentro}</DialogContent>
        </Dialog>
      ),
    ],
  ])("%s, con `container` se monta ahí", (_, en) => {
    const root = createRef<HTMLDivElement>();
    render(
      en(
        <>
          <div ref={root} />
          <Menu>
            <MenuTrigger>x</MenuTrigger>
            <MenuContent container={root}><MenuItem>Editar</MenuItem></MenuContent>
          </Menu>
        </>,
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "x" }));
    expect(root.current).toContainElement(screen.getByRole("menu"));
  });

  it("si es la ventana la que pierde el foco, el item se lo queda, y tu `onBlur` se entera", () => {
    const alSalir = vi.fn();
    render(
      <Menu defaultOpen>
        <MenuTrigger>x</MenuTrigger>
        <MenuContent onBlur={alSalir}><MenuItem>Editar</MenuItem></MenuContent>
      </Menu>,
    );
    const item = screen.getByRole("menuitem");
    item.focus();
    fireEvent.blur(item);
    expect(item).toHaveFocus();
    expect(alSalir).toHaveBeenCalledOnce();
  });

  it("tu `style` se suma al de la posición", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>x</MenuTrigger>
        <MenuContent style={{ width: "300px", maxHeight: "400px" }}>
          <MenuItem>Editar</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const menu = screen.getByRole("menu");
    expect(menu).toHaveStyle({ width: "300px", maxHeight: "400px", position: "absolute" });
  });
});

describe("MenuTrigger", () => {
  it("sin asChild es un `<button type=\"button\">` neutro", () => {
    render(
      <Menu>
        <MenuTrigger>Opciones</MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const btn = screen.getByRole("button", { name: "Opciones" });
    expect(btn).toHaveClass("ig-btn", { exact: true });
    expect(btn).toHaveAttribute("type", "button");
  });

  it("con asChild, el aspecto es del hijo", () => {
    render(
      <Menu>
        <MenuTrigger asChild>
          <button data-testid="custom-trigger" className="mio">
            Abrir menú
          </button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const btn = screen.getByTestId("custom-trigger");
    expect(btn).toHaveClass("mio", { exact: true });
  });

  it("asChild propaga aria-haspopup, aria-expanded, aria-controls + id al child", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger asChild>
          <button data-testid="custom-trigger">x</button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const btn = screen.getByTestId("custom-trigger");
    expect(btn).toHaveAttribute("aria-haspopup");
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(btn).toHaveAttribute("aria-controls");
    expect(btn).toHaveAttribute("id");
  });

  it.each([
    ["por defecto", <MenuTrigger key="t">Abrir</MenuTrigger>],
    ["asChild", <MenuTrigger key="t" asChild><button>Abrir</button></MenuTrigger>],
  ])("%s: aria-controls apunta al menú solo mientras está abierto", (_, trigger) => {
    render(
      <Menu>
        {trigger}
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const btn = screen.getByRole("button", { name: "Abrir" });
    expect(btn).not.toHaveAttribute("aria-controls");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-controls", screen.getByRole("menu").id);
    fireEvent.click(btn);
    expect(btn).not.toHaveAttribute("aria-controls");
  });

  it.each([
    ["aria-label", { "aria-label": "Acciones de Boreal" }],
    ["aria-labelledby", { "aria-labelledby": "fuera" }],
  ])("el nombre que le das al menú con %s gana al del botón", (_, props) => {
    render(
      <>
        <p id="fuera">Acciones de Boreal</p>
        <Menu defaultOpen>
          <MenuTrigger>Más</MenuTrigger>
          <MenuContent {...props}>
            <MenuItem>Uno</MenuItem>
          </MenuContent>
        </Menu>
      </>,
    );
    expect(screen.getByRole("menu")).toHaveAccessibleName("Acciones de Boreal");
  });

  it.each([
    ["solo un icono", 1, <MenuTrigger key="1"><svg /></MenuTrigger>],
    ["un icono y `aria-label`", 0, <MenuTrigger key="2" aria-label="Más"><svg /></MenuTrigger>],
    ["un icono con nombre", 0, <MenuTrigger key="3"><img src="data:," alt="Más" /></MenuTrigger>],
    ["texto", 0, <MenuTrigger key="4">Más</MenuTrigger>],
  ])("con %s, avisa %d veces de que no tiene nombre", (_, avisos, trigger) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Menu>{trigger}</Menu>);
    expect(warn).toHaveBeenCalledTimes(avisos);
    warn.mockRestore();
  });

  it("con asChild, el clic en el hijo abre el menú", async () => {
    render(
      <Menu>
        <MenuTrigger asChild>
          <button data-testid="custom-trigger">Opciones</button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("custom-trigger"));
    await waitFor(() => {
      expect(screen.getByRole("menu")).toBeInTheDocument();
    });
  });

  it("con asChild, el `onClick` del hijo se ejecuta también", async () => {
    const consumerClick = vi.fn();
    render(
      <Menu>
        <MenuTrigger asChild>
          <button data-testid="custom-trigger" onClick={consumerClick}>
            Opciones
          </button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    fireEvent.click(screen.getByTestId("custom-trigger"));
    expect(consumerClick).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.getByRole("menu")).toBeInTheDocument();
    });
  });

  it.each([
    ["sin nada", <MenuTrigger key="t">Opciones</MenuTrigger>, null],
    ["con `id`", <MenuTrigger key="t" id="boton">Opciones</MenuTrigger>, "boton"],
    ["con `id` sin definir", <MenuTrigger key="t" id={undefined}>Opciones</MenuTrigger>, null],
    [
      "con un hijo que trae el suyo",
      <MenuTrigger key="t" asChild><button id="boton">Opciones</button></MenuTrigger>,
      "boton",
    ],
    [
      "con un hijo que llega de un Server Component",
      <MenuTrigger key="t" asChild>{perezoso(<button>Opciones</button>)}</MenuTrigger>,
      null,
    ],
  ])("%s, el menú se llama como el botón", (_, trigger, id) => {
    render(
      <Menu>
        {trigger}
        <MenuContent id="menu">
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const boton = screen.getByRole("button", { name: "Opciones" });
    fireEvent.click(boton);
    expect(screen.getByRole("menu", { name: "Opciones" })).toHaveAttribute("id", "menu");
    expect(boton).toHaveAttribute("aria-controls", "menu");
    if (id !== null) expect(boton).toHaveAttribute("id", id);
  });

  it("con asChild, un `<button>` sin `type` no envía el formulario", () => {
    render(
      <Menu>
        <MenuTrigger asChild>
          <button data-testid="custom-trigger">x</button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    expect(screen.getByTestId("custom-trigger")).toHaveAttribute(
      "type",
      "button",
    );
  });
});

// Que está elegida tiene que llegar al lector de pantalla, y no solo al color.
describe("MenuItem checked: la opción elegida", () => {
  it("con checked es un menuitemradio, marcado o no; sin él, un menuitem", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Ordenar</MenuTrigger>
        <MenuContent>
          <MenuItem checked={false}>Más reciente</MenuItem>
          <MenuItem checked>Más antiguo</MenuItem>
          <MenuItem>Restablecer</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const elegido = screen.getByRole("menuitemradio", { name: "Más antiguo" });
    expect(elegido).toBeChecked();
    expect(elegido).toHaveClass("ig-menu-item-checked");
    expect(screen.getByRole("menuitemradio", { name: "Más reciente" })).not.toBeChecked();
    expect(screen.getByRole("menuitem", { name: "Restablecer" })).toBeInTheDocument();
  });

  it("también en un MenuItem con href (<a>)", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Vista</MenuTrigger>
        <MenuContent>
          <MenuItem href="#lista" checked>
            Lista
          </MenuItem>
          <MenuItem href="#tabla" checked={false}>
            Tabla
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    expect(screen.getByRole("menuitemradio", { name: "Lista", checked: true }).tagName).toBe("A");
    expect(screen.getByRole("menuitemradio", { name: "Tabla", checked: false })).toBeInTheDocument();
  });

  it("en un MenuGroup con `multiple` es un menuitemcheckbox, y puede haber varias", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>Ver</MenuTrigger>
        <MenuContent>
          <MenuGroup multiple>
            <MenuLabel>Columnas</MenuLabel>
            <MenuItem checked>Nombre</MenuItem>
            <MenuItem checked href="#fecha">Fecha</MenuItem>
            <MenuItem checked={false}>Tamaño</MenuItem>
            <MenuItem>Las de siempre</MenuItem>
          </MenuGroup>
          <MenuItem checked>Compacta</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const textos = (rol: string, options?: { checked: boolean }) =>
      screen.getAllByRole(rol, options).map((el) => el.textContent);
    expect(textos("menuitemcheckbox", { checked: true })).toEqual(["Nombre", "Fecha"]);
    expect(textos("menuitemcheckbox", { checked: false })).toEqual(["Tamaño"]);
    expect(textos("menuitem")).toEqual(["Las de siempre"]);
    expect(textos("menuitemradio")).toEqual(["Compacta"]);
    expect(screen.getByRole("group", { name: "Columnas" })).not.toHaveAttribute("multiple");
  });

  it("el item elegido sigue siendo activable: onClick y cierre del menú", () => {
    const onClick = vi.fn();
    render(
      <Menu defaultOpen>
        <MenuTrigger>Ordenar</MenuTrigger>
        <MenuContent>
          <MenuItem checked onClick={onClick}>
            Más antiguo
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Más antiguo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
