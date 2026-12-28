/**
 * Dialog en Chromium, con teclado y puntero de confianza. A qué diálogo llega un
 * Escape y si lo cierra lo decide el navegador, y uno sintético no lo dispara; y
 * happy-dom no calcula cajas ni desplaza nada.
 */
import {
  Fragment,
  StrictMode,
  Suspense,
  createRef,
  use,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { flushSync } from "react-dom";
import { cdp, page, userEvent } from "vitest/browser";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  type AlertDialogContentProps,
} from "@/components/AlertDialog";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Tooltip } from "@/components/floating/Tooltip";
import { ToastProvider, useToast } from "@/components/Toast";
import { arbolDe } from "@/test/accesibilidad";
import { conBarra, ensanchaLaBarra } from "@/test/barra";
import { quieto } from "@/test/quieto";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from "./index";

interface CuadroProps extends AlertDialogContentProps {
  nombre: string;
  Contenido?: (props: AlertDialogContentProps) => React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function Cuadro({
  nombre,
  Contenido = DialogContent,
  open,
  defaultOpen,
  onOpenChange,
  children,
  ...props
}: CuadroProps) {
  return (
    <Dialog open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <DialogTrigger>Abrir {nombre}</DialogTrigger>
      <Contenido data-testid={nombre} {...props}>
        <DialogHeader>
          <h2>{nombre}</h2>
        </DialogHeader>
        <DialogBody>{children}</DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <button type="button">Cerrar {nombre}</button>
          </DialogClose>
        </DialogFooter>
      </Contenido>
    </Dialog>
  );
}

const boton = (name: string) => screen.getByRole("button", { name });
const pulsar = (name: string) => userEvent.click(boton(name));

/**
 * Espera a que estén abiertos justo esos, para el navegador y para React. El
 * navegador cierra primero y su evento `close` puede tardar medio segundo: hasta
 * que no dicen lo mismo no ha pasado todo.
 */
const esperarAbiertos = (...nombres: string[]) =>
  waitFor(() => {
    const cuadros = screen.getAllByRole("button", { name: /^Abrir /, hidden: true }).map((trigger) => ({
      nombre: trigger.textContent.replace("Abrir ", ""),
      enReact: trigger.getAttribute("aria-expanded") === "true",
    }));
    const enNavegador = cuadros.filter((c) =>
      screen.getByTestId(c.nombre).matches(":modal"),
    );
    expect(enNavegador.map((c) => c.nombre)).toEqual(nombres);
    expect(cuadros.filter((c) => c.enReact)).toEqual(enNavegador);
  });

it("con dos abiertos, cada Escape cierra solo el de arriba", async () => {
  render(
    <Cuadro nombre="Ficha">
      <Cuadro nombre="Aviso" Contenido={AlertDialogContent} />
    </Cuadro>,
  );
  await pulsar("Abrir Ficha");
  await pulsar("Abrir Aviso");
  await esperarAbiertos("Ficha", "Aviso");
  await userEvent.keyboard("{Escape}");
  await esperarAbiertos("Ficha");
  await userEvent.keyboard("{Escape}");
  await esperarAbiertos();
});

const MODOS = [
  { modo: "normal", opciones: {} },
  { modo: "StrictMode", opciones: { wrapper: StrictMode } },
];

it.each(MODOS)("vuelto a abrir nada más cerrarlo, sigue abierto ($modo)", async ({ opciones }) => {
  const onOpenChange = vi.fn();
  const onClose = vi.fn();
  const ficha = (open: boolean) => (
    <Cuadro nombre="Ficha" open={open} onOpenChange={onOpenChange} onClose={onClose} />
  );
  const { rerender } = render(ficha(true), opciones);
  // El navegador manda un `close` por cada cierre, cuando ya está abierto otra vez.
  let avisos = 0;
  screen.getByTestId("Ficha").addEventListener("close", () => {
    avisos += 1;
  });
  for (const open of [false, true, false, true]) rerender(ficha(open));
  await waitFor(() => {
    expect(avisos).toBe(2);
  });
  await esperarAbiertos("Ficha");
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
});

it.each(MODOS)("anidados que se abren a la vez, salen en su orden ($modo)", async ({ opciones }) => {
  const onOpenChange = vi.fn();
  const onClose = vi.fn();
  render(
    <Cuadro nombre="Lista" defaultOpen>
      <Cuadro nombre="Ficha" defaultOpen>
        <Cuadro nombre="Aviso" defaultOpen onOpenChange={onOpenChange} onClose={onClose} />
      </Cuadro>
    </Cuadro>,
    opciones,
  );
  await esperarAbiertos("Lista", "Ficha", "Aviso");
  // El navegador lleva el foco al de encima; los otros quedan inertes.
  expect(boton("Cerrar Aviso")).toHaveFocus();
  await pulsar("Cerrar Aviso");
  await esperarAbiertos("Lista", "Ficha");
  await pulsar("Cerrar Ficha");
  await esperarAbiertos("Lista");
  await pulsar("Cerrar Lista");
  await esperarAbiertos();
  expect(onOpenChange.mock.calls).toEqual([[false]]);
  expect(onClose).toHaveBeenCalledOnce();
});

/** Cinco Escapes seguidos, y después de cada uno siguen abiertos justo esos. */
async function cincoEscapesDejan(...nombres: string[]): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await userEvent.keyboard("{Escape}");
    await esperarAbiertos(...nombres);
  }
}

/**
 * Chromium agrupa los diálogos que se abren sin una pulsación de por medio, y
 * Escape recorre el grupo entero. Cada pulsación que nadie ha usado, también las
 * de los tests anteriores, deja abrir un grupo más. Estos los ocupan todos, y
 * los que se abran después por código caen juntos en el último.
 */
function ocuparGrupos(): void {
  for (let i = 0; i < 50; i += 1) {
    const relleno = document.createElement("dialog");
    relleno.className = "relleno";
    relleno.setAttribute("closedby", "none");
    document.body.append(relleno);
    relleno.showModal();
  }
}

afterEach(() => {
  for (const relleno of document.querySelectorAll(".relleno")) relleno.remove();
});

