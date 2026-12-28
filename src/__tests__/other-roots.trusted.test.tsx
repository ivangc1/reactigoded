/**
 * Fuera de la página: en un shadow root o en un `<iframe>`. Para el documento, el foco lo tiene el
 * elemento que los lleva; y en un `<iframe>`, además, las clases del navegador (`HTMLElement`,
 * `Event`…) son otras. En Chromium y con el teclado de verdad: es el navegador el que quita el foco.
 */
import { createRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Button } from "@/components/Button";
import { Dialog, DialogContent, DialogHeader, DialogTrigger } from "@/components/Dialog";
import { Pagination } from "@/components/Pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/Tabs";
import { ToastProvider, useToast } from "@/components/Toast";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/floating/Menu";
import { Tooltip } from "@/components/floating/Tooltip";
import { quieto } from "@/test/quieto";

/** Un elemento en la página, solo para esta prueba. */
function enLaPagina<T extends HTMLElement>(elemento: T): T {
  document.body.append(elemento);
  onTestFinished(() => {
    elemento.remove();
  });
  return elemento;
}

const SITIOS: { donde: string; abre: () => Document | ShadowRoot }[] = [
  {
    donde: "un shadow root",
    abre: () => enLaPagina(document.createElement("div")).attachShadow({ mode: "open" }),
  },
  {
    donde: "un <iframe>",
    abre: () => enLaPagina(document.createElement("iframe")).contentDocument!,
  },
];

