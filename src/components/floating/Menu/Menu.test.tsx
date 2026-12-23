import { describe, it, expect, vi } from "vitest";
import { allowIncidentalConsoleError } from "@/test-utils/allowIncidentalConsoleError";
import { StrictMode, useRef, useState, type ReactNode } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { perezoso } from "@/test/perezoso";
import { Menu } from "./Menu";
import { MenuTrigger } from "./MenuTrigger";
import { MenuContent } from "./MenuContent";
import { MenuItem, type MenuItemProps } from "./MenuItem";
import { MenuSeparator } from "./MenuSeparator";
import { MenuLabel } from "./MenuLabel";
import { MenuGroup, type MenuGroupProps } from "./MenuGroup";
import { useMenu } from "./MenuContext";

// #28 cat 3 — floating-ui dispara un update de posición async fuera de act;
// happy-dom no tiene layout (getBoundingClientRect = ceros) y ningún test de
// este fichero assertea posición (grep confirmado) → suprimimos SOLO ese
// warning incidental; cualquier otro console.error sigue fallando.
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
    // D2: unmount-on-close. Pre-D2 MenuContent siempre en DOM oculto via
    // CSS. Post-D2: si !open, MenuContent retorna null → no en DOM.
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
    // D2: MenuContent montado cuando open (no más CSS-hidden).
    expect(screen.getByRole("menu")).toBeInTheDocument();
    // C-03 (RC1): tras migración a FUI, useDismiss usa `pointerdown` por
    // defecto, no `mousedown`. Comportamiento observable (outside click
    // cierra) preservado; cambio de evento es detalle de implementación
    // del primitive.
    fireEvent.pointerDown(screen.getByRole("button", { name: /fuera/i }));
    // D2: tras close, MenuContent desmontado (no en DOM).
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
    // C-03 (RC1): FUI returnFocus de FloatingFocusManager requiere un
    // caller activo previo. defaultOpen+Escape sin focus inicial deja
    // body como activeElement; flujo realista del usuario implica foco
    // en el trigger antes del Escape (click previo o tab).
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

describe("Menu — APG regresión inversa (RC1)", () => {
  // C-03 (RC1): verifica que click en el trigger ABRE el menu (aria-expanded
  // true + menu visible). El comportamiento de focus tras click queda a FUI
  // default — `useListNavigation` con `focusItemOnOpen: 'auto'` puede focar
  // primer item incluso en click para permitir continuación keyboard
  // (Radix/ShadCN/MUI varían en este detalle; FUI default es estándar
  // industria). Lo crítico observable consumer-side es: click abre el menu
  // y los items quedan navegables.
  it("APG: click en trigger abre el menu", async () => {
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
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = await screen.findByRole("menu");
    expect(menu).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /uno/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /dos/i }),
    ).toBeInTheDocument();
  });
});

describe("Menu — keyboard", () => {
  // C-03 (RC1): tests post-migración FUI verifican el contrato
  // .focus() invocation con spy global sobre HTMLElement.prototype.focus
  // (lo que screen readers y browser real consumen para detectar el
  // item activo). Razón documentada en
  // `docs/decisions/T-108-happy-dom-focus-limitation.md`:
  //   1. happy-dom no actualiza `document.activeElement` con .focus()
  //      programático + tabIndex transitorio.
  //   2. FUI useListNavigation con focusItemOnOpen: 'auto' invoca
  //      .focus() directamente sin propagar a `activeIndex` via
  //      onNavigate en el initial focus (solo en navegación subsiguiente).
  //      Por tanto el roving tabindex basado en activeIndex no se
  //      actualiza al primer focus.
  // El contrato observable APG (FUI llamó .focus() en el item correcto)
  // queda cubierto por el spy. Test e2e futuro verificaría el efecto
  // DOM real en browser.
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
    await waitFor(
      () => {
        const focusedFirst = focusSpy.mock.contexts.some((el) => {
          const node = el as HTMLElement;
          return (
            node.getAttribute("role") === "menuitem" &&
            node.textContent === "Uno"
          );
        });
        expect(focusedFirst).toBe(true);
      },
      { timeout: 1500 },
    );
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
    await waitFor(
      () => {
        const focusedLast = focusSpy.mock.contexts.some((el) => {
          const node = el as HTMLElement;
          return (
            node.getAttribute("role") === "menuitem" &&
            node.textContent === "Dos"
          );
        });
        expect(focusedLast).toBe(true);
      },
      { timeout: 1500 },
    );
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
    // Verificación vía spy .focus() (T-108).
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
    await waitFor(
      () => {
        const focusedBlocked = focusSpy.mock.contexts.some((el) => {
          const node = el as HTMLElement;
          return (
            node.getAttribute("role") === "menuitem" &&
            node.textContent === "Bloqueado"
          );
        });
        expect(focusedBlocked).toBe(true);
      },
      { timeout: 1500 },
    );
    focusSpy.mockRestore();
  });
});