describe.each([
  { nombre: "DialogContent", Contenido: DialogContent },
  { nombre: "AlertDialogContent", Contenido: AlertDialogContent },
])("$nombre closeOnEsc={false}", ({ Contenido }) => {
  it("cinco Escapes seguidos no lo cierran; su botón, sí", async () => {
    const onOpenChange = vi.fn();
    render(
      <Cuadro
        nombre="Datos"
        Contenido={Contenido}
        closeOnEsc={false}
        onOpenChange={onOpenChange}
      />,
    );
    await pulsar("Abrir Datos");
    expect(boton("Cerrar Datos")).toHaveFocus();
    await cincoEscapesDejan("Datos");
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    await pulsar("Cerrar Datos");
    await esperarAbiertos();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("ni llama a onCancel, tampoco donde no hay `closedby`, como en Safari", async () => {
    const onCancel = vi.fn();
    render(<Cuadro nombre="Datos" Contenido={Contenido} closeOnEsc={false} onCancel={onCancel} />);
    await pulsar("Abrir Datos");
    await cincoEscapesDejan("Datos");

    const dialogo = screen.getByTestId("Datos");
    const avisos = vi.fn();
    dialogo.addEventListener("cancel", avisos);
    dialogo.removeAttribute("closedby");
    // Con un clic de por medio, que es cuando Chromium deja cancelar.
    await userEvent.click(screen.getByText("Datos"));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => {
      expect(avisos).toHaveBeenCalledOnce();
    });
    await esperarAbiertos("Datos");
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("tampoco después de pulsar el fondo, ni con el foco en <body>", async () => {
    render(
      <Cuadro
        nombre="Datos"
        Contenido={Contenido}
        closeOnEsc={false}
        closeOnBackdrop={false}
      />,
    );
    await pulsar("Abrir Datos");
    await userEvent.click(document.body, {
      position: { x: 5, y: 5 },
      force: true,
    });
    expect(boton("Cerrar Datos")).not.toHaveFocus();
    await cincoEscapesDejan("Datos");
    (document.activeElement as HTMLElement).blur();
    expect(document.body).toHaveFocus();
    await cincoEscapesDejan("Datos");
  });

  describe.each([
    { forma: "abiertos con clics", preparar: () => {}, abrir: pulsar },
    {
      forma: "abiertos por código",
      preparar: ocuparGrupos,
      abrir: (name: string) => {
        boton(name).click();
        return waitFor(() => {
          expect(screen.getByRole("button", { name, hidden: true })).toHaveAttribute("aria-expanded", "true");
        });
      },
    },
  ])("dos, $forma", ({ preparar, abrir }) => {
    beforeEach(preparar);

    it("dentro de otro normal: Escape no cierra ninguno mientras esté abierto", async () => {
      render(
        <Cuadro nombre="Ficha" Contenido={Contenido}>
          <Cuadro nombre="Aviso" Contenido={Contenido} closeOnEsc={false} />
        </Cuadro>,
      );
      await abrir("Abrir Ficha");
      await abrir("Abrir Aviso");
      await cincoEscapesDejan("Ficha", "Aviso");
      await pulsar("Cerrar Aviso");
      await esperarAbiertos("Ficha");
      await userEvent.keyboard("{Escape}");
      await esperarAbiertos();
    });

    it("con otro normal dentro: Escape cierra solo el de dentro", async () => {
      render(
        <Cuadro nombre="Ficha" Contenido={Contenido} closeOnEsc={false}>
          <Cuadro nombre="Aviso" Contenido={Contenido} />
        </Cuadro>,
      );
      await abrir("Abrir Ficha");
      await abrir("Abrir Aviso");
      await cincoEscapesDejan("Ficha");
    });
  });
});

describe("abiertos por código", () => {
  beforeEach(ocuparGrupos);

  it("dos normales: cada Escape cierra solo el de encima", async () => {
    render(
      <Cuadro nombre="Ficha" defaultOpen>
        <Cuadro nombre="Aviso" defaultOpen />
      </Cuadro>,
    );
    await esperarAbiertos("Ficha", "Aviso");
    await userEvent.keyboard("{Escape}");
    await esperarAbiertos("Ficha");
    await userEvent.keyboard("{Escape}");
    await esperarAbiertos();
  });

  it("closeOnEsc={false} dentro de otro normal, los dos a la vez al montar", async () => {
    render(
      <Cuadro nombre="Ficha" defaultOpen>
        <Cuadro nombre="Aviso" defaultOpen closeOnEsc={false} />
      </Cuadro>,
    );
    await cincoEscapesDejan("Ficha", "Aviso");
  });

  it("closeOnEsc={false} en uno de dos hermanos: al desmontarlo, Escape vuelve al otro", async () => {
    const ficha = <Cuadro key="ficha" nombre="Ficha" defaultOpen />;
    const { rerender } = render(<>{ficha}</>);
    rerender(
      <>
        {ficha}
        <Cuadro key="aviso" nombre="Aviso" defaultOpen closeOnEsc={false} />
      </>,
    );
    await cincoEscapesDejan("Ficha", "Aviso");
    rerender(<>{ficha}</>);
    await userEvent.keyboard("{Escape}");
    await esperarAbiertos();
  });
});

it("closeOnEsc cambia con el diálogo abierto, también debajo de otro", async () => {
  const dialogos = (closeOnEsc: boolean) => (
    <Cuadro nombre="Ficha" closeOnEsc={closeOnEsc}>
      <Cuadro nombre="Aviso" />
    </Cuadro>
  );
  const { rerender } = render(dialogos(true));
  await pulsar("Abrir Ficha");
  await pulsar("Abrir Aviso");
  rerender(dialogos(false));
  await cincoEscapesDejan("Ficha");
  rerender(dialogos(true));
  await userEvent.keyboard("{Escape}");
  await esperarAbiertos();
});

it("con closeOnEsc={false}, Escape sigue haciendo lo demás: vacía un campo de búsqueda", async () => {
  render(
    <Cuadro nombre="Datos" closeOnEsc={false}>
      <input type="search" aria-label="Buscar" />
    </Cuadro>,
  );
  await pulsar("Abrir Datos");
  const buscar = screen.getByRole("searchbox");
  await userEvent.type(buscar, "acta");
  await userEvent.keyboard("{Escape}");
  expect(buscar).toHaveValue("");
  await esperarAbiertos("Datos");
});

describe.each(MODOS)("controlado, si el padre no acepta el cierre ($modo)", ({ opciones }) => {
  it("sigue abierto con cinco Escapes, y cada uno lo pide una vez", async () => {
    const onOpenChange = vi.fn();
    render(<Cuadro nombre="Ficha" open onOpenChange={onOpenChange} />, opciones);
    for (let i = 1; i <= 5; i += 1) {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => {
        expect(onOpenChange).toHaveBeenCalledTimes(i);
      });
      await esperarAbiertos("Ficha");
    }
    expect(onOpenChange.mock.calls).toEqual(Array(5).fill([false]));
  });

  it("si lo acepta más tarde, sigue abierto hasta entonces", async () => {
    const onOpenChange = vi.fn();
    const ficha = (open: boolean) => (
      <Cuadro nombre="Ficha" open={open} onOpenChange={onOpenChange} />
    );
    const { rerender } = render(ficha(true), opciones);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledOnce();
    });
    await esperarAbiertos("Ficha");
    rerender(ficha(false));
    await esperarAbiertos();
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  function FichaConCambios({ dentro }: { dentro: boolean }) {
    const [abierta, setAbierta] = useState(false);
    const [pregunta, setPregunta] = useState(false);
    const aviso = (
      <Cuadro
        nombre="Aviso"
        Contenido={AlertDialogContent}
        open={pregunta}
        onOpenChange={setPregunta}
      >
        <button
          type="button"
          onClick={() => {
            setPregunta(false);
            setAbierta(false);
          }}
        >
          Descartar
        </button>
      </Cuadro>
    );
    return (
      <>
        <Cuadro
          nombre="Ficha"
          open={abierta}
          onOpenChange={(open) => {
            (open ? setAbierta : setPregunta)(true);
          }}
        >
          {dentro && aviso}
        </Cuadro>
        {!dentro && aviso}
      </>
    );
  }

  it.each([
    { sitio: "dentro de él", dentro: true },
    { sitio: "a su lado", dentro: false },
  ])("puede preguntar antes, con la pregunta $sitio", async ({ dentro }) => {
    render(<FichaConCambios dentro={dentro} />, opciones);
    await pulsar("Abrir Ficha");
    // Varias vueltas: desde la segunda, el navegador cierra sin preguntar.
    for (let i = 0; i < 4; i += 1) {
      await userEvent.keyboard("{Escape}");
      await esperarAbiertos("Ficha", "Aviso");
      // El foco está en el de encima: el otro queda inerte.
      expect(boton("Descartar")).toHaveFocus();
      if (i === 3) break;
      await userEvent.keyboard("{Escape}");
      await esperarAbiertos("Ficha");
    }
    await pulsar("Descartar");
    await esperarAbiertos();
    // La pregunta se abrió desde la ficha, que ya no está: a lo que abrió la ficha.
    expect(boton("Abrir Ficha")).toHaveFocus();
  });

  it("y la pregunta sale encima aunque el navegador tarde en avisar de que ha cerrado", async () => {
    // Avisa con el fotograma siguiente, que con el equipo ocupado puede tardar medio segundo.
    const tarde = (e: Event) => {
      if (!e.isTrusted) return;
      e.stopImmediatePropagation();
      setTimeout(() => { e.target!.dispatchEvent(new Event("close")); }, 500);
    };
    window.addEventListener("close", tarde, { capture: true });
    onTestFinished(() => { window.removeEventListener("close", tarde, { capture: true }); });
    render(<FichaConCambios dentro={false} />, opciones);
    await pulsar("Abrir Ficha");
    await esperarAbiertos("Ficha");
    // Como un Escape de los que cierran sin preguntar.
    screen.getByTestId<HTMLDialogElement>("Ficha").close();
    await esperarAbiertos("Ficha", "Aviso");
    expect(boton("Descartar")).toHaveFocus();
  });
});

describe("initialFocus", () => {
  /** `alPasar` salta cuando el primer campo gana el foco o lo pierde. */
  function ConCodigo({ alPasar, ...props }: CuadroProps & { alPasar?: () => void }) {
    const codigo = useRef<HTMLInputElement>(null);
    return (
      <Cuadro {...props} initialFocus={codigo}>
        <input aria-label="Nombre" onFocus={alPasar} onBlur={alPasar} />
        <input aria-label="Código" ref={codigo} />
      </Cuadro>
    );
  }

  it("recibe el foco al abrirse, sin que pase por el primer control", async () => {
    const alPasar = vi.fn();
    render(<ConCodigo nombre="Ficha" alPasar={alPasar} />);
    await pulsar("Abrir Ficha");
    await esperarAbiertos("Ficha");
    expect(screen.getByLabelText("Código")).toHaveFocus();
    expect(alPasar).not.toHaveBeenCalled();
  });

  it("también si se abre a la vez que el que lo contiene, o si se vuelve a abrir", async () => {
    const onOpenChange = vi.fn();
    render(
      <Cuadro nombre="Lista" defaultOpen>
        <ConCodigo nombre="Ficha" open onOpenChange={onOpenChange} />
      </Cuadro>,
    );
    await esperarAbiertos("Lista", "Ficha");
    expect(screen.getByLabelText("Código")).toHaveFocus();
    // Tantos Escapes como hagan falta para que el navegador cierre sin preguntar.
    for (let i = 1; i <= 3; i += 1) {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => {
        expect(onOpenChange).toHaveBeenCalledTimes(i);
      });
      await esperarAbiertos("Lista", "Ficha");
    }
    expect(screen.getByLabelText("Código")).toHaveFocus();
  });
});

it("si lo que lo abrió se ha borrado, onClose puede llevar el foco a otro sitio", async () => {
  function Lista() {
    const [filas, setFilas] = useState(["Atlas", "Boreal"]);
    const [fila, setFila] = useState<string | null>(null);
    const titulo = useRef<HTMLHeadingElement>(null);
    return (
      <>
        <h1 ref={titulo} tabIndex={-1}>Proyectos</h1>
        {filas.map((f) => (
          <button key={f} type="button" onClick={() => { setFila(f); }}>Borrar {f}</button>
        ))}
        <AlertDialog
          open={fila !== null}
          onOpenChange={() => {
            setFila(null);
          }}
        >
          <AlertDialogContent
            aria-label="¿Borrar?"
            onClose={() => {
              if (document.activeElement === document.body) titulo.current?.focus();
            }}
          >
            <DialogClose />
            <DialogClose asChild>
              <button type="button" onClick={() => { setFilas(filas.filter((f) => f !== fila)); }}>
                Sí, borrar
              </button>
            </DialogClose>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }
  render(<Lista />);
  await pulsar("Borrar Boreal");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => {
    expect(boton("Borrar Boreal")).toHaveFocus();
  });
  await pulsar("Borrar Boreal");
  await pulsar("Sí, borrar");
  await waitFor(() => {
    expect(screen.getByRole("heading")).toHaveFocus();
  });
});

describe.each(MODOS)("al cerrarse, el foco vuelve a lo que lo abrió ($modo)", ({ opciones }) => {
  it("también si cerrarlo lo desmonta, con otro dentro o sin él", async () => {
    function Ficha() {
      const [abierta, setAbierta] = useState(false);
      return (
        <>
          <button type="button" onClick={() => { setAbierta(true); }}>Editar</button>
          {abierta && (
            <Cuadro nombre="Ficha" open onOpenChange={setAbierta}>
              <Cuadro nombre="Aviso">
                <button type="button" onClick={() => { setAbierta(false); }}>Salir de todo</button>
              </Cuadro>
            </Cuadro>
          )}
        </>
      );
    }
    render(<Ficha />, opciones);
    const cierres = [
      () => userEvent.keyboard("{Escape}"),
      () => pulsar("Cerrar Ficha"),
      async () => {
        await pulsar("Abrir Aviso");
        await pulsar("Salir de todo");
      },
    ];
    for (const cerrar of cierres) {
      await pulsar("Editar");
      await esperarAbiertos("Ficha");
      await cerrar();
      await waitFor(() => {
        expect(screen.queryByTestId("Ficha")).not.toBeInTheDocument();
      });
      expect(boton("Editar")).toHaveFocus();
    }
  });

  it("también si al cerrarse uno se abre el siguiente", async () => {
    function Pasos() {
      const [paso, setPaso] = useState(0);
      return (
        <>
          <button type="button" onClick={() => { setPaso(1); }}>Empezar</button>
          {/* El segundo, delante: su efecto corre antes que el del primero. */}
          <Cuadro nombre="Segundo" open={paso === 2} onOpenChange={() => { setPaso(0); }} />
          <Cuadro nombre="Primero" open={paso === 1} onOpenChange={() => { setPaso(2); }} />
        </>
      );
    }
    render(<Pasos />, opciones);
    await pulsar("Empezar");
    await pulsar("Cerrar Primero");
    await esperarAbiertos("Segundo");
    await pulsar("Cerrar Segundo");
    await esperarAbiertos();
    expect(boton("Empezar")).toHaveFocus();
  });

  it("si un <Suspense> lo esconde, no tapa la página, y al volver sigue abierto", async () => {
    const onOpenChange = vi.fn();
    const onClose = vi.fn();
    let llegar: (nombre: string) => void = () => {};
    const datos = new Promise<string>((resolve) => { llegar = resolve; });
    const Datos = () => use(datos);
    function Ficha() {
      const [otra, setOtra] = useState(false);
      return (
        <>
          <button type="button">Ayuda</button>
          <Suspense>
            <Cuadro nombre="Ficha" onOpenChange={onOpenChange} onClose={onClose}>
              <button type="button" onClick={() => { setOtra(true); }}>Otra</button>
              {otra && <Datos />}
            </Cuadro>
          </Suspense>
        </>
      );
    }
    render(<Ficha />, opciones);
    await pulsar("Abrir Ficha");
    await pulsar("Otra");
    await waitFor(() => {
      expect(screen.getByTestId("Ficha")).not.toBeVisible();
    });
    await pulsar("Ayuda");
    expect(boton("Ayuda")).toHaveFocus();
    llegar("Ada");
    await esperarAbiertos("Ficha");
    expect(screen.getByRole("dialog", { name: "Ficha" })).toHaveTextContent("Ada");
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(onClose).not.toHaveBeenCalled();
    // Escape sigue siendo suyo.
    await userEvent.keyboard("{Escape}");
    await esperarAbiertos();
    expect(boton("Ayuda")).toHaveFocus();
  });
});

it("onCancel es solo el del propio diálogo, y su preventDefault() evita el cierre", async () => {
  const onCancel = vi.fn((e: React.SyntheticEvent) => {
    e.preventDefault();
  });
  const onOpenChange = vi.fn();
  render(
    <Cuadro nombre="Ficha" onCancel={onCancel} onOpenChange={onOpenChange}>
      <Cuadro nombre="Aviso" />
    </Cuadro>,
  );
  await pulsar("Abrir Ficha");
  await pulsar("Abrir Aviso");
  await userEvent.keyboard("{Escape}");
  await esperarAbiertos("Ficha");
  expect(onCancel).not.toHaveBeenCalled();
  // Con una pulsación de por medio, que es cuando el navegador deja cancelar.
  await pulsar("Abrir Aviso");
  await pulsar("Cerrar Aviso");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => {
    expect(onCancel).toHaveBeenCalledOnce();
  });
  await esperarAbiertos("Ficha");
  expect(onOpenChange.mock.calls).toEqual([[true]]);
});

