import { describe, it, expect, vi } from "vitest";
import { createRef, useLayoutEffect } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog } from "./Dialog";
import { DialogContent } from "./DialogContent";
import { DialogTrigger } from "./DialogTrigger";
import { DialogHeader } from "./DialogHeader";
import { DialogBody } from "./DialogBody";
import { DialogFooter } from "./DialogFooter";
import { DialogClose } from "./DialogClose";

// D6 (beta.24): Dialog ahora es el Provider; el `<dialog>` real es
// DialogContent. Todos los tests usan el patrón compound canónico.
describe("DialogContent", () => {
  it("aplica ig-dialog y por defecto no añade clase de tamaño cuando size=md", () => {
    render(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("m")).toHaveClass("ig-dialog");
  });

  describe.each(["sm", "lg", "xl", "full"] as const)("size=%s", (s) => {
    it(`aplica clase ig-dialog-${s}`, () => {
      render(
        <Dialog open={false} onOpenChange={vi.fn()}>
          <DialogContent size={s} data-testid="m">
            <DialogBody>x</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      expect(screen.getByTestId("m")).toHaveClass(`ig-dialog-${s}`);
    });
  });

  describe.each([
    ["blur", "ig-dialog-backdrop-blur"],
    ["none", "ig-dialog-backdrop-none"],
  ] as const)("backdrop=%s", (b, klass) => {
    it(`aplica clase ${klass}`, () => {
      render(
        <Dialog open={false} onOpenChange={vi.fn()}>
          <DialogContent backdrop={b} data-testid="m">
            <DialogBody>x</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      expect(screen.getByTestId("m")).toHaveClass(klass);
    });
  });

  it("llama showModal cuando open pasa a true", () => {
    const spy = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    const { rerender } = render(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(spy).not.toHaveBeenCalled();
    rerender(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it("llama close cuando open pasa a false", () => {
    const closeSpy = vi.spyOn(HTMLDialogElement.prototype, "close");
    const { rerender } = render(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    rerender(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(closeSpy).toHaveBeenCalled();
    closeSpy.mockRestore();
  });

  it("dispara onOpenChange cuando el dialog se cierra por su cuenta", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    act(() => {
      screen.getByTestId<HTMLDialogElement>("m").close();
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("dispara onOpenChange al click en el backdrop (target === dialog)", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent data-testid="m">
          <DialogBody>contenido</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByTestId("m");
    fireEvent.click(dialog); // click sobre el propio dialog (backdrop)
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("no dispara onOpenChange al click dentro del contenido", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogBody>
            <button>dentro</button>
          </DialogBody>
        </DialogContent>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole("button", { name: /dentro/i }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("closeOnBackdrop=false ignora click en el backdrop", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent closeOnBackdrop={false} data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    fireEvent.click(screen.getByTestId("m"));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  // H-02 (RC1 gate review): drag-out parity tracking. Mantenido en
  // DialogContent post-D6 refactor (la lógica del backdrop click vive
  // ahí ahora, no en el Provider).
  describe("H-02 drag-out parity", () => {
    it("pointerdown en contenido + pointerup en backdrop NO cierra (drag-out)", () => {
      const onOpenChange = vi.fn();
      render(
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent data-testid="m">
            <DialogBody>texto seleccionable largo</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      const dialog = screen.getByTestId("m");
      const body = screen.getByText("texto seleccionable largo");
      fireEvent.pointerDown(body);
      fireEvent.pointerUp(dialog);
      fireEvent.click(dialog, { target: dialog });
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it("backdrop click puro (pointerdown + click ambos en dialog) sigue cerrando", () => {
      const onOpenChange = vi.fn();
      render(
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent data-testid="m">
            <DialogBody>contenido</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      const dialog = screen.getByTestId("m");
      fireEvent.pointerDown(dialog);
      fireEvent.click(dialog, { target: dialog });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    // Codex P2 sobre PR #72: consumer puede pasar onPointerDown/onClick;
    // los wrappers internos los chainean.
    // Codex P2 sobre PR #86: el handler interno onClose del wrapper
    // shadowea el del consumer si no se chainea. Patrón paralelo a
    // onPointerDown/onClick: consumer primero, luego nuestra lógica.
    it("chain consumer onClose sin shadowearlo", () => {
      const consumerOnClose = vi.fn();
      const onOpenChange = vi.fn();
      render(
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent onClose={consumerOnClose} data-testid="m">
            <DialogBody>x</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      act(() => {
        screen.getByTestId<HTMLDialogElement>("m").close();
      });
      expect(consumerOnClose).toHaveBeenCalledOnce();
      // Y la lógica interna sigue corriendo (setOpen → onOpenChange).
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("chain consumer onPointerDown sin shadowearlo", () => {
      const consumerOnPointerDown = vi.fn();
      render(
        <Dialog open onOpenChange={vi.fn()}>
          <DialogContent
            onPointerDown={consumerOnPointerDown}
            data-testid="m"
          >
            <DialogBody>x</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      fireEvent.pointerDown(screen.getByTestId("m"));
      expect(consumerOnPointerDown).toHaveBeenCalledOnce();
    });

    it("chain consumer onClick sin shadowearlo (cierra después)", () => {
      const consumerOnClick = vi.fn();
      const onOpenChange = vi.fn();
      render(
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent onClick={consumerOnClick} data-testid="m">
            <DialogBody>x</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      const dialog = screen.getByTestId("m");
      fireEvent.pointerDown(dialog);
      fireEvent.click(dialog, { target: dialog });
      expect(consumerOnClick).toHaveBeenCalledOnce();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("consumer onClick con preventDefault bloquea el close", () => {
      const onOpenChange = vi.fn();
      render(
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent
            onClick={(e) => {
              e.preventDefault();
            }}
            data-testid="m"
          >
            <DialogBody>x</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      const dialog = screen.getByTestId("m");
      fireEvent.pointerDown(dialog);
      fireEvent.click(dialog, { target: dialog });
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it("pointerdownTargetRef se resetea entre interacciones", () => {
      const onOpenChange = vi.fn();
      render(
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent data-testid="m">
            <DialogBody>texto</DialogBody>
          </DialogContent>
        </Dialog>,
      );
      const dialog = screen.getByTestId("m");
      const body = screen.getByText("texto");
      // Drag-out (no cierra).
      fireEvent.pointerDown(body);
      fireEvent.pointerUp(dialog);
      fireEvent.click(dialog, { target: dialog });
      expect(onOpenChange).not.toHaveBeenCalled();
      // Backdrop click puro tras reset.
      fireEvent.pointerDown(dialog);
      fireEvent.click(dialog, { target: dialog });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  // React hace subir `onClose` por el árbol, aunque el `close` nativo no burbujee.
  it.each([
    [
      "Dialog",
      <Dialog key="d" defaultOpen>
        <DialogContent>
          <DialogClose>Cerrar el de dentro</DialogClose>
        </DialogContent>
      </Dialog>,
    ],
    [
      "<dialog> de la app",
      <dialog
        key="n"
        ref={(dialog) => {
          dialog?.showModal();
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.closest("dialog")?.close();
          }}
        >
          Cerrar el de dentro
        </button>
      </dialog>,
    ],
  ])("cerrar un %s que está dentro no cierra el de fuera", async (_, dentro) => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onClose = vi.fn();
    render(
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent data-testid="fuera" onClose={onClose}>
          {dentro}
        </DialogContent>
      </Dialog>,
    );
    const boton = screen.getByText("Cerrar el de dentro");
    const interior = boton.closest("dialog");
    expect(interior).toHaveAttribute("open");
    await user.click(boton);
    await waitFor(() => {
      expect(interior).not.toHaveAttribute("open");
    });
    expect(screen.getByTestId("fuera")).toHaveAttribute("open");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closeOnEsc=false bloquea el evento cancel", () => {
    render(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogContent closeOnEsc={false} data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByTestId("m");
    const cancelEvent = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancelEvent);
    expect(cancelEvent.defaultPrevented).toBe(true);
  });

  it("el cancel de un <input type=file> que lleva dentro no lo cierra", () => {
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent onCancel={onCancel}>
          <input type="file" aria-label="Fichero" />
        </DialogContent>
      </Dialog>,
    );
    fireEvent(screen.getByLabelText("Fichero"), new Event("cancel", { bubbles: true }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closeOnEsc=false lleva closedby="none"; por defecto, el del consumer o ninguno', () => {
    render(
      <>
        <Dialog>
          <DialogContent data-testid="normal" />
        </Dialog>
        <Dialog>
          <DialogContent data-testid="fijo" closeOnEsc={false} closedby="any" />
        </Dialog>
        <Dialog>
          <DialogContent data-testid="consumer" closedby="any" />
        </Dialog>
      </>,
    );
    expect(screen.getByTestId("normal")).not.toHaveAttribute("closedby");
    expect(screen.getByTestId("fijo")).toHaveAttribute("closedby", "none");
    expect(screen.getByTestId("consumer")).toHaveAttribute("closedby", "any");
  });

  it('el que tiene debajo lleva closedby="none" mientras tanto, y luego recupera el suyo', () => {
    const dialogos = (abierto: boolean) => (
      <Dialog open onOpenChange={vi.fn()}>
        <DialogContent data-testid="debajo" closedby="any">
          <Dialog open={abierto} onOpenChange={vi.fn()}>
            <DialogContent closeOnEsc={false} />
          </Dialog>
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(dialogos(false));
    const debajo = screen.getByTestId("debajo");
    expect(debajo).toHaveAttribute("closedby", "any");
    rerender(dialogos(true));
    expect(debajo).toHaveAttribute("closedby", "none");
    rerender(dialogos(false));
    expect(debajo).toHaveAttribute("closedby", "any");
  });

  it("forwarda ref al <dialog>", () => {
    const ref = createRef<HTMLDialogElement>();
    render(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent ref={ref}>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(ref.current).toBeInstanceOf(HTMLDialogElement);
  });

  it("className merge: la clase del consumer se añade al <dialog>", () => {
    render(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent className="my-modal extra" data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByTestId("m");
    expect(dialog).toHaveClass("ig-dialog");
    expect(dialog).toHaveClass("my-modal");
    expect(dialog).toHaveClass("extra");
  });
});

// D6 (beta.24): nueva API. Tests específicos del Provider + compound.
describe("Dialog (Provider compound) — D6", () => {
  it("uncontrolled: defaultOpen=false arranca cerrado", () => {
    render(
      <Dialog defaultOpen={false}>
        <DialogContent data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByTestId("m");
    expect(dialog).not.toHaveAttribute("open");
  });

  it("uncontrolled: defaultOpen=true arranca abierto", () => {
    const spy = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it("DialogTrigger abre el modal en uncontrolled (sin useState consumer)", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    render(
      <Dialog defaultOpen={false}>
        <DialogTrigger>Abrir</DialogTrigger>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(spy).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it("DialogTrigger anuncia aria-haspopup=dialog + aria-controls", () => {
    render(
      <Dialog defaultOpen={false}>
        <DialogTrigger>Abrir</DialogTrigger>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByRole("button", { name: "Abrir" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-controls");
  });

  it("DialogTrigger.aria-expanded refleja open state", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen={false}>
        <DialogTrigger>Abrir</DialogTrigger>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByRole("button", { name: "Abrir" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("DialogClose cierra en uncontrolled vía contexto (sin onClick consumer)", async () => {
    const user = userEvent.setup();
    const closeSpy = vi.spyOn(HTMLDialogElement.prototype, "close");
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogBody>
            x
            <DialogClose>×</DialogClose>
          </DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: /cerrar/i }));
    expect(closeSpy).toHaveBeenCalled();
    closeSpy.mockRestore();
  });

  it("DialogTrigger.onClick consumer con preventDefault NO abre", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    render(
      <Dialog defaultOpen={false}>
        <DialogTrigger
          onClick={(e) => {
            e.preventDefault();
          }}
        >
          Abrir
        </DialogTrigger>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("controlled sigue funcionando con open + onOpenChange", () => {
    const onOpenChange = vi.fn();
    const spy = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    const { rerender } = render(
      <Dialog open={false} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(spy).not.toHaveBeenCalled();
    rerender(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});

describe("Dialog subcomponents", () => {
  it("DialogHeader aplica ig-dialog-header", () => {
    render(<DialogHeader data-testid="h">t</DialogHeader>);
    expect(screen.getByTestId("h")).toHaveClass("ig-dialog-header");
  });

  it("DialogBody aplica ig-dialog-body", () => {
    render(<DialogBody data-testid="b">t</DialogBody>);
    expect(screen.getByTestId("b")).toHaveClass("ig-dialog-body");
  });

  it("DialogFooter aplica ig-dialog-footer", () => {
    render(<DialogFooter data-testid="f">t</DialogFooter>);
    expect(screen.getByTestId("f")).toHaveClass("ig-dialog-footer");
  });

  it("DialogClose renderiza × por defecto con aria-label Cerrar (fuera de Dialog OK)", () => {
    render(<DialogClose />);
    const btn = screen.getByRole("button", { name: /cerrar/i });
    expect(btn).toHaveTextContent("×");
    expect(btn).toHaveClass("ig-dialog-close");
  });

  it("DialogClose permite override de children y aria-label", () => {
    render(<DialogClose aria-label="Close">X</DialogClose>);
    const btn = screen.getByRole("button", { name: /close/i });
    expect(btn).toHaveTextContent("X");
  });

  it("DialogClose.onClick consumer con preventDefault NO cierra el dialog", async () => {
    const user = userEvent.setup();
    const closeSpy = vi.spyOn(HTMLDialogElement.prototype, "close");
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogBody>
            <DialogClose
              onClick={(e) => {
                e.preventDefault();
              }}
            >
              ×
            </DialogClose>
          </DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: /cerrar/i }));
    expect(closeSpy).not.toHaveBeenCalled();
    closeSpy.mockRestore();
  });

  it("loading=true aplica ig-dialog-loading + aria-busy", () => {
    render(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent loading data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByTestId("m");
    expect(dialog).toHaveClass("ig-dialog-loading");
    expect(dialog).toHaveAttribute("aria-busy", "true");
  });

  it("loading=false NO aplica aria-busy", () => {
    render(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("m")).not.toHaveAttribute("aria-busy");
  });

  it("lo de dentro se monta al abrir y se quita al cerrar; con keepMounted, se queda", () => {
    const dialogo = (open: boolean, keepMounted: boolean) => (
      <Dialog open={open} onOpenChange={vi.fn()}>
        <DialogContent keepMounted={keepMounted}>
          <DialogBody>Cuerpo</DialogBody>
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(dialogo(false, false));
    expect(screen.queryByText("Cuerpo")).not.toBeInTheDocument();
    rerender(dialogo(true, false));
    expect(screen.getByText("Cuerpo")).toBeInTheDocument();
    rerender(dialogo(false, false));
    expect(screen.queryByText("Cuerpo")).not.toBeInTheDocument();
    rerender(dialogo(false, true));
    expect(screen.getByText("Cuerpo")).toBeInTheDocument();
  });

  it("al cerrarse, no se llega a ver la caja abierta y vacía", () => {
    const ref = createRef<HTMLDialogElement>();
    const antesDePintar: (boolean | undefined)[] = [];
    function Ficha({ open }: { open: boolean }) {
      useLayoutEffect(() => {
        antesDePintar.push(ref.current?.open);
      });
      return (
        <Dialog open={open} onOpenChange={vi.fn()}>
          <DialogContent ref={ref}>x</DialogContent>
        </Dialog>
      );
    }
    const { rerender } = render(<Ficha open />);
    expect(ref.current).toHaveAttribute("open");
    antesDePintar.length = 0;
    rerender(<Ficha open={false} />);
    expect(antesDePintar).toEqual([false]);
  });

  it("DialogHeader registra su id en el dialog vía aria-labelledby", () => {
    render(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogContent data-testid="m">
          <DialogHeader>
            <h2>Título</h2>
          </DialogHeader>
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByTestId("m");
    const labelledBy = dialog.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const header = document.getElementById(labelledBy ?? "");
    expect(header).not.toBeNull();
    expect(header).toHaveClass("ig-dialog-header");
  });

  it("aria-labelledby pasado por el consumer prevalece sobre el del header", () => {
    render(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent aria-labelledby="custom-id" data-testid="m">
          <DialogHeader>
            <h2>Otro título</h2>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("m")).toHaveAttribute(
      "aria-labelledby",
      "custom-id",
    );
  });

  it("DialogClose asChild cierra vía contexto sin aplicar ig-dialog-close (footer CTA)", async () => {
    // D14 Bloque B: el patrón canónico para CTAs del footer reemplaza
    // el viejo `<DialogAction>` (eliminado) por
    // `<DialogClose asChild><Button>...</Button></DialogClose>`. Slot
    // pattern: el child del consumer es el elemento renderizado,
    // DialogClose solo inyecta el onClick handler + aria-label default.
    // No se aplica `ig-dialog-close` (consumer trae su propio styling).
    const user = userEvent.setup();
    const closeSpy = vi.spyOn(HTMLDialogElement.prototype, "close");
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogFooter>
            <DialogClose asChild>
              <button type="button">Aceptar</button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const btn = screen.getByRole("button", { name: "Aceptar" });
    expect(btn).not.toHaveClass("ig-dialog-close");
    await user.click(btn);
    expect(closeSpy).toHaveBeenCalled();
    closeSpy.mockRestore();
  });

  it("DialogClose asChild con className consumer NO añade ig-dialog-close", () => {
    // D14 Bloque B: el className que el consumer pase a DialogClose se
    // mergea con el del child via Slot (cn(slot, child)). Pero NO se
    // añade `ig-dialog-close` porque el path asChild lo skipea.
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogFooter>
            <DialogClose asChild>
              <button type="button" className="ig-btn ig-btn-brand">
                Confirmar
              </button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const btn = screen.getByRole("button", { name: "Confirmar" });
    expect(btn).toHaveClass("ig-btn");
    expect(btn).toHaveClass("ig-btn-brand");
    expect(btn).not.toHaveClass("ig-dialog-close");
  });

  it("DialogClose asChild + onClick consumer con preventDefault NO cierra", async () => {
    const user = userEvent.setup();
    const closeSpy = vi.spyOn(HTMLDialogElement.prototype, "close");
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogFooter>
            <DialogClose asChild>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                }}
              >
                Aceptar
              </button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: "Aceptar" }));
    expect(closeSpy).not.toHaveBeenCalled();
    closeSpy.mockRestore();
  });

  it("DialogClose asChild forwardea type al child (default 'button' contra submit accidental)", () => {
    // Codex P2 round 1 sobre #111: el wrapper default `type="button"` debe
    // viajar al child via Slot para que un native `<button>` sin type en
    // un <form> no defaultee a submit. Slot merge: child wins on collision.
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogFooter>
            <DialogClose asChild>
              <button data-testid="close-no-type">Cancelar</button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("close-no-type")).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("DialogClose asChild type='submit' del wrapper se forwardea (caso form CTA)", () => {
    // Consumer en form puede querer que el close-trigger también submitee.
    // El type del wrapper debe viajar al Slot.
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogFooter>
            <DialogClose asChild type="submit">
              <button data-testid="close-submit">Guardar</button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("close-submit")).toHaveAttribute(
      "type",
      "submit",
    );
  });

  it("DialogClose asChild: child con type explícito gana sobre wrapper (Slot child-wins)", () => {
    // Si el consumer setteó type en el child Y en el wrapper, child wins
    // per Slot merge rules. Aquí wrapper default es 'button' pero child es
    // 'submit' explícito.
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogFooter>
            <DialogClose asChild>
              <button data-testid="close-child-submit" type="submit">
                Guardar
              </button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("close-child-submit")).toHaveAttribute(
      "type",
      "submit",
    );
  });
});

// El nombre accesible del diálogo es el TÍTULO, no la cabecera entera: el
// `<DialogClose />` de la cabecera (aria-label "Cerrar") no puede acabar en
// el nombre del diálogo ("Confirmar acción Cerrar").
describe("nombre accesible del Dialog: el título de DialogHeader, sin sus controles", () => {
  it("texto suelto + DialogClose (composición del README): nombre = el texto", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            Confirmar acción <DialogClose />
          </DialogHeader>
          <DialogBody>¿Seguro?</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Confirmar acción" })).toBeInTheDocument();
    // El botón conserva su propio nombre.
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
  });

  it("<h2> + DialogClose (composición de las stories): nombre = el h2", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <h2>Confirmar acción</h2>
            <DialogClose />
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog", { name: "Confirmar acción" });
    const titulo = screen.getByRole("heading", { name: "Confirmar acción" });
    expect(dialog).toHaveAttribute("aria-labelledby", titulo.id);
  });

  it("<h2 id> del consumer: se respeta su id", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <h2 id="titulo-propio">Ajustes</h2>
            <DialogClose />
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Ajustes" })).toHaveAttribute(
      "aria-labelledby",
      "titulo-propio",
    );
  });

  it("texto con interpolación + elemento no interactivo: un solo nombre, sin el botón", () => {
    const talla = "lg";
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            Tamaño: {talla} <strong>(beta)</strong>
            <DialogClose />
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Tamaño: lg (beta)" })).toBeInTheDocument();
  });

  it("cabecera sin controles: la cabecera entera nombra el diálogo, sin cambiar su DOM", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader data-testid="cabecera">Aviso</DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const cabecera = screen.getByTestId("cabecera");
    expect(screen.getByRole("dialog", { name: "Aviso" })).toHaveAttribute(
      "aria-labelledby",
      cabecera.id,
    );
    expect(cabecera.children).toHaveLength(0);
  });

  it("cabecera solo con componentes: cae a la cabecera entera y avisa en desarrollo", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    function Titulo() {
      return <span>Título propio</span>;
    }
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader data-testid="cabecera">
            <Titulo />
            <DialogClose />
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog")).toHaveAttribute(
      "aria-labelledby",
      screen.getByTestId("cabecera").id,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("<DialogHeader>"));
    warn.mockRestore();
  });
});