describe.each(SITIOS)("en $donde", ({ abre }) => {
  /** Lo pinta ahí. `foco` dice cómo se llama lo que lo tiene dentro. */
  function pinta(ui: (sitio: HTMLElement) => ReactNode) {
    const raiz = abre();
    const dentro = "body" in raiz ? raiz.body : raiz;
    const caja = () => dentro.appendChild(dentro.ownerDocument.createElement("div"));
    const [container, sitio] = [caja(), caja()];
    render(ui(sitio), { container });
    const foco = () => {
      const activo = raiz.activeElement;
      // En un `<iframe>`, si no lo tiene nadie lo tiene `body`, y su texto es el de todo.
      if (!activo || activo === dentro) return "nadie";
      return activo.getAttribute("aria-label") ?? activo.textContent;
    };
    const enfoca = (nombre: string, role = "button") => {
      within(container).getByRole(role, { name: nombre }).focus();
    };
    /** Pulsa cada tecla, y espera a que el foco llegue a donde dice. */
    const recorre = async (pasos: [tecla: string, destino: string][]) => {
      for (const [tecla, destino] of pasos) {
        await userEvent.keyboard(tecla);
        await waitFor(() => {
          expect(foco()).toBe(destino);
        });
      }
    };
    return { container, sitio, foco, enfoca, recorre };
  }

  it("Pagination: si «Siguiente» se apaga, el foco va a la página actual", async () => {
    const { enfoca, recorre } = pinta(() => <Pagination totalPages={3} defaultPage={2} />);
    enfoca("Siguiente");
    await recorre([["{Enter}", "Página 3"]]);
  });

  it("Tabs: si se quita la pestaña que lo tiene, el foco va a la de al lado", async () => {
    function Fichas() {
      const [abiertas, setAbiertas] = useState(["Ana", "Boreal", "Cobre"]);
      return (
        <Tabs
          defaultValue="Boreal"
          onKeyDown={(e) => {
            if (e.key === "Delete") setAbiertas(["Ana", "Cobre"]);
          }}
        >
          <TabsList aria-label="Fichas">
            {abiertas.map((ficha) => (
              <TabsTrigger key={ficha} value={ficha}>
                {ficha}
              </TabsTrigger>
            ))}
          </TabsList>
          {abiertas.map((ficha) => (
            <TabsContent key={ficha} value={ficha} />
          ))}
        </Tabs>
      );
    }
    const { enfoca, recorre } = pinta(() => <Fichas />);
    enfoca("Boreal", "tab");
    await recorre([["{Delete}", "Cobre"]]);
  });

  it.each([
    { empieza: "un botón", panel: <><button type="button">Llamar</button> a Ana</>, destino: "Llamar" },
    { empieza: "un texto", panel: <>Ana <button type="button">Llamar</button></>, destino: "Ana Llamar" },
  ])("Tabs: con un panel que empieza por $empieza, Tab va a donde toca", async ({ panel, destino }) => {
    const { enfoca, recorre } = pinta(() => (
      <Tabs defaultValue="Ana">
        <TabsList aria-label="Fichas">
          <TabsTrigger value="Ana">Ana</TabsTrigger>
        </TabsList>
        <TabsContent value="Ana">{panel}</TabsContent>
      </Tabs>
    ));
    enfoca("Ana", "tab");
    await recorre([["{Tab}", destino]]);
  });

  it("Tooltip: sigue abierto si el puntero se va y el botón tiene el foco del teclado", async () => {
    const boton = createRef<HTMLButtonElement>();
    const { sitio, recorre } = pinta((nodo) => (
      <Tooltip content="Guarda los cambios" openDelay={0} container={nodo}>
        <button ref={boton} type="button">
          Guardar
        </button>
      </Tooltip>
    ));
    await recorre([["{Tab}", "Guardar"]]);
    await within(sitio).findByRole("tooltip");
    boton.current?.dispatchEvent(new MouseEvent("mouseenter"));
    boton.current?.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: document.body }));
    // Lo que tarda en cerrarse cuando sí toca.
    await new Promise((sigue) => {
      setTimeout(sigue, 500);
    });
    expect(within(sitio).getByRole("tooltip")).toBeVisible();
  });

  it.each(["{Escape}", "{Enter}", "[Space]"])("Menu: al cerrarlo con %s, el foco vuelve al botón", async (tecla) => {
    const { enfoca, recorre } = pinta((nodo) => (
      <Menu>
        <MenuTrigger>Acciones</MenuTrigger>
        <MenuContent container={nodo}>
          <MenuItem>Editar</MenuItem>
          <MenuItem>Borrar</MenuItem>
        </MenuContent>
      </Menu>
    ));
    enfoca("Acciones");
    await recorre([
      ["{Enter}", "Editar"],
      ["{ArrowDown}", "Borrar"],
      [tecla, "Acciones"],
    ]);
  });

  it("Menu: Mayús+Tab sale del menú hacia el botón", async () => {
    const { container, enfoca, recorre } = pinta((nodo) => (
      <Menu>
        <MenuTrigger>Acciones</MenuTrigger>
        <MenuContent container={nodo}>
          <MenuItem>Editar</MenuItem>
        </MenuContent>
      </Menu>
    ));
    enfoca("Acciones");
    await recorre([
      ["{Enter}", "Editar"],
      ["{Shift>}{Tab}{/Shift}", "Acciones"],
    ]);
    expect(within(container).getByRole("button")).toHaveAttribute("aria-expanded", "false");
  });

  it("Dialog con un Menu dentro: Escape cierra el menú, y no el diálogo", async () => {
    const { container, enfoca, recorre } = pinta(() => (
      <Dialog defaultOpen>
        <DialogContent aria-label="Ficha">
          <Menu>
            <MenuTrigger>Acciones</MenuTrigger>
            <MenuContent>
              <MenuItem>Editar</MenuItem>
            </MenuContent>
          </Menu>
        </DialogContent>
      </Dialog>
    ));
    enfoca("Acciones");
    await recorre([
      ["{Enter}", "Editar"],
      ["{Escape}", "Acciones"],
    ]);
    expect(within(container).getByRole("dialog")).toHaveAttribute("open");
  });

  it("Dialog: se llama como lo que se ve de la cabecera", async () => {
    const { container } = pinta(() => (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <h2 hidden>Cargando</h2>
            <span>Ana Boreal</span>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    ));
    expect(await within(container).findByRole("dialog", { name: "Ana Boreal" })).toBeVisible();
  });

  it("Dialog: al cerrar dos a la vez, el foco vuelve a lo que abrió el primero", async () => {
    function Ficha() {
      const [abierta, setAbierta] = useState(false);
      const [pregunta, setPregunta] = useState(false);
      const descartar = () => {
        setPregunta(false);
        setAbierta(false);
      };
      return (
        <>
          <Dialog open={abierta} onOpenChange={setAbierta}>
            <DialogTrigger>Abrir</DialogTrigger>
            <DialogContent aria-label="Ficha">
              <Button onClick={() => { setPregunta(true); }}>Preguntar</Button>
            </DialogContent>
          </Dialog>
          <Dialog open={pregunta} onOpenChange={setPregunta}>
            <DialogContent aria-label="Aviso">
              <Button onClick={descartar}>Descartar</Button>
            </DialogContent>
          </Dialog>
        </>
      );
    }
    const { enfoca, recorre } = pinta(() => <Ficha />);
    enfoca("Abrir");
    await recorre([
      ["{Enter}", "Preguntar"],
      ["{Enter}", "Descartar"],
      ["{Enter}", "Abrir"],
    ]);
  });

  it("Toast: al quitarlos uno a uno, el foco pasa al siguiente y vuelve a donde estaba", async () => {
    const { sitio, foco, enfoca } = pinta((nodo) => (
      <ToastProvider container={nodo}>
        <Avisar titulos={["Uno", "Dos", "Tres"]} />
      </ToastProvider>
    ));
    enfoca("Avisar");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(within(sitio).getAllByRole("button")).toHaveLength(3);
    });
    await userEvent.tab();
    for (const quedan of [2, 1, 0]) {
      expect(foco()).toBe("Cerrar");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => {
        expect(within(sitio).queryAllByRole("button")).toHaveLength(quedan);
      });
    }
    expect(foco()).toBe("Avisar");
  });
});