/** Un clic en ese punto de la ventana, haya lo que haya. */
const pulsarEn = (x: number, y: number) =>
  userEvent.click(document.body, { position: { x, y }, force: true });

it("pulsar fuera lo cierra; en un hueco de dentro, no", async () => {
  render(<Cuadro nombre="Ficha" defaultOpen style={{ padding: 24 }} />);
  await esperarAbiertos("Ficha");
  const { left, bottom } = screen.getByTestId("Ficha").getBoundingClientRect();
  await pulsarEn(left + 12, bottom - 12);
  await esperarAbiertos("Ficha");
  await pulsarEn(left + 12, bottom + 12);
  await esperarAbiertos();
});

it("con loading no se puede pulsar ni enviar nada de dentro, tampoco con el teclado", async () => {
  const onClick = vi.fn();
  const onSubmit = vi.fn((e: React.SyntheticEvent) => {
    e.preventDefault();
  });
  const ficha = (loading: boolean) => (
    <Cuadro nombre="Ficha" open onOpenChange={onClick} loading={loading}>
      <form onSubmit={onSubmit}>
        <input aria-label="Nombre" />
      </form>
    </Cuadro>
  );
  const usarlo = async () => {
    screen.getByLabelText("Nombre").focus();
    await userEvent.keyboard("{Enter}");
    boton("Cerrar Ficha").focus();
    await userEvent.keyboard("{Enter} ");
    return [onSubmit.mock.calls.length, onClick.mock.calls.length];
  };
  const { rerender } = render(ficha(true));
  await esperarAbiertos("Ficha");
  expect(await usarlo()).toEqual([0, 0]);
  rerender(ficha(false));
  expect(await usarlo()).toEqual([1, 2]);
});

