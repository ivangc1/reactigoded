/**
 * Un `<dialog>` modal, un `popover` y lo que esté a pantalla completa van en la capa de arriba del
 * navegador, y tapan lo que no llevan dentro: un menú colgado de `body` se abría detrás. Y los
 * toasts, con su `z-index`.
 */
import { render, screen, waitFor } from "@testing-library/react";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  ToastProvider,
  Tooltip,
  useToast,
  type DialogContentProps,
} from "@/index";

function Pizarra({ children }: { children?: ReactNode }) {
  const pizarra = useRef<HTMLElement>(null);
  return (
    <section ref={pizarra} style={{ background: "white", padding: 80 }}>
      <Button onClick={() => { void pizarra.current?.requestFullscreen(); }}>Abrir</Button>
      {children}
    </section>
  );
}

function Filtros({ className, children }: { className?: string; children: ReactNode }) {
  const filtros = useRef<HTMLDivElement>(null);
  return (
    <>
      <Button onClick={() => { filtros.current?.showPopover(); }}>Abrir</Button>
      <div ref={filtros} popover="auto" className={className} style={{ padding: 80 }}>{children}</div>
    </>
  );
}

function OtroDialogo({ children }: { children: (dialogo: RefObject<HTMLDialogElement | null>) => ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button onClick={() => { dialogo.current?.showModal(); }}>Abrir</Button>
      <dialog ref={dialogo}>{children(dialogo)}</dialog>
    </>
  );
}

/** Con sitio alrededor: lo que se abra cae encima del propio toast. */
function EnUnToast({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const message = <div style={{ padding: "100px 0" }}>{children}</div>;
  return <Button onClick={() => { toast({ message, duration: 0 }); }}>Abrir</Button>;
}

const OCHO = ["Ver", "Editar", "Duplicar", "Mover", "Compartir", "Descargar", "Archivar", "Borrar"];

function Opciones({ alElegir, container, ...menu }: {
  alElegir?: () => void;
  container?: RefObject<HTMLElement | null>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <Menu {...menu}>
      <MenuTrigger>Opciones</MenuTrigger>
      <MenuContent container={container}>
        {OCHO.map((n) => <MenuItem key={n} onClick={alElegir}>{n}</MenuItem>)}
      </MenuContent>
    </Menu>
  );
}

function Guardar({ alGuardar }: { alGuardar?: () => void }) {
  const { toast } = useToast();
  return (
    <Button onClick={() => { toast({ message: "Guardada", duration: 0 }); alGuardar?.(); }}>
      Guardar
    </Button>
  );
}

const boton = (nombre: string) => screen.getByRole("button", { name: nombre });

/** Que en su centro esté él, y no algo que lo tape. */
const seToca = (el: Element) => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return el.contains(document.elementFromPoint(left + width / 2, top + height / 2));
};

async function seVe(busca: () => HTMLElement): Promise<HTMLElement> {
  await waitFor(() => {
    expect(seToca(busca())).toBe(true);
  });
  return busca();
}

/** Lo abre, y espera: a pantalla completa no se pasa en el mismo clic. */
async function abre(tapa: string): Promise<void> {
  await userEvent.click(boton("Abrir"));
  await waitFor(() => {
    expect(document.querySelector(tapa)).toBeInTheDocument();
  });
}

async function elMenuEntero(): Promise<void> {
  await waitFor(() => {
    expect(screen.getAllByRole("menuitem").filter(seToca)).toHaveLength(8);
  });
}

async function abreElMenuEntero(): Promise<void> {
  await userEvent.click(boton("Opciones"));
  await elMenuEntero();
}

async function alSalir(): Promise<void> {
  await waitFor(() => {
    expect(document.fullscreenElement).toBeNull();
  });
}

afterEach(async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  await page.viewport(1280, 800);
  window.scrollTo(0, 0);
});

const enUnDialog = (dentro: ReactNode, className?: string) => (
  <Dialog defaultOpen>
    <DialogContent aria-label="Clase" size="xl" className={className}>{dentro}</DialogContent>
  </Dialog>
);