function Avisar({ titulos }: { titulos: string[] }) {
  const { toast } = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        for (const title of titulos) toast({ title, duration: 0 });
      }}
    >
      Avisar
    </button>
  );
}

describe("la página y un <iframe> a la vez", () => {
  /** La página con un diálogo, y otro dentro del `<iframe>`. */
  function pinta(pagina: ReactNode) {
    const marco = enLaPagina(document.createElement("iframe")).contentDocument!;
    const app = (abierto: boolean) => (
      <ToastProvider>
        {pagina}
        {createPortal(
          <Dialog open={abierto}>
            <DialogContent aria-label="El de dentro">
              <button type="button">Dentro</button>
            </DialogContent>
          </Dialog>,
          marco.body,
        )}
      </ToastProvider>
    );
    const { rerender } = render(app(false));
    return {
      marco,
      abre: (abierto: boolean) => {
        rerender(app(abierto));
      },
    };
  }

  it("si se esconde el <iframe>, el diálogo de dentro sigue abierto, y al volver no se lleva el foco", async () => {
    const marco = enLaPagina(document.createElement("iframe"));
    const onOpenChange = vi.fn();
    const app = (paso: string) => (
      <>
        <button type="button">Fuera</button>
        {createPortal(
          <Dialog defaultOpen onOpenChange={onOpenChange}>
            <DialogContent aria-label={paso}><button type="button">Dentro</button></DialogContent>
          </Dialog>,
          marco.contentDocument!.body,
        )}
      </>
    );
    const { rerender } = render(app("Uno"));
    const dialogo = await within(marco.contentDocument!.body).findByRole("dialog");
    await expect.poll(() => dialogo.matches(":modal")).toBe(true);
    await quieto();
    marco.style.display = "none";
    const fuera = screen.getByRole("button", { name: "Fuera" });
    fuera.focus();
    // Escondido, la app sigue: algo suyo cambia.
    rerender(app("Dos"));
    await new Promise((sigue) => {
      setTimeout(sigue, 400);
    });
    marco.style.display = "";
    await quieto();
    await quieto();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(dialogo.matches(":modal")).toBe(true);
    expect(fuera).toHaveFocus();
  });

  it("un diálogo de dentro no se lleva los toasts, y al cerrarse devuelve el foco a la página", async () => {
    const { marco, abre } = pinta(<Avisar titulos={["Guardado"]} />);
    const avisar = screen.getByRole("button", { name: "Avisar" });
    avisar.focus();
    await userEvent.keyboard("{Enter}");
    const aviso = await screen.findByText("Guardado");
    abre(true);
    await waitFor(() => {
      expect(marco.activeElement?.textContent).toBe("Dentro");
    });
    expect(aviso.ownerDocument).toBe(document);
    abre(false);
    await waitFor(() => {
      expect(avisar).toHaveFocus();
    });
  });

  it("Escape cierra el de la página aunque haya otro abierto dentro", async () => {
    const { abre } = pinta(
      <Dialog defaultOpen>
        <DialogContent aria-label="El de fuera">
          <button type="button">Fuera</button>
        </DialogContent>
      </Dialog>,
    );
    const fuera = await screen.findByRole("dialog", { name: "El de fuera" });
    abre(true);
    within(fuera).getByRole("button").focus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => {
      expect(fuera).not.toHaveAttribute("open");
    });
  });

  it("un menú que se cierra dentro no le quita el foco a la página", async () => {
    const marco = enLaPagina(document.createElement("iframe")).contentDocument!;
    const app = (abierto: boolean) => (
      <>
        <input aria-label="Buscar" />
        {createPortal(
          <Menu open={abierto}>
            <MenuTrigger>Acciones</MenuTrigger>
            <MenuContent container={marco.body}>
              <MenuItem>Editar</MenuItem>
            </MenuContent>
          </Menu>,
          marco.body,
        )}
      </>
    );
    const { rerender } = render(app(true));
    await within(marco.body).findByRole("menu");
    const buscar = screen.getByRole("textbox", { name: "Buscar" });
    buscar.focus();
    rerender(app(false));
    await waitFor(() => {
      expect(within(marco.body).queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(buscar).toHaveFocus();
  });
});

describe("un <iframe> es otra ventana", () => {
  /** Unas pestañas, con «Ana» elegida, y dentro del `<iframe>` este CSS. */
  function pinta(css: string) {
    const marco = enLaPagina(document.createElement("iframe"));
    const { head, body } = marco.contentDocument!;
    head.append(Object.assign(document.createElement("style"), { textContent: css }));
    render(
      <>
        <input type="checkbox" aria-label="Sin Ana" />
        <Tabs defaultValue="Ana">
          <TabsList aria-label="Fichas">
            <TabsTrigger value="Ana" className="ana">
              Ana
            </TabsTrigger>
            <TabsTrigger value="Boreal">Boreal</TabsTrigger>
          </TabsList>
        </Tabs>
      </>,
      { container: body.appendChild(document.createElement("div")) },
    );
    return {
      marco,
      casilla: within(body).getByRole("checkbox"),
      boreal: within(body).getByRole("tab", { name: "Boreal" }),
    };
  }

  it("si al cambiar su alto se esconde la pestaña elegida, se entra por otra", async () => {
    // Con un alto fijo, lo único que cambia es la ventana. El `ResizeObserver` avisa una vez al empezar a
    // mirar, al final del primer cuadro: sin esperar al segundo, lo notaría él.
    const { marco, boreal } = pinta(
      "html, body { height: 100px } @media (min-height: 300px) { .ana { visibility: hidden } }",
    );
    await quieto();
    await quieto();
    expect(boreal).toHaveAttribute("tabindex", "-1");
    marco.height = "400";
    await waitFor(() => {
      expect(boreal).toHaveAttribute("tabindex", "0");
    });
  });

  it("si la esconde una casilla con `:has()`, Tab entra por otra", async () => {
    const { casilla, boreal } = pinta("body:has(:checked) .ana { visibility: hidden }");
    casilla.focus();
    await userEvent.keyboard("[Space]{Tab}");
    await waitFor(() => {
      expect(boreal).toHaveFocus();
    });
  });
});