it("un diálogo abierto desde dentro de otro con loading sí se puede usar", async () => {
  render(
    <Cuadro nombre="Ficha" defaultOpen loading>
      <Cuadro nombre="Aviso" defaultOpen />
    </Cuadro>,
  );
  await esperarAbiertos("Ficha", "Aviso");
  await pulsar("Cerrar Aviso");
  await esperarAbiertos("Ficha");
});

/** Una rueda de ratón de verdad en ese punto de la ventana del test. */
async function rueda(x: number, y: number, deltaY: number): Promise<void> {
  const marco = window.frameElement!.getBoundingClientRect();
  const escala = marco.width / window.innerWidth;
  await cdp().send("Input.dispatchMouseEvent", {
    type: "mouseWheel",
    x: marco.left + x * escala,
    y: marco.top + y * escala,
    deltaX: 0,
    deltaY,
  });
}

/** Si se puede pulsar: en su centro no hay otra cosa, ni está fuera de la ventana. */
const seToca = (el: Element) => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return el.contains(document.elementFromPoint(left + width / 2, top + height / 2));
};

it("con uno abierto, la página de detrás no se desplaza ni se mueve de sitio", async () => {
  render(
    <>
      <div style={{ height: 4000 }}>Página larga</div>
      <Cuadro nombre="Ficha" />
    </>,
  );
  const pagina = document.scrollingElement!;
  const donde = () => ({ alto: pagina.scrollTop, ancho: document.body.getBoundingClientRect().width });
  boton("Abrir Ficha").focus({ preventScroll: true });
  pagina.scrollTop = 200;
  const antes = donde();
  await userEvent.keyboard("{Enter}");
  await esperarAbiertos("Ficha");
  // Sobre el fondo, sobre el diálogo y con el teclado.
  await rueda(20, 20, 300);
  await rueda(640, 400, 300);
  await userEvent.keyboard("{PageDown}");
  await new Promise((r) => setTimeout(r, 300));
  expect(donde()).toEqual(antes);

  await userEvent.keyboard("{Escape}");
  await esperarAbiertos();
  expect(donde()).toEqual(antes);
  await rueda(640, 400, 300);
  await waitFor(() => {
    expect(pagina.scrollTop).toBe(500);
  });
});