const enUnDialogCon = (suyo: DialogContentProps) => (dentro: ReactNode) => (
  <Dialog>
    <DialogTrigger>Abrir</DialogTrigger>
    <DialogContent aria-label="Clase" {...suyo}>{dentro}</DialogContent>
  </Dialog>
);

describe.each<[donde: string, tapa: string, panel: (dentro: ReactNode) => ReactNode]>([
  ["algo a pantalla completa", ":fullscreen", (dentro) => <Pizarra>{dentro}</Pizarra>],
  ["algo a pantalla completa en un Dialog", ":fullscreen", (dentro) => enUnDialog(<Pizarra>{dentro}</Pizarra>)],
  ["un `popover`", ":popover-open", (dentro) => <Filtros>{dentro}</Filtros>],
  ["un `<dialog>` que no es del DS", ":modal", (dentro) => <OtroDialogo>{() => dentro}</OtroDialogo>],
  ["un toast", ".ig-toast", (dentro) => <ToastProvider><EnUnToast>{dentro}</EnUnToast></ToastProvider>],
  // Estos recortan también lo que lleva `position: fixed`.
  ["un Dialog de cristal", ":modal", enUnDialogCon({ className: "ig-glass" })],
  ["un Dialog con `clip-path`", ":modal", enUnDialogCon({ style: { clipPath: "inset(0 round 12px)" } })],
  ["un Dialog con una máscara", ":modal", enUnDialogCon({ style: { maskImage: "linear-gradient(black, black)" } })],
  ["un Dialog con `content-visibility`", ":modal", enUnDialogCon({ style: { contentVisibility: "auto" } })],
  ["un `popover` con `scale`", ":popover-open", (dentro) => <Filtros className="ig-scale-100">{dentro}</Filtros>],
])("dentro de %s", (_, tapa, panel) => {
  it("un Menu sale por encima, entero y debajo de su botón, y se puede pulsar", async () => {
    const alElegir = vi.fn();
    render(panel(<Opciones alElegir={alElegir} />));
    await abre(tapa);
    await abreElMenuEntero();
    const suyo = boton("Opciones").getBoundingClientRect();
    const { left, top } = screen.getByRole("menu").getBoundingClientRect();
    expect(Math.abs(left - suyo.left)).toBeLessThan(1);
    expect(Math.abs(top - suyo.bottom - 4)).toBeLessThan(1);
    await userEvent.click(screen.getByRole("menuitem", { name: "Borrar" }));
    expect(alElegir).toHaveBeenCalledOnce();
    // Para el `popover`, pulsar en el menú no es pulsar fuera, que lo cerraría.
    expect(document.querySelector(tapa)).toBeInTheDocument();
  });

  it("un Tooltip sale por encima, centrado con lo que explica", async () => {
    render(panel(<Tooltip content="Se borra del todo"><Button>Borrar</Button></Tooltip>));
    await abre(tapa);
    await userEvent.hover(boton("Borrar"));
    const ayuda = (await seVe(() => screen.getByRole("tooltip"))).getBoundingClientRect();
    const suyo = boton("Borrar").getBoundingClientRect();
    expect(Math.abs(ayuda.left + ayuda.width / 2 - suyo.left - suyo.width / 2)).toBeLessThan(1);
    expect(ayuda.bottom).toBeLessThan(suyo.top);
  });
});

it("con `container`, un `<dialog>` que no es del DS tampoco recorta el menú", async () => {
  render(<OtroDialogo>{(dialogo) => <Opciones container={dialogo} />}</OtroDialogo>);
  await abre(":modal");
  await abreElMenuEntero();
});

/** Un Menu y un Tooltip, y cómo comprobar que se ven enteros. */
const LOS_DOS: [string, dentro: ReactNode, abre: () => Promise<void>, comprueba: () => Promise<unknown>][] = [
  ["un Menu", <Opciones key="m" />, () => userEvent.click(boton("Opciones")), elMenuEntero],
  [
    "un Tooltip",
    <Tooltip key="t" content="Se borra del todo"><Button>Borrar</Button></Tooltip>,
    async () => { await userEvent.tab(); boton("Borrar").focus(); },
    () => seVe(() => screen.getByRole("tooltip")),
  ],
];