describe("MenuItem — variantes y href", () => {
  it("aplica ig-menu-item-danger y -checked", () => {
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
      "ig-menu-item-danger",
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
    const item = conItem({ ...props, onClick });
    expect(item).toHaveAttribute("aria-disabled", "true");
    expect(item.getAttributeNames()).not.toContain("disabled");
    expect(item.getAttributeNames()).not.toContain("href");
    expect(item.tagName).toBe("href" in props ? "A" : "BUTTON");
    // `false`: alguien ha llamado a `preventDefault()`.
    expect(fireEvent.click(item)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
    expect(item).toBeInTheDocument();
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

describe("MenuSeparator y MenuLabel", () => {
  it("MenuSeparator tiene role=separator y clase", () => {
    const { container } = render(<MenuSeparator />);
    const sep = container.querySelector('[role="separator"]');
    expect(sep).toHaveClass("ig-menu-separator");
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
    // C-03 (RC1): FUI useDismiss usa `pointerdown` (no `mousedown`)
    // y `keydown` para Escape. Cobertura cleanup verificada con ambos.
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
    expect(trigger).toHaveClass("ig-menu-trigger");
    expect(trigger).toHaveClass("my-trigger");
  });
});

// H-19 (gate review): WAI-ARIA APG menu-button-links exige que
// role="menuitem" se active con Space y Enter. Para <a>, Enter
// dispara click nativo del browser, pero Space NO — antes de este
// fix, presionar Space en un MenuItem href no hacía nada.
describe("MenuItem — href + Space (H-19, WAI-ARIA APG)", () => {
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

  it("Space repetido (auto-repeat) dispara onClick UNA sola vez (codex P2)", () => {
    // Mantener Space presionado emite keydown con e.repeat=true. El
    // handler debe sintetizar UN solo click — replicando la semántica
    // nativa de <button> que activa al keyup, no al keydown. Aplica
    // también con closeOnSelect=false porque el item no se desmonta y
    // los repeats siguen llegando al mismo nodo.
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
    // Pulsación larga: 1 keydown inicial + 5 repeats.
    fireEvent.keyDown(item, { key: " ", repeat: false });
    for (let i = 0; i < 5; i++) {
      fireEvent.keyDown(item, { key: " ", repeat: true });
    }
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("Enter en <a> menuitem sigue funcionando (browser nativo, no synth)", () => {
    // Enter en <a> dispara click nativo por el browser. happy-dom
    // simula esto vía fireEvent.keyDown solo si añadimos también
    // fireEvent.click — el test verifica que NUESTRO handler no rompe
    // ese flujo (no pre-claims el evento).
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
    // Simulamos Enter: nuestro keydown no llama preventDefault, el
    // browser activaría click nativo. En happy-dom replicamos con
    // fireEvent.click (consistente con cómo el resto de tests del
    // repo verifican activaciones de anchor).
    fireEvent.keyDown(item, { key: "Enter" });
    fireEvent.click(item);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Menu — codex post-D2 fixes", () => {
  it("P1: container prop ancla el portal a un root distinto de document.body", () => {
    function Harness({ children }: { children: ReactNode }) {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <>
          <div ref={ref} data-testid="custom-portal-root" />
          <Menu defaultOpen>
            <MenuTrigger>x</MenuTrigger>
            <MenuContent container={ref}>{children}</MenuContent>
          </Menu>
        </>
      );
    }
    render(<Harness><MenuItem>Editar</MenuItem></Harness>);
    const customRoot = screen.getByTestId("custom-portal-root");
    const menu = screen.getByRole("menu");
    // El menu debe ser descendant del custom root, no de document.body.
    expect(customRoot.contains(menu)).toBe(true);
    // Y NO debe estar como child directo de document.body (el portal
    // default lo pondría como direct child de body).
    expect(menu.parentElement).not.toBe(document.body);
  });

  it("P2: consumer style merge con floatingStyles (custom width sobrevive)", () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>x</MenuTrigger>
        <MenuContent style={{ width: "300px", maxHeight: "400px" }}>
          <MenuItem>Editar</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const menu = screen.getByRole("menu");
    // Consumer styles preservados.
    expect(menu).toHaveStyle({ width: "300px", maxHeight: "400px" });
    // FUI positioning también presente (top/left/position via floatingStyles
    // inline). En jsdom no podemos asertar valor exacto (no layout), pero la
    // presencia del attribute style con position confirma que floatingStyles
    // se mergeó sobre el consumer style.
    expect(menu.getAttribute("style") ?? "").toMatch(/position/);
  });
});

describe("MenuTrigger", () => {
  it("default render aplica ig-menu-trigger + tipo button (backwards-compat)", () => {
    render(
      <Menu>
        <MenuTrigger>Opciones</MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const btn = screen.getByRole("button", { name: "Opciones" });
    expect(btn).toHaveClass("ig-menu-trigger");
    expect(btn).toHaveAttribute("type", "button");
  });

  it("asChild renderiza el child del consumer SIN aplicar ig-menu-trigger", () => {
    render(
      <Menu>
        <MenuTrigger asChild>
          <button data-testid="custom-trigger" className="ig-btn ig-btn-brand">
            Abrir menú
          </button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem>Uno</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const btn = screen.getByTestId("custom-trigger");
    expect(btn).toHaveClass("ig-btn");
    expect(btn).toHaveClass("ig-btn-brand");
    // asChild: no aplicamos ig-menu-trigger porque el consumer trae styling.
    expect(btn).not.toHaveClass("ig-menu-trigger");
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
    // ARIA inyectada por FUI useRole + el id propio del MenuTrigger.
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

  it("asChild + click abre el menú (FUI handlers propagados al child)", async () => {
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

  it("asChild + onClick consumer chaina con FUI (consumer first)", async () => {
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

  it("asChild forwardea type al child (default 'button' contra submit accidental)", () => {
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