describe("mientras lo esconde tu CSS", () => {
  const onOpenChange = vi.fn();
  const onClick = vi.fn();
  beforeEach(async () => {
    onOpenChange.mockClear();
    onClick.mockClear();
    await page.viewport(390, 800);
  });
  afterEach(() => page.viewport(1280, 800));

  /** Con `.movil`, algo que tu CSS solo enseña en el móvil. */
  const conPagina = (dentro: ReactNode, esconde = "display: none") => (
    <>
      <style>{`@media (width >= 48rem) { .movil { ${esconde} } }`}</style>
      <button type="button" onClick={onClick}>Página</button>
      {dentro}
    </>
  );
  const esModal = (nombre: string) => screen.getByTestId(nombre).matches(":modal");
  /** Más de lo que tarda en dejar la página, desde que llega el cambio. */
  async function rato(): Promise<void> {
    await quieto();
    await new Promise((r) => setTimeout(r, 400));
  }
  /** La página se puede pulsar, y ni eso ni Escape lo cierran. */
  async function dejaLaPagina(nombre: string): Promise<void> {
    await waitFor(() => {
      expect(esModal(nombre)).toBe(false);
    });
    onClick.mockClear();
    await pulsar("Página");
    await userEvent.keyboard("{Escape}");
    expect(onClick).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalled();
  }
  /** Tapa la página otra vez, con el foco dentro, y se cierra con su botón. */
  async function vuelve(nombre: string): Promise<void> {
    await esperarAbiertos(nombre);
    expect(screen.getByTestId(nombre)).toContainElement(document.activeElement as HTMLElement);
    expect(onOpenChange).not.toHaveBeenCalled();
    await pulsar(`Cerrar ${nombre}`);
    await esperarAbiertos();
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  }

  it.each([
    "display: none",
    "visibility: hidden",
    "visibility: hidden; transition: visibility 0.1s",
    "@layer { visibility: hidden }",
  ])(
    "la página se puede usar, y al volver a verse sigue con lo que llevaba: `%s`",
    async (esconde) => {
      const precio = createRef<HTMLInputElement>();
      const filtros = (
        <Cuadro nombre="Filtros" className="movil" closedby="any" initialFocus={precio} onOpenChange={onOpenChange}>
          <button type="button">Borrarlos</button>
          <input ref={precio} aria-label="Precio" />
        </Cuadro>
      );
      render(conPagina(filtros, esconde));
      await pulsar("Abrir Filtros");
      await esperarAbiertos("Filtros");
      onOpenChange.mockClear();
      await userEvent.type(screen.getByLabelText("Precio"), "20");
      await page.viewport(1280, 800);
      await waitFor(() => {
        expect(boton("Abrir Filtros")).toHaveFocus();
      });
      await dejaLaPagina("Filtros");
      await page.viewport(390, 800);
      await esperarAbiertos("Filtros");
      expect(precio.current).toHaveFocus();
      expect(precio.current).toHaveValue("20");
      await vuelve("Filtros");
    },
  );

  it.each<CSSProperties>([{ display: "none" }, { contentVisibility: "hidden" }])(
    "también si se esconde lo que lo envuelve, como una página que dejas montada al pasar a otra: %o",
    async (esconde) => {
      const pagina = (style?: CSSProperties) =>
        conPagina(<div style={style}><Cuadro nombre="Ficha" defaultOpen onOpenChange={onOpenChange} /></div>);
      const { rerender } = render(pagina());
      await esperarAbiertos("Ficha");
      rerender(pagina(esconde));
      await dejaLaPagina("Ficha");
      rerender(pagina());
      await vuelve("Ficha");
    },
  );

  it("vuelve aunque esté en algo con `visibility: hidden`, como un cajón ya cerrado", async () => {
    render(
      conPagina(
        <Dialog defaultOpen onOpenChange={onOpenChange}>
          <div style={{ visibility: "hidden" }}>
            <DialogContent data-testid="Filtros" aria-label="Filtros" className="movil" />
          </div>
        </Dialog>,
      ),
    );
    await waitFor(() => {
      expect(esModal("Filtros")).toBe(true);
    });
    await page.viewport(1280, 800);
    await dejaLaPagina("Filtros");
    await page.viewport(390, 800);
    await waitFor(() => {
      expect(esModal("Filtros")).toBe(true);
    });
  });

  it.each(["display: none", "visibility: hidden"])("si se abre sin verse, espera a que se vea: `%s`", async (esconde) => {
    await page.viewport(1280, 800);
    render(conPagina(<Cuadro nombre="Filtros" className="movil" defaultOpen onOpenChange={onOpenChange} />, esconde));
    await rato();
    await dejaLaPagina("Filtros");
    await page.viewport(390, 800);
    await vuelve("Filtros");
  });

  it.each([
    ["en cuanto pierde el foco", false],
    ["y si no lo tenía, al ir a pulsar la página", true],
  ])("aunque no avise nada, como con un `:has()`: %s", async (_, sinFoco) => {
    render(
      conPagina(
        <>
          <style>{":root:has(:checked) .aparte { visibility: hidden }"}</style>
          <input type="checkbox" />
          <Cuadro nombre="Ficha" className="aparte" defaultOpen onOpenChange={onOpenChange} />
        </>,
      ),
    );
    await esperarAbiertos("Ficha");
    await rato();
    if (sinFoco) (document.activeElement as HTMLElement).blur();
    const casilla = screen.getByRole<HTMLInputElement>("checkbox");
    casilla.checked = true;
    if (sinFoco) await pulsarEn(5, 700);
    await dejaLaPagina("Ficha");
    await userEvent.click(casilla);
    await vuelve("Ficha");
  });

  it("lo que avises mientras tanto sale en la página", async () => {
    function Avisar() {
      const { toast } = useToast();
      return <button type="button" onClick={() => { toast({ message: "Guardado" }); }}>Avisar</button>;
    }
    render(
      <ToastProvider>
        <Avisar />
        {conPagina(<Cuadro nombre="Filtros" className="movil" defaultOpen onOpenChange={onOpenChange} />)}
      </ToastProvider>,
    );
    await esperarAbiertos("Filtros");
    await page.viewport(1280, 800);
    await dejaLaPagina("Filtros");
    await pulsar("Avisar");
    const aviso = await screen.findByText("Guardado");
    await quieto();
    expect(seToca(aviso)).toBe(true);
    await page.viewport(390, 800);
    await esperarAbiertos("Filtros");
    await quieto();
    expect(seToca(aviso)).toBe(true);
  });

  it("si mientras tanto lo cierra tu app, no vuelve", async () => {
    const onClose = vi.fn();
    const app = (open: boolean) =>
      conPagina(
        <Cuadro nombre="Filtros" className="movil" open={open} onOpenChange={onOpenChange} onClose={onClose} />,
      );
    const { rerender } = render(app(true));
    await esperarAbiertos("Filtros");
    await page.viewport(1280, 800);
    await dejaLaPagina("Filtros");
    expect(onClose).not.toHaveBeenCalled();
    rerender(app(false));
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
    await page.viewport(390, 800);
    await rato();
    await esperarAbiertos();
    expect(screen.getByTestId("Filtros")).not.toBeVisible();
  });

  it("si luego sueltas el foco no vuelve a su botón, ni mientras tanto ni si lo cierra tu app", async () => {
    const app = (open: boolean) =>
      conPagina(<Cuadro nombre="Filtros" className="movil" open={open} onOpenChange={onOpenChange} />);
    const { rerender } = render(app(false));
    boton("Abrir Filtros").focus();
    rerender(app(true));
    await esperarAbiertos("Filtros");
    await page.viewport(1280, 800);
    await waitFor(() => {
      expect(boton("Abrir Filtros")).toHaveFocus();
    });
    boton("Abrir Filtros").blur();
    await rato();
    rerender(app(false));
    await esperarAbiertos();
    expect(document.body).toHaveFocus();
  });

  it.each([
    { quien: "se cierra", props: { defaultOpen: true }, abiertos: [] },
    { quien: "si tu app no lo acepta, sigue abierto", props: { open: true }, abiertos: ["Filtros"] },
  ])("si mientras tanto lo cierras con `close()`, lo pide: $quien", async ({ props, abiertos }) => {
    render(conPagina(<Cuadro nombre="Filtros" className="movil" {...props} onOpenChange={onOpenChange} />));
    await esperarAbiertos("Filtros");
    await page.viewport(1280, 800);
    await dejaLaPagina("Filtros");
    screen.getByTestId<HTMLDialogElement>("Filtros").close();
    await waitFor(() => {
      expect(onOpenChange.mock.calls).toEqual([[false]]);
    });
    await rato();
    expect(esModal("Filtros")).toBe(false);
    await page.viewport(390, 800);
    await rato();
    await esperarAbiertos(...abiertos);
    expect(onOpenChange).toHaveBeenCalledOnce();
  });

  it.each(["dentro", "antes", "después"])(
    "con una pregunta encima, vuelven los dos, cada uno en su sitio: en la página va %s",
    async (sitio) => {
      function App() {
        const [pregunta, setPregunta] = useState(false);
        // Vuelve a verse más tarde que la ficha, y aun así va encima.
        const aviso = <Cuadro nombre="Aviso" className="estrecha" open={pregunta} onOpenChange={setPregunta} />;
        return (
          <>
            <style>{"@media (width >= 30rem) { .estrecha { visibility: hidden } }"}</style>
            {sitio === "antes" && aviso}
            <Cuadro nombre="Ficha" className="movil" defaultOpen onOpenChange={onOpenChange}>
              <button type="button" onClick={() => { setPregunta(true); }}>Descartar</button>
              {sitio === "dentro" && aviso}
            </Cuadro>
            {sitio === "después" && aviso}
          </>
        );
      }
      render(conPagina(<App />, "visibility: hidden"));
      const losDos = sitio === "antes" ? ["Aviso", "Ficha"] : ["Ficha", "Aviso"];
      await esperarAbiertos("Ficha");
      await pulsar("Descartar");
      await esperarAbiertos(...losDos);
      await page.viewport(1280, 800);
      await dejaLaPagina("Ficha");
      expect(esModal("Aviso")).toBe(false);
      await page.viewport(600, 800);
      await waitFor(() => {
        expect(esModal("Ficha")).toBe(true);
      });
      await page.viewport(390, 800);
      await esperarAbiertos(...losDos);
      expect(boton("Cerrar Aviso")).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await vuelve("Ficha");
    },
  );

  it.each([
    { cuando: "a la vez", foco: "Nombre" },
    { cuando: "uno desde el otro", foco: "Abrir Aviso" },
  ])("y si vuelven de golpe, con el foco donde tocaba: los abriste $cuando", async ({ cuando, foco }) => {
    const aLaVez = cuando === "a la vez";
    render(
      conPagina(
        <Cuadro nombre="Ficha" className="movil" defaultOpen onOpenChange={onOpenChange}>
          <button type="button">Nombre</button>
          <Cuadro nombre="Aviso" className="movil" defaultOpen={aLaVez} />
        </Cuadro>,
      ),
    );
    if (!aLaVez) await pulsar("Abrir Aviso");
    await esperarAbiertos("Ficha", "Aviso");
    await page.viewport(1280, 800);
    await dejaLaPagina("Ficha");
    // Sin pasar por otro campo: hay formularios que lo validan al salir.
    const pasaPor: string[] = [];
    screen.getByTestId("Ficha").addEventListener("focusin", ({ target }) => {
      pasaPor.push((target as HTMLElement).textContent);
    });
    await page.viewport(390, 800);
    await esperarAbiertos("Ficha", "Aviso");
    expect(pasaPor).toEqual([foco, "Cerrar Aviso"]);
    await pulsar("Cerrar Aviso");
    await esperarAbiertos("Ficha");
    expect(boton(foco)).toHaveFocus();
    await vuelve("Ficha");
  });

  it("si al volver a verse hay otro abierto, espera en su sitio, sin quitarle el foco", async () => {
    render(
      conPagina(
        <>
          <Cuadro nombre="Filtros" className="movil" defaultOpen onOpenChange={onOpenChange} />
          <Cuadro nombre="Ficha"><input aria-label="Precio" /></Cuadro>
        </>,
      ),
    );
    await esperarAbiertos("Filtros");
    await page.viewport(1280, 800);
    await dejaLaPagina("Filtros");
    await pulsar("Abrir Ficha");
    await userEvent.type(screen.getByLabelText("Precio"), "20");
    await page.viewport(390, 800);
    await rato();
    expect([esModal("Ficha"), esModal("Filtros")]).toEqual([true, false]);
    expect(screen.getByLabelText("Precio")).toHaveFocus();
    const donde = () => screen.getByTestId("Filtros").getBoundingClientRect().toJSON() as unknown;
    const esperando = donde();
    await userEvent.keyboard("{Escape}");
    await esperarAbiertos("Filtros");
    expect(donde()).toEqual(esperando);
    await vuelve("Filtros");
  });

  it.each([
    ["con Escape", () => userEvent.keyboard("{Escape}")],
    ["al pulsar fuera", () => pulsarEn(5, 5)],
    ["con su botón", () => pulsar("Cerrar Ficha")],
  ])("si se esconde solo el de encima, el de debajo se puede usar, y se cierra %s", async (_, cierra) => {
    render(
      conPagina(
        <Cuadro nombre="Ficha" closedby="any" defaultOpen onOpenChange={onOpenChange}>
          <style>{"@keyframes entra { from { opacity: 0 } } .entra { animation: entra 0.2s }"}</style>
          <p className="entra" style={{ animationTimeline: "scroll()" }}>Según se desplaza</p>
          <p className="entra" style={{ animationPlayState: "paused" }}>Parada</p>
          <button type="button" className="entra">Nombre</button>
          <Cuadro nombre="Filtros" className="movil" />
        </Cuadro>,
      ),
    );
    await pulsar("Abrir Filtros");
    await esperarAbiertos("Ficha", "Filtros");
    const ficha = screen.getByTestId("Ficha");
    const seVen = () =>
      [ficha, screen.getByText("Parada"), boton("Nombre")].map((el) => getComputedStyle(el).opacity);
    const comoEstaba = ["1", "0", "1"];
    await expect.poll(seVen).toEqual(comoEstaba);
    // Al apartar el otro, a este hay que abrirlo otra vez: que no parpadee, ni lo de dentro, y que el
    // foco no pase por otro campo. Al volver el otro, con su fundido, a este no se le toca.
    const alAbrirse: string[][] = [];
    const observa = new MutationObserver(() => { alAbrirse.push(seVen()); });
    observa.observe(ficha, { attributeFilter: ["open"] });
    const enNombre = vi.fn();
    boton("Nombre").addEventListener("focus", enNombre);
    await page.viewport(1280, 800);
    await waitFor(() => {
      expect(esModal("Filtros")).toBe(false);
    });
    expect(esModal("Ficha")).toBe(true);
    expect(boton("Abrir Filtros")).toHaveFocus();
    const filtros = screen.getByTestId("Filtros");
    const alVolver: string[] = [];
    const elOtro = new MutationObserver(() => { alVolver.push(getComputedStyle(filtros).opacity); });
    elOtro.observe(filtros, { attributeFilter: ["open"] });
    await page.viewport(390, 800);
    await esperarAbiertos("Ficha", "Filtros");
    expect(boton("Cerrar Filtros")).toHaveFocus();
    elOtro.disconnect();
    expect(alVolver).toEqual(["0"]);
    observa.disconnect();
    expect(alAbrirse).toEqual([comoEstaba]);
    expect(enNombre).not.toHaveBeenCalled();
    await page.viewport(1280, 800);
    await waitFor(() => {
      expect(esModal("Filtros")).toBe(false);
    });
    expect(onOpenChange).not.toHaveBeenCalled();
    await cierra();
    await esperarAbiertos();
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  it.each([["movil", "ancho"], ["ancho", "movil"]])(
    "con uno para el móvil y otro para el escritorio que se abren a la vez, manda el que se ve: %s y %s",
    async (...orden) => {
      function App() {
        const [open, setOpen] = useState(false);
        const cambia = (abierto: boolean) => { onOpenChange(abierto); setOpen(abierto); };
        return orden.map((cual) => (
          <Cuadro key={cual} nombre={cual} className={cual} open={open} onOpenChange={cambia} />
        ));
      }
      render(conPagina(<><style>{"@media (width < 48rem) { .ancho { display: none } }"}</style><App /></>));
      const tieneElFoco = (cual: string) =>
        waitFor(() => {
          expect(screen.getByTestId(cual)).toContainElement(document.activeElement as HTMLElement);
        });
      await pulsar("Abrir movil");
      await tieneElFoco("movil");
      await page.viewport(1280, 800);
      await tieneElFoco("ancho");
      await page.viewport(390, 800);
      await tieneElFoco("movil");
      await userEvent.keyboard("{Escape}");
      await esperarAbiertos();
      expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
      expect(boton("Abrir movil")).toHaveFocus();
    },
  );

  it("y vuelve aunque no avise nada, como con un `:has()`", async () => {
    render(
      <>
        <style>{":root:has(:checked) .aparte { visibility: hidden }"}</style>
        <Cuadro nombre="Ficha" defaultOpen>
          <input type="checkbox" />
          <Cuadro nombre="Filtros" className="aparte" defaultOpen onOpenChange={onOpenChange} />
        </Cuadro>
      </>,
    );
    await esperarAbiertos("Ficha", "Filtros");
    await quieto();
    const casilla = screen.getByRole<HTMLInputElement>("checkbox");
    casilla.checked = true;
    await waitFor(() => {
      expect(esModal("Filtros")).toBe(false);
    });
    await rato();
    casilla.checked = false;
    await esperarAbiertos("Ficha", "Filtros");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("si se esconde solo el de debajo, sigue ahí hasta que se cierra el de encima", async () => {
    render(
      conPagina(
        <>
          <Cuadro nombre="Filtros" className="movil" defaultOpen onOpenChange={onOpenChange} />
          <Cuadro nombre="Aviso" defaultOpen />
        </>,
      ),
    );
    await esperarAbiertos("Filtros", "Aviso");
    await page.viewport(1280, 800);
    await rato();
    await esperarAbiertos("Filtros", "Aviso");
    await pulsar("Cerrar Aviso");
    await dejaLaPagina("Filtros");
  });

  describe("si es para preguntar algo encima, no se mueve de su sitio", () => {
    /** Abre «Aviso», que esconde «Ficha», y lo cierra. */
    async function alVolver(): Promise<void> {
      await esperarAbiertos("Ficha");
      await quieto();
      const ficha = screen.getByTestId("Ficha");
      const onClose = vi.fn();
      ficha.addEventListener("close", onClose);
      await pulsar("Descartar");
      await esperarAbiertos("Ficha", "Aviso");
      await waitFor(() => {
        expect(ficha).not.toBeVisible();
      });
      await rato();
      await pulsar("Cerrar Aviso");
      await rato();
      await esperarAbiertos("Ficha");
      expect(ficha).toBeVisible();
      expect(onClose).not.toHaveBeenCalled();
      expect(onOpenChange).not.toHaveBeenCalled();
    }

    it.each(["", "transition: visibility 0.1s 0.5s"])("si lo aparta tu CSS con `:has()`: `%s`", async (css) => {
      function App() {
        const [pregunta, setPregunta] = useState(false);
        return (
          <>
            <style>{`.debajo { ${css} } :root:has(.encima:modal) .debajo { visibility: hidden }`}</style>
            <Cuadro nombre="Ficha" className="debajo" defaultOpen onOpenChange={onOpenChange}>
              <button type="button" onClick={() => { setPregunta(true); }}>Descartar</button>
            </Cuadro>
            <Cuadro nombre="Aviso" className="encima" open={pregunta} onOpenChange={setPregunta} />
          </>
        );
      }
      render(<App />);
      await alVolver();
    });

    it("si lo aparta tu app, y tarda un poco en volver a enseñarlo", async () => {
      function App() {
        const [pregunta, setPregunta] = useState(false);
        const [aparta, setAparta] = useState(false);
        return (
          <>
            <Cuadro nombre="Ficha" className={aparta ? "ig-hidden" : undefined} defaultOpen onOpenChange={onOpenChange}>
              <button type="button" onClick={() => { setPregunta(true); setAparta(true); }}>Descartar</button>
            </Cuadro>
            <Cuadro
              nombre="Aviso"
              open={pregunta}
              onOpenChange={(open) => {
                setPregunta(open);
                setTimeout(() => { flushSync(() => { setAparta(open); }); }, 50);
              }}
            />
          </>
        );
      }
      render(<App />);
      await alVolver();
    });
  });

  it("si queda a la vista algo de dentro, sigue tapando la página", async () => {
    render(
      conPagina(
        <Cuadro nombre="Filtros" className="movil" defaultOpen onOpenChange={onOpenChange}>
          <p style={{ visibility: "visible" }}>Guardando…</p>
        </Cuadro>,
        "visibility: hidden",
      ),
    );
    await esperarAbiertos("Filtros");
    await page.viewport(1280, 800);
    await rato();
    await esperarAbiertos("Filtros");
  });

  it("y si solo se esconde para un lector de pantalla", async () => {
    const app = (tapada: boolean) => (
      <div aria-hidden={tapada}><Cuadro nombre="Ficha" defaultOpen onOpenChange={onOpenChange} /></div>
    );
    const { rerender } = render(app(false));
    await esperarAbiertos("Ficha");
    await quieto();
    rerender(app(true));
    await page.viewport(1280, 800);
    await rato();
    await esperarAbiertos("Ficha");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("uno que tarda en aparecer la tapa cuando se ve", async () => {
    render(
      <>
        <style>{"@keyframes tarda { 0%, 50% { visibility: hidden } } .tarda[open] { animation: tarda 1s }"}</style>
        <Cuadro nombre="Ficha" className="tarda" defaultOpen onOpenChange={onOpenChange} />
      </>,
    );
    await rato();
    await vuelve("Ficha");
  });
});

describe("el nombre, para un lector de pantalla", () => {
  afterEach(() => page.viewport(1280, 800));

  // Al acabar la animación de abrir se vuelve a mirar: sin esperarla, haría pasar lo que venga detrás.
  async function abre(contenido: ReactNode) {
    render(conBarra(<Dialog defaultOpen><DialogContent>{contenido}</DialogContent></Dialog>));
    await quieto();
  }
  const conTitulo = (titulo: ReactNode) => abre(<DialogHeader>{titulo}<DialogClose /></DialogHeader>);
  const nombre = async () => {
    const [dialogo = ""] = await arbolDe(await screen.findByRole("dialog"));
    return /^dialog "([^"]*)"/.exec(dialogo)?.[1]?.trim();
  };

  const segunElAncho = (esconde: string, consulta = "@media") => (
    <style>{`${consulta} (width < 40rem) { .largo { ${esconde} } } ${consulta} (width >= 40rem) { .corto { ${esconde} } }`}</style>
  );
  const TITULOS = (
    <>
      <h2 className="largo">Editar el perfil de Ana</h2>
      <h2 className="corto">Editar</h2>
    </>
  );

  it.each([
    [400, "Editar"],
    [1280, "Editar el perfil de Ana"],
  ])("a %i px, el título que dejan ver los estilos", async (ancho, titulo) => {
    await page.viewport(ancho, 800);
    await conTitulo(<>{segunElAncho("display: none")}{TITULOS}</>);
    expect(await nombre()).toBe(titulo);
  });

  it.each(["display: none", "visibility: hidden"])("si el ancho cambia con él abierto, el que se ve ahora: `%s`", async (esconde) => {
    await conTitulo(<>{segunElAncho(esconde)}{TITULOS}</>);
    expect(await nombre()).toBe("Editar el perfil de Ana");
    await page.viewport(400, 800);
    await expect.poll(nombre).toBe("Editar");
    await page.viewport(1280, 800);
    await expect.poll(nombre).toBe("Editar el perfil de Ana");
  });

  it("también si es el ancho de un contenedor de la página", async () => {
    await conTitulo(<>{segunElAncho("display: none", "@container")}{TITULOS}</>);
    expect(await nombre()).toBe("Editar el perfil de Ana");
    ensanchaLaBarra();
    await expect.poll(nombre).toBe("Editar");
  });

  it("y el mensaje de un `AlertDialog`, igual", async () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent aria-label="Borrar">
          {segunElAncho("display: none")}
          <AlertDialogBody className="largo">Se borran los tres ficheros, y no se pueden recuperar.</AlertDialogBody>
          <AlertDialogBody className="corto">Se borran tres ficheros.</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    await quieto();
    const dialogo = screen.getByRole("alertdialog");
    expect(dialogo).toHaveAccessibleDescription("Se borran los tres ficheros, y no se pueden recuperar.");
    await page.viewport(400, 800);
    await waitFor(() => {
      expect(dialogo).toHaveAccessibleDescription("Se borran tres ficheros.");
    });
  });

  /**
   * Una casilla, y tu CSS enseña `.borrar` o `.mover`. Miden lo mismo: al cambiar no se mueve nada.
   * Tampoco hay transiciones, que avisarían al acabar.
   */
  const segunLaCasilla = (esconde: string) => (
    <>
      <style>{`dialog:has(:checked) .borrar, dialog:not(:has(:checked)) .mover { ${esconde} } * { transition: none !important }`}</style>
      <input type="checkbox" aria-label="Moverlo a otra carpeta" />
    </>
  );
  const Mover = () => <p className="mover">Mover</p>;
  describe.each([
    ["dos títulos", <DialogHeader key="1"><h2 className="borrar">Borrar</h2><h2 className="mover">Mover</h2></DialogHeader>],
    ["dos cabeceras", <Fragment key="1"><DialogHeader className="borrar">Borrar</DialogHeader><DialogHeader className="mover">Mover</DialogHeader></Fragment>],
    ["un título y lo que pinta un componente", <DialogHeader key="1"><h2 className="borrar">Borrar</h2><Mover /></DialogHeader>],
  ])("si una casilla cambia cuál de %s se ve, el que se ve", (_, titulos) => {
    it.each(["display: none", "visibility: hidden"])("con `%s`", async (esconde) => {
      await abre(<>{titulos}{segunLaCasilla(esconde)}</>);
      expect(await nombre()).toBe("Borrar");
      // Desde el código, que no avisa de nada.
      screen.getByRole<HTMLInputElement>("checkbox").checked = true;
      await expect.poll(nombre).toBe("Mover");
    });
  });

  it("y si cambia cuál de dos mensajes se ve, igual", async () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent aria-label="El archivo">
          <AlertDialogBody className="borrar">Se borrará el archivo.</AlertDialogBody>
          <div className="mover"><AlertDialogBody>Se moverá el archivo.</AlertDialogBody></div>
          {segunLaCasilla("visibility: hidden")}
        </AlertDialogContent>
      </AlertDialog>,
    );
    await quieto();
    const dialogo = screen.getByRole("alertdialog");
    expect(dialogo).toHaveAccessibleDescription("Se borrará el archivo.");
    await userEvent.click(screen.getByRole("checkbox"));
    await waitFor(() => {
      expect(dialogo).toHaveAccessibleDescription("Se moverá el archivo.");
    });
  });

  // Lo que se mira a ratos no se acaba: un test tuyo con `runAllTimers` daría un error.
  it.each([
    ["abierto y con dos títulos, mira a ratos cuál se ve", true, TITULOS, true],
    ["cerrado, con dos títulos y dos mensajes montados, no", false, TITULOS, false],
    ["con un título y su ×, tampoco", true, <h2 key="1">Editar</h2>, false],
    ["con lo que pinta un componente y la ×, tampoco", true, <Mover key="1" />, false],
    ["con un título, un botón con su ayuda y la ×, tampoco", true, <Fragment key="1"><h2>Editar</h2><Tooltip content="Hace otro igual"><Button>Duplicar</Button></Tooltip></Fragment>, false],
  ])("%s", async (_, open, titulo, mira) => {
    const puestos = vi.spyOn(window, "setInterval");
    const quitados = vi.spyOn(window, "clearInterval");
    onTestFinished(() => { vi.restoreAllMocks(); });
    const app = (abierto: boolean) => (
      <Dialog open={abierto}>
        <DialogContent keepMounted>
          <DialogHeader>{titulo}<DialogClose /></DialogHeader>
          <DialogBody>Su foto y su correo.</DialogBody>
          {!open && <DialogBody>Y su teléfono.</DialogBody>}
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(app(open));
    await quieto();
    const activos = () => {
      const fuera = quitados.mock.calls.map(([id]) => id);
      return puestos.mock.results.filter(({ value }) => !fuera.includes(value as number)).length;
    };
    expect(activos()).toBe(mira ? 1 : 0);
    rerender(app(false));
    expect(activos()).toBe(0);
  });

  /** Enseña uno de los dos. Al cambiar se pinta él, y no lo que lleva dentro. */
  function Pasos({ como, children }: { como: (oculto: boolean) => HTMLAttributes<HTMLElement>; children: [ReactNode, ReactNode] }) {
    const [segundo, setSegundo] = useState(false);
    return (
      <>
        <style>{"@keyframes salir { to { visibility: hidden } }"}</style>
        <div {...como(segundo)}>{children[0]}</div>
        <div {...como(!segundo)}>{children[1]}</div>
        <button type="button" onClick={() => { setSegundo(true); }}>Seguir</button>
      </>
    );
  }
  it.each<[string, (oculto: boolean) => HTMLAttributes<HTMLElement>]>([
    ["`inert`", (inert) => ({ inert })],
    ["`aria-hidden`", (oculto) => ({ "aria-hidden": oculto })],
    ["una transición", (oculto) => ({ style: { visibility: oculto ? "hidden" : "visible", transition: "visibility 100ms" } })],
    ["una animación", (oculto) => ({ style: oculto ? { animation: "salir 100ms forwards" } : {} })],
  ])("si un componente de alrededor esconde una cabecera con %s, el de la otra", async (_, como) => {
    await abre(
      <Pasos como={como}>
        <DialogHeader><h2>Tus datos</h2></DialogHeader>
        <DialogHeader><h2>El pago</h2></DialogHeader>
      </Pasos>,
    );
    expect(await nombre()).toBe("Tus datos");
    await pulsar("Seguir");
    await expect.poll(nombre).toBe("El pago");
  });

  it("si llega después un trozo del título, también cuenta", async () => {
    let llegar: (texto: string) => void = () => {};
    const datos = new Promise<string>((resolve) => { llegar = resolve; });
    function Verbo() {
      const [verbo, setVerbo] = useState<string>();
      useEffect(() => { void datos.then(setVerbo); }, []);
      return verbo ?? <progress />;
    }
    await conTitulo(<><p><Verbo /></p><p>a Ana</p></>);
    expect(await nombre()).toBe("a Ana");
    llegar("Editar");
    await expect.poll(nombre).toBe("Editar a Ana");
  });

  it("una cabecera que se ha quitado no vuelve a dárselo", async () => {
    const pinta = (cabecera: ReactNode) => <Dialog defaultOpen><DialogContent>{cabecera}</DialogContent></Dialog>;
    const { rerender } = render(pinta(<DialogHeader>Tus datos</DialogHeader>));
    await quieto();
    const dialogo = screen.getByRole("dialog");
    rerender(pinta(null));
    expect(dialogo).not.toHaveAttribute("aria-labelledby");
    dialogo.dataset.paso = "2";
    await page.viewport(400, 800);
    await new Promise((r) => setTimeout(r, 50));
    expect(dialogo).not.toHaveAttribute("aria-labelledby");
  });

  it.each([
    ["otro encabezado", <Fragment key="1"><h2>Editar a Ana</h2><h2 inert>Borrador</h2></Fragment>],
    ["el único encabezado", <Fragment key="1"><h2 inert>Borrador</h2>Editar a <b>Ana</b></Fragment>],
    ["un trozo del texto", <Fragment key="1">Editar a Ana <span inert>Borrador</span></Fragment>],
    ["un encabezado con `content-visibility`", <Fragment key="1"><div style={{ contentVisibility: "hidden" }}><h2>Borrador</h2></div><p>Editar a Ana</p></Fragment>],
  ])("sin lo que el navegador no lee: %s", async (_, titulo) => {
    await conTitulo(titulo);
    expect(await nombre()).toBe("Editar a Ana");
  });

  const invisible = { visibility: "hidden" } as const;
  const visible = { visibility: "visible" } as const;
  it.each([
    ["un encabezado", <Fragment key="1"><div style={invisible}>Borrador <h2 style={visible}>Editar a Ana</h2></div><p>Cambia su foto</p></Fragment>],
    ["un encabezado, y otro que no", <Fragment key="1"><div style={invisible}><h2>Borrador</h2><h2 style={visible}>Editar a Ana</h2></div><p>Cambia su foto</p></Fragment>],
    ["un texto, junto a un componente", <Fragment key="1"><div style={invisible}><b style={visible}>Editar a Ana</b></div><Badge>Nuevo</Badge></Fragment>],
  ])("lo que se ve dentro de algo invisible cuenta: %s", async (_, titulo) => {
    await conTitulo(titulo);
    expect(await nombre()).toBe("Editar a Ana");
  });

  it("y dentro de una cabecera invisible, también", async () => {
    await abre(
      <>
        <DialogHeader style={invisible}><h2>Borrador</h2><h2 style={visible}>Editar a Ana</h2></DialogHeader>
        <DialogHeader style={invisible}>Guardar <i hidden style={visible}>todo</i></DialogHeader>
      </>,
    );
    expect(await nombre()).toBe("Editar a Ana");
  });
});

describe("caja", () => {
  afterEach(() => page.viewport(1280, 800));

  it.each([
    [1280, [384, 512, 768, 1024]],
    [320, [288, 288, 288, 288]],
  ])("`size` da el ancho, haya lo que haya dentro (ventana de %i px)", async (ventana, anchos) => {
    await page.viewport(ventana, 600);
    const ancho = (size: "sm" | "md" | "lg" | "xl" | "full") => {
      const { unmount } = render(
        <Dialog defaultOpen>
          <DialogContent size={size} aria-label="Ficha">Hola</DialogContent>
        </Dialog>,
      );
      const { width } = screen.getByRole("dialog").getBoundingClientRect();
      unmount();
      return width;
    };
    expect((["sm", "md", "lg", "xl"] as const).map(ancho)).toEqual(anchos);
    expect(ancho("full")).toBe(document.body.getBoundingClientRect().width);
  });

  const condiciones = Array.from({ length: 30 }, (_, i) => <p key={i}>Condición {i + 1}</p>);
  const pie = (
    <DialogFooter>
      <Button>Cancelar</Button>
      <Button>Guardar</Button>
    </DialogFooter>
  );

  it.each([
    ["un formulario lleva dentro el cuerpo y el pie", 600, true, <form key="f"><DialogBody>{condiciones}</DialogBody>{pie}</form>],
    ["no hay DialogBody", 600, false, <div key="s">{condiciones}{pie}</div>],
    ["la ventana es baja", 300, false, <Fragment key="b"><DialogBody>{condiciones}</DialogBody>{pie}</Fragment>],
  ])("si no cabe y %s, se llega a «Guardar» con la rueda", async (_, alto, fijo, contenido) => {
    await page.viewport(320, alto);
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <h2>Condiciones</h2>
            <DialogClose />
          </DialogHeader>
          {contenido}
        </DialogContent>
      </Dialog>,
    );
    // Con el pie fijo está a la vista desde el principio, y la cabecera no se va.
    expect(seToca(boton("Guardar"))).toBe(fijo);
    await rueda(160, alto / 2, 3000);
    await waitFor(() => {
      expect(seToca(boton("Guardar"))).toBe(true);
      expect(seToca(screen.getByText("Condición 30"))).toBe(true);
    });
    expect(seToca(screen.getByText("Condiciones"))).toBe(fijo);
  });

  it.each([
    ["sola", null],
    ["con ×", <DialogClose key="x" />],
  ])("una frase con negrita va seguida en la cabecera, %s", (_, cerrar) => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            Editar a <b>Ana</b> y a <b>Luis</b>
            {cerrar}
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const [ana, luis] = ["Ana", "Luis"].map((nombre) => screen.getByText(nombre).getBoundingClientRect());
    // Entre las dos solo cabe « y a ».
    expect((luis?.left ?? 0) - (ana?.right ?? 0)).toBeLessThan(40);
  });

  it("la × no se encoge con un título largo, y si lleva texto cabe entero", async () => {
    await page.viewport(320, 600);
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <h2>Un título que no cabe en una sola línea</h2>
            <DialogClose />
          </DialogHeader>
          <DialogFooter>
            <DialogClose>Volver sin guardar</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const { width, height } = boton("Cerrar").getBoundingClientRect();
    expect([width, height]).toEqual([32, 32]);
    const volver = boton("Volver sin guardar");
    expect(volver.scrollWidth).toBe(volver.clientWidth);
  });

  it("en un móvil, los botones del pie que no caben pasan a otra línea", async () => {
    await page.viewport(320, 600);
    render(
      <Dialog defaultOpen>
        <DialogContent aria-label="Borrador">
          <DialogFooter>
            <Button>Cancelar</Button>
            <Button>Guardar borrador</Button>
            <Button>Guardar y cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const dialogo = screen.getByRole("dialog").getBoundingClientRect();
    for (const el of screen.getAllByRole("button")) {
      const { left, right } = el.getBoundingClientRect();
      expect.soft(left, el.textContent).toBeGreaterThan(dialogo.left);
      expect.soft(right, el.textContent).toBeLessThan(dialogo.right);
    }
  });
});