it.each(LOS_DOS)("un Dialog que se vuelve de cristal con %s abierto tampoco lo recorta", async (_, dentro, abre, comprueba) => {
  render(
    <>
      <style>{"@media (width < 1000px) { .vidrio { backdrop-filter: blur(8px) } }"}</style>
      {enUnDialog(dentro, "vidrio")}
    </>,
  );
  await abre();
  await comprueba();
  await page.viewport(900, 800);
  await waitFor(() => {
    expect(getComputedStyle(screen.getByRole("dialog")).backdropFilter).toBe("blur(8px)");
  });
  await comprueba();
});

it("con la página desplazada, los toasts de un Dialog se ven, y su menú sale debajo de su botón", async () => {
  render(
    <ToastProvider>
      <div style={{ height: 3000 }}>{enUnDialog(<><Guardar /><Opciones /></>)}</div>
    </ToastProvider>,
  );
  window.scrollTo(0, 500);
  await userEvent.click(boton("Guardar"));
  await seVe(() => screen.getByText("Guardada"));
  await abreElMenuEntero();
  const hueco = screen.getByRole("menu").getBoundingClientRect().top - boton("Opciones").getBoundingClientRect().bottom;
  expect(Math.abs(hueco - 4)).toBeLessThan(1);
});

it("en un `container` que recorta, un Menu y un Tooltip también salen enteros", async () => {
  function Caja() {
    const caja = useRef<HTMLDivElement>(null);
    return (
      <div ref={caja} style={{ height: 60, overflow: "hidden", transform: "translateX(20px)" }}>
        <Tooltip content="Se borra del todo" placement="bottom" container={caja}><Button>Borrar</Button></Tooltip>
        <Opciones container={caja} />
      </div>
    );
  }
  render(<Caja />);
  await userEvent.hover(boton("Borrar"));
  await seVe(() => screen.getByRole("tooltip"));
  await abreElMenuEntero();
});

it("en un `container` que aún no está en la página, un Menu abierto no da un error", async () => {
  const container = document.createElement("div");
  onTestFinished(() => { container.remove(); });
  render(
    <Menu defaultOpen>
      <MenuTrigger>Opciones</MenuTrigger>
      <MenuContent container={container}><MenuItem>Ver</MenuItem></MenuContent>
    </Menu>,
  );
  document.body.append(container);
  expect(await screen.findByRole("menuitem", { name: "Ver" })).toBeVisible();
});

it("si tu ref cambia en cada render, un Menu abierto en un Dialog sube una sola vez", async () => {
  const app = () => enUnDialog(
    <Menu>
      <MenuTrigger>Opciones</MenuTrigger>
      <MenuContent ref={() => {}}><MenuItem>Ver</MenuItem></MenuContent>
    </Menu>,
  );
  const { rerender } = render(app());
  await userEvent.click(boton("Opciones"));
  await seVe(() => screen.getByRole("menuitem", { name: "Ver" }));
  // Si subiera otra vez, taparía lo que se hubiera abierto encima.
  const sube = vi.fn();
  document.querySelector("[data-floating-ui-portal]")?.addEventListener("beforetoggle", sube);
  rerender(app());
  expect(sube).not.toHaveBeenCalled();
  expect(screen.getByRole("menu").parentElement?.matches(":popover-open")).toBe(true);
});

it("una regla tuya para `[popover]` o para `::backdrop` no cambia ni los menús ni los toasts de un Dialog", async () => {
  const app = (abierto: boolean) => (
    <ToastProvider>
      <style>
        {`[popover], :popover-open {
            inset: auto auto 0 0; width: 200px; margin: 2rem; padding: 1rem; border: 1px solid; overflow: hidden; scale: 0.5;
          }
          ::backdrop { background: red }`}
      </style>
      <Guardar />
      <Dialog open={abierto}><DialogContent aria-label="Clase"><Opciones /></DialogContent></Dialog>
    </ToastProvider>
  );
  const toasts = () => screen.getByText("Guardada").closest(".ig-toast-container")!.getBoundingClientRect().toJSON() as unknown;
  const { rerender } = render(app(false));
  await userEvent.click(boton("Guardar"));
  const enLaPagina = toasts();
  rerender(app(true));
  await abreElMenuEntero();
  const arriba = [...document.querySelectorAll(":popover-open")];
  expect(arriba).toHaveLength(2);
  expect(arriba.map((nodo) => getComputedStyle(nodo, "::backdrop").display)).toEqual(["none", "none"]);
  expect(toasts()).toEqual(enLaPagina);
});

it("un `<dialog>` tuyo que es el `container` de los toasts conserva su fondo", async () => {
  render(
    <OtroDialogo>
      {(dialogo) => <ToastProvider container={dialogo}><Guardar /></ToastProvider>}
    </OtroDialogo>,
  );
  await abre(":modal");
  await userEvent.click(boton("Guardar"));
  await seVe(() => screen.getByText("Guardada"));
  expect(getComputedStyle(screen.getByRole("dialog"), "::backdrop").display).toBe("block");
});

it.each<[string, (menu: ReactNode) => ReactNode, number]>([
  // Aquí manda el `z-index`, que deja los toasts por encima.
  ["en la página, sin subir nada a la capa de arriba", (menu) => menu, 0],
  ["en un Dialog de cristal, dentro de lo que ha subido el menú", (menu) => enUnDialog(menu, "ig-glass"), 1],
])("la ayuda de una opción sale por encima de su Menu %s", async (_, donde, arriba) => {
  render(donde(
    <Menu>
      <MenuTrigger>Opciones</MenuTrigger>
      <MenuContent>
        <MenuItem>Ver</MenuItem>
        <Tooltip content="Se borra del todo"><MenuItem>Borrar</MenuItem></Tooltip>
      </MenuContent>
    </Menu>,
  ));
  await userEvent.click(boton("Opciones"));
  await userEvent.hover(await screen.findByRole("menuitem", { name: "Borrar" }));
  const ayuda = (await seVe(() => screen.getByRole("tooltip"))).getBoundingClientRect();
  expect(ayuda.bottom).toBeGreaterThan(screen.getByRole("menu").getBoundingClientRect().top);
  expect(document.querySelectorAll(":popover-open")).toHaveLength(arriba);
});

it("en un toast que está encima de un Dialog, un Menu sale por encima de los dos", async () => {
  function Subir() {
    const { toast } = useToast();
    return <Button onClick={() => { toast({ message: <Opciones />, duration: 0 }); }}>Subir</Button>;
  }
  render(<ToastProvider>{enUnDialog(<Subir />)}</ToastProvider>);
  await userEvent.click(boton("Subir"));
  await abreElMenuEntero();
});

describe("con algo a pantalla completa", () => {
  it.each<[string, (abre: ReactNode, dialogo: ReactNode) => ReactNode]>([
    ["dentro", (trigger, dialogo) => <Pizarra>{trigger}{dialogo}</Pizarra>],
    ["fuera", (trigger, dialogo) => <><Pizarra>{trigger}</Pizarra>{dialogo}</>],
  ])("y encima un Dialog que está %s, sus toasts y su Menu salen por encima de él", async (_, donde) => {
    render(
      <ToastProvider>
        <Dialog>
          {donde(
            <DialogTrigger>Ajustes</DialogTrigger>,
            <DialogContent aria-label="Ajustes"><Guardar /><Opciones /></DialogContent>,
          )}
        </Dialog>
      </ToastProvider>,
    );
    await abre(":fullscreen");
    await userEvent.click(boton("Ajustes"));
    await userEvent.click(await seVe(() => boton("Guardar")));
    await seVe(() => screen.getByText("Guardada"));
    await abreElMenuEntero();
  });

  // El diálogo aún no tapa nada cuando el menú busca de dónde colgarse: lo sabe por su contexto.
  it.each([
    ["un Dialog", undefined],
    ["un Dialog de cristal", "ig-glass"],
  ])("y %s que se abre dentro a la vez que su Menu, el menú sale por encima", async (_, className) => {
    function Ajustes() {
      const [abiertos, setAbiertos] = useState(false);
      return (
        <Dialog open={abiertos} onOpenChange={setAbiertos}>
          <DialogTrigger>Ajustes</DialogTrigger>
          <DialogContent aria-label="Ajustes" className={className} keepMounted>
            <Opciones open={abiertos} onOpenChange={setAbiertos} />
          </DialogContent>
        </Dialog>
      );
    }
    render(<Pizarra><Ajustes /></Pizarra>);
    await abre(":fullscreen");
    await userEvent.click(boton("Ajustes"));
    await elMenuEntero();
  });

  it.each<[string, (pizarra: ReactNode) => ReactNode]>([
    ["en la página", (pizarra) => pizarra],
    ["en un Dialog", enUnDialog],
  ])("%s, los toasts salen por encima, y siguen a la vista al salir", async (_, donde) => {
    render(<ToastProvider>{donde(<Pizarra><Guardar /></Pizarra>)}</ToastProvider>);
    await userEvent.click(boton("Guardar"));
    await abre(":fullscreen");
    await seVe(() => screen.getByText("Guardada"));
    await document.exitFullscreen();
    await alSalir();
    await seVe(() => screen.getByText("Guardada"));
    await userEvent.click(boton("Cerrar"));
    await waitFor(() => {
      expect(screen.queryByText("Guardada")).not.toBeInTheDocument();
    });
  });

  it.each<[string, (subir: ReactNode) => ReactNode]>([
    ["en la página", (subir) => subir],
    ["en un Dialog", enUnDialog],
  ])("que está en un toast %s, los toasts se quedan detrás hasta salir", async (_, donde) => {
    function Subir() {
      const { toast } = useToast();
      const message = <Pizarra><Guardar /></Pizarra>;
      return <Button onClick={() => { toast({ message, duration: 0 }); }}>Subir</Button>;
    }
    render(<ToastProvider>{donde(<Subir />)}</ToastProvider>);
    await userEvent.click(boton("Subir"));
    await abre(":fullscreen");
    await userEvent.click(boton("Guardar"));
    const cerrares = screen.getAllByRole("button", { name: "Cerrar" });
    expect(cerrares).toHaveLength(2);
    expect(cerrares.filter(seToca)).toEqual([]);
    await document.exitFullscreen();
    await alSalir();
    await seVe(() => screen.getByText("Guardada"));
    await seVe(() => boton("Guardar"));
  });

  it("si desaparece, los toasts vuelven a la página", async () => {
    function Visor() {
      const [abierto, setAbierto] = useState(true);
      return abierto && <Pizarra><Guardar alGuardar={() => { setAbierto(false); }} /></Pizarra>;
    }
    render(<ToastProvider><Visor /></ToastProvider>);
    await abre(":fullscreen");
    await userEvent.click(boton("Guardar"));
    await alSalir();
    await seVe(() => screen.getByText("Guardada"));
  });

  it("que no enseña lo que lleva dentro, como un vídeo, los toasts esperan en la página", async () => {
    render(
      <ToastProvider>
        <video
          aria-label="Clase grabada"
          tabIndex={0}
          onKeyDown={(e) => { void e.currentTarget.requestFullscreen(); }}
        >
          <track kind="captions" />
        </video>
        <Guardar />
      </ToastProvider>,
    );
    await userEvent.click(boton("Guardar"));
    screen.getByLabelText("Clase grabada").focus();
    await userEvent.keyboard("f");
    await waitFor(() => {
      expect(document.querySelector("video:fullscreen")).toBeInTheDocument();
    });
    expect(document.body).toContainElement(screen.getByText("Guardada"));
    expect(screen.getByLabelText("Clase grabada")).not.toContainElement(screen.getByText("Guardada"));
    await document.exitFullscreen();
    await alSalir();
    await seVe(() => screen.getByText("Guardada"));
  });

  it("y es la página entera, todo sigue en `body`, con su letra y su tema", async () => {
    render(
      <ToastProvider>
        <Button onClick={() => { void document.documentElement.requestFullscreen(); }}>Abrir</Button>
        <Guardar />
        <Opciones />
      </ToastProvider>,
    );
    await abre("html:fullscreen");
    await userEvent.click(boton("Guardar"));
    await abreElMenuEntero();
    expect(document.body).toContainElement(screen.getByRole("menu"));
    expect(document.body).toContainElement(await seVe(() => screen.getByText("Guardada")));
  });
});
