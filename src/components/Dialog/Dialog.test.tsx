import { describe, it, expect, onTestFinished, vi } from "vitest";
import { Fragment, createRef, useEffect, useLayoutEffect, useState, type HTMLAttributes, type ReactNode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@/components/Button";
import { Spinner } from "@/components/Spinner";
import { Dialog } from "./Dialog";
import { DialogContent, type DialogContentProps } from "./DialogContent";
import { DialogTrigger } from "./DialogTrigger";
import { DialogHeader } from "./DialogHeader";
import { DialogBody } from "./DialogBody";
import { DialogFooter } from "./DialogFooter";
import { DialogClose } from "./DialogClose";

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

  describe("pulsar y soltar", () => {
    it("empezar dentro y soltar en el fondo no lo cierra: es seleccionar un texto", () => {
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

    it("empezar y soltar en el fondo, sí", () => {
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

    it("lo que se pulsó antes no cuenta para el clic siguiente", () => {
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
      // De dentro al fondo: no lo cierra.
      fireEvent.pointerDown(body);
      fireEvent.pointerUp(dialog);
      fireEvent.click(dialog, { target: dialog });
      expect(onOpenChange).not.toHaveBeenCalled();
      // En el fondo de principio a fin: sí.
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

  it("closeOnEsc=false bloquea el evento cancel, y no se lo cuenta a la app", () => {
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent closeOnEsc={false} onCancel={onCancel} data-testid="m">
          <DialogBody>x</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByTestId("m");
    const cancelEvent = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancelEvent);
    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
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

describe("Dialog", () => {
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

  it("en jsdom, que no tiene `showModal` ni `close`, se abre y se cierra igual", async () => {
    const { showModal, close } = Object.getOwnPropertyDescriptors(
      HTMLDialogElement.prototype,
    );
    onTestFinished(() => {
      Object.defineProperties(HTMLDialogElement.prototype, { showModal, close });
    });
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    Reflect.deleteProperty(HTMLDialogElement.prototype, "close");

    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Dialog>
        <DialogTrigger>Editar</DialogTrigger>
        <DialogContent onClose={onClose}>
          <DialogHeader>
            Perfil <DialogClose />
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const boton = screen.getByRole("button", { name: "Editar" });
    await user.click(boton);
    expect(screen.getByRole("dialog", { name: "Perfil" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledOnce();
    expect(boton).toHaveFocus();
  });

  it("en jsdom, que no tiene `checkVisibility`, sigue abierto aunque la prueba imite los tamaños", async () => {
    // Como la de una lista que solo pinta lo que cabe.
    const ancho = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
    const { checkVisibility } = Object.getOwnPropertyDescriptors(Element.prototype);
    onTestFinished(() => {
      ancho.mockRestore();
      Object.defineProperties(Element.prototype, { checkVisibility });
    });
    Reflect.deleteProperty(Element.prototype, "checkVisibility");

    const onOpenChange = vi.fn();
    const app = (escondido: boolean) => (
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent aria-label="Perfil" style={{ display: escondido ? "none" : undefined }} />
      </Dialog>
    );
    const { rerender } = render(app(false));
    const dialogo = screen.getByRole("dialog");
    for (const escondido of [true, false, true]) {
      rerender(app(escondido));
      await new Promise((sigue) => { setTimeout(sigue, 300); });
      expect(dialogo).toHaveAttribute("open", "");
    }
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("DialogTrigger sin asChild es un botón neutro, con las clases que le añadas", () => {
    render(
      <Dialog>
        <DialogTrigger className="ig-btn-outline">Editar</DialogTrigger>
      </Dialog>,
    );
    const boton = screen.getByRole("button", { name: "Editar" });
    expect(boton).toHaveClass("ig-btn", "ig-btn-outline", { exact: true });
    expect(boton).toHaveAttribute("type", "button");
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
    expect(btn).toHaveClass("ig-close", "ig-close-lg");
  });

  it.each([
    ["solo", <DialogClose key="a">Volver</DialogClose>, "Volver"],
    ["y otro nombre", <DialogClose key="b" aria-label="Volver sin guardar">Volver</DialogClose>, "Volver sin guardar"],
  ])("DialogClose con texto %s es un botón, y no la ×", (_, close, name) => {
    render(close);
    const btn = screen.getByRole("button", { name });
    expect(btn).toHaveClass("ig-btn");
    expect(btn).not.toHaveClass("ig-close");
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

  it("sin loading, aria-busy es el que ponga la app", () => {
    const dialogo = (busy?: boolean) => (
      <Dialog>
        <DialogContent aria-busy={busy} data-testid="m" />
      </Dialog>
    );
    const { rerender } = render(dialogo());
    expect(screen.getByTestId("m")).not.toHaveAttribute("aria-busy");
    rerender(dialogo(true));
    expect(screen.getByTestId("m")).toHaveAttribute("aria-busy", "true");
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

  it("el diálogo se llama como el encabezado de la cabecera, aunque no haya botones", () => {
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
    expect(document.getElementById(labelledBy ?? "")).toBe(screen.getByRole("heading"));
  });

  it.each([
    ["aria-label", { "aria-label": "Editar el perfil de Ada" }],
    ["aria-labelledby", { "aria-labelledby": "fuera" }],
  ])("el nombre que le das con %s gana al de la cabecera", (_, props) => {
    render(
      <>
        <p id="fuera">Editar el perfil de Ada</p>
        <Dialog defaultOpen>
          <DialogContent {...props}>
            <DialogHeader>Editar</DialogHeader>
          </DialogContent>
        </Dialog>
      </>,
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Editar el perfil de Ada",
    );
  });

  it("DialogClose asChild cierra vía contexto sin aplicar ig-close (footer CTA)", async () => {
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
    expect(btn).not.toHaveClass("ig-close");
    await user.click(btn);
    expect(closeSpy).toHaveBeenCalled();
    closeSpy.mockRestore();
  });

  it("DialogClose asChild con className consumer NO añade ig-close", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogFooter>
            <DialogClose asChild>
              <button type="button" className="ig-btn ig-tone-brand">
                Confirmar
              </button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const btn = screen.getByRole("button", { name: "Confirmar" });
    expect(btn).toHaveClass("ig-btn");
    expect(btn).toHaveClass("ig-tone-brand");
    expect(btn).not.toHaveClass("ig-close");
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
    // Un `<button>` sin `type` dentro de un formulario lo enviaría.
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

  // En el navegador se mira a ratos cuál se ve, y eso no se acaba nunca.
  it("con dos títulos y el reloj de mentira de un test tuyo, `runAllTimers` acaba", () => {
    vi.useFakeTimers();
    onTestFinished(() => { vi.useRealTimers(); });
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader><h2>Editar</h2><h2>Editar a Ana</h2></DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(() => { act(() => { vi.runAllTimers(); }); }).not.toThrow();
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

  it.each([
    ["el título", [<Fragment key="1">Editar a <b>Ana</b></Fragment>, <DialogClose key="2" />]],
    ["el título y el botón", <Fragment key="1">Editar a <b>Ana</b> <DialogClose /></Fragment>],
    ["un `<h2>` y el botón", <Fragment key="1"><h2>Editar a Ana</h2> con prisa <DialogClose /></Fragment>],
  ])("con %s en un Fragment: lo mismo", (_, cabecera) => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>{cabecera}</DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Editar a Ana");
  });

  const Nombre = () => <>Ana</>;
  const cerrar = <button type="button">Cerrar</button>;
  it.each<[string, ReactNode]>([
    ["un control con `role`", <Fragment key="1">Editar a Ana <span role="button" tabIndex={0}>Cerrar</span></Fragment>],
    ["un botón en un `<div>`", <Fragment key="1">Editar a Ana <div>{cerrar}</div></Fragment>],
    ["un botón en un `<span>`, detrás de un elemento", <Fragment key="1"><b>Editar a Ana</b> <span>{cerrar}</span></Fragment>],
    ["los botones del DS en un `<div>`", <Fragment key="1">Editar a Ana <div><Button>Ayuda</Button> <DialogClose /></div></Fragment>],
    ["un grupo de botones con nombre", <Fragment key="1">Editar a Ana <div role="group" aria-label="Acciones">{cerrar}</div></Fragment>],
    ["un control con `role` dentro de otro elemento", <Fragment key="1">Editar a Ana <div><i><span role="link">Ayuda</span></i></div></Fragment>],
    ["un icono con `aria-hidden`", <Fragment key="1"><i aria-hidden="true">✎</i><p>Editar a Ana</p><DialogClose /></Fragment>],
    ["un encabezado por su `role`", <Fragment key="1"><div role="heading" aria-level={2}>Editar a Ana</div> con prisa <DialogClose /></Fragment>],
    ["un `<h2>` y una descripción, sin botones", <Fragment key="1"><h2>Editar a Ana</h2><p>Cambia su foto</p></Fragment>],
    ["un `<h2>` y una descripción en un `<div>`", <Fragment key="1"><div><h2>Editar a Ana</h2><p>Cambia su foto</p></div><DialogClose /></Fragment>],
    ["un `<h2>` y el botón en un `<div>`", <div key="1"><h2>Editar a Ana</h2><DialogClose /></div>],
    ["una barra de progreso", <Fragment key="1">Editar a Ana <progress value={40} max={100} /></Fragment>],
    ["un aviso de que está cargando", <Fragment key="1">Editar a Ana <Spinner /></Fragment>],
    // Lo que lleva un componente o un enlace dentro, y sí es el título.
    ["un componente, sin botones", <Fragment key="1">{"Editar a "}<Nombre /></Fragment>],
    ["un componente en un `<span>`", <Fragment key="1">Editar a <span><Nombre /></span> <DialogClose /></Fragment>],
    ["un componente dentro de un elemento", <Fragment key="1">Editar a <b><Nombre /></b> <DialogClose /></Fragment>],
    ["un enlace en mitad de la frase", <Fragment key="1"><p>Editar a <a href="#ana">Ana</a></p><DialogClose /></Fragment>],
    ["un `<div>` con un componente, y nada más", <Fragment key="1"><div>{"Editar a "}<Nombre /></div><DialogClose /></Fragment>],
  ])("con %s: solo el título", (_, cabecera) => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>{cabecera}</DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Editar a Ana");
  });

  // Apuntado por su id se lee, aunque esté oculto.
  describe.each<[string, HTMLAttributes<HTMLElement>]>([
    ["hidden", { hidden: true }],
    ["aria-hidden", { "aria-hidden": "true" }],
    ["display: none", { style: { display: "none" } }],
    ["visibility: hidden", { style: { visibility: "hidden" } }],
  ])("lo que se esconde con `%s` no cuenta", (_, oculto) => {
    it.each<[string, ReactNode]>([
      ["otro `<h2>`", <Fragment key="1"><h2>Editar a Ana</h2><h2 {...oculto}>Borrador</h2><DialogClose /></Fragment>],
      ["un `<div>` con otro `<h2>`", <Fragment key="1"><h2>Editar a Ana</h2><div {...oculto}><h2>Borrador</h2></div><DialogClose /></Fragment>],
      ["el único `<h2>`, junto a un texto", <Fragment key="1"><h2 {...oculto}>Borrador</h2>Editar a <b>Ana</b> <DialogClose /></Fragment>],
      ["el único `<h2>`, en un grupo", <Fragment key="1"><hgroup><h2 {...oculto}>Borrador</h2><p>Editar a Ana</p></hgroup><DialogClose /></Fragment>],
      ["un párrafo", <Fragment key="1"><p {...oculto}>Borrador</p><p>Editar a Ana</p><DialogClose /></Fragment>],
      ["un trozo del texto", <Fragment key="1">Editar a Ana <span {...oculto}>Borrador</span><DialogClose /></Fragment>],
      ["una imagen", <Fragment key="1"><img alt="Borrador" {...oculto} /><p>Editar a Ana</p><DialogClose /></Fragment>],
      ["un texto y un botón", <Fragment key="1">Editar a Ana <div {...oculto}>Borrador {cerrar}</div></Fragment>],
      ["un botón, junto a un componente", <Fragment key="1">{"Editar a "}<Nombre /><div {...oculto}>{cerrar}</div></Fragment>],
    ])("%s", (__, cabecera) => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogHeader>{cabecera}</DialogHeader>
          </DialogContent>
        </Dialog>,
      );
      expect(screen.getByRole("dialog")).toHaveAccessibleName("Editar a Ana");
    });

    it("salvo que no se vea nada más: entonces está para que se lea", () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogHeader>
              <h2 {...oculto}>Editar a Ana</h2>
              <DialogClose />
            </DialogHeader>
          </DialogContent>
        </Dialog>,
      );
      expect(screen.getByRole("dialog")).toHaveAccessibleName("Editar a Ana");
    });

    it("y de la cabecera entera, si no hay otra, se lee el título sin sus botones", () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogHeader {...oculto}>
              Editar a Ana <DialogClose />
            </DialogHeader>
          </DialogContent>
        </Dialog>,
      );
      expect(screen.getByRole("dialog")).toHaveAccessibleName("Editar a Ana");
    });
  });

  it("de varias cabeceras, las que se ven", () => {
    const pinta = (paso: number) => (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader hidden={paso === 2}>
            <h2>Tus datos</h2>
          </DialogHeader>
          <div hidden={paso === 1}>
            <DialogHeader>El pago</DialogHeader>
          </div>
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(pinta(1));
    for (const [paso, nombre] of [
      [1, "Tus datos"],
      [2, "El pago"],
      [1, "Tus datos"],
      [3, "Tus datos El pago"],
    ] as const) {
      rerender(pinta(paso));
      expect(screen.getByRole("dialog")).toHaveAccessibleName(nombre);
    }
  });

  it("lo que cambia sin cambiar el nombre no repinta nada: no pide act()", () => {
    const pinta = vi.fn();
    const Dentro = () => {
      pinta();
      return <DialogTrigger>Abrir</DialogTrigger>;
    };
    render(
      <Dialog defaultOpen>
        <Dentro />
        <DialogContent>
          <DialogHeader>Editar a Ana</DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    pinta.mockClear();
    window.dispatchEvent(new Event("resize"));
    expect(pinta).not.toHaveBeenCalled();
  });

  /** Lo que se carga por su cuenta: al llegar, la cabecera no se vuelve a pintar. */
  function Tarde({ cuando, antes, children }: { cuando: Promise<void>; antes?: ReactNode; children: ReactNode }) {
    const [listo, setListo] = useState(false);
    useEffect(() => {
      void cuando.then(() => {
        setListo(true);
      });
    }, [cuando]);
    return listo ? children : antes;
  }
  it.each<[string, (cuando: Promise<void>) => ReactNode]>([
    ["el título", (cuando) => <><p><Tarde cuando={cuando}>Editar a Ana</Tarde></p><DialogClose /></>],
    ["el título, con un `Spinner` mientras", (cuando) => <><p><Tarde cuando={cuando} antes={<Spinner />}>Editar a Ana</Tarde></p><DialogClose /></>],
    ["la mitad del título", (cuando) => <><span>Editar a</span><b><Tarde cuando={cuando}>Ana</Tarde></b><DialogClose /></>],
    ["un botón", (cuando) => <><p>Editar a Ana</p><Tarde cuando={cuando}>{cerrar}</Tarde></>],
  ])("si llega después %s: solo el título", async (_, cabecera) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let llega = () => {};
    const cuando = new Promise<void>((resolve) => {
      llega = resolve;
    });
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>{cabecera(cuando)}</DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await act(async () => {
      llega();
      await cuando;
    });
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Editar a Ana");
  });

  // La cabecera es un flex: cada hijo suelto va por su lado.
  it.each<[string, ReactNode, string[]]>([
    ["texto y un elemento, con ×", [<Fragment key="1">Editar a <b>Ana</b></Fragment>, <DialogClose key="2" />], ["Editar a Ana", "×"]],
    ["texto y un elemento, sin ×", <Fragment key="1">Editar a <b>Ana</b> y a <b>Luis</b></Fragment>, ["Editar a Ana y a Luis"]],
    ["un botón en medio", <Fragment key="1">Editar a <b>Ana</b> <DialogClose /> 1 de <i>3</i></Fragment>, ["Editar a Ana", "×", "1 de 3"]],
    ["dos elementos, y un espacio que no se ve", <Fragment key="1"><b>Ana</b> <i>Paso 1</i> <DialogClose /></Fragment>, ["Ana", "Paso 1", "×"]],
    ["un encabezado y texto", <Fragment key="1"><h2>Editar</h2> con <b>prisa</b></Fragment>, ["Editar", "con prisa"]],
    ["texto y un control con `role`", <Fragment key="1">Editar a Ana <span role="button" tabIndex={0}>Cerrar</span></Fragment>, ["Editar a Ana", "Cerrar"]],
    ["texto y un grupo de botones", <Fragment key="1">Editar a <b>Ana</b> <div>{cerrar}</div></Fragment>, ["Editar a Ana", "Cerrar"]],
    ["texto y un componente en un `<span>`", <Fragment key="1">Editar <span><DialogClose /></span></Fragment>, ["Editar", "×"]],
    ["texto y un párrafo", <Fragment key="1">Editar a <b>Ana</b> <p>Cambia su foto</p></Fragment>, ["Editar a Ana", "Cambia su foto"]],
  ])("%s: las piezas de la cabecera", (_, titulo, piezas) => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader data-testid="cabecera">{titulo}</DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const hay = [...screen.getByTestId("cabecera").children].map((pieza) => pieza.textContent.trim());
    expect(hay).toEqual(piezas);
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

  it.each([
    ["en su sitio", (titulo: ReactNode) => <>{titulo}<DialogClose /></>],
    ["en un `<div>` con el botón", (titulo: ReactNode) => <div>{titulo}<DialogClose /></div>],
    ["al lado de un `<div>` con el botón", (titulo: ReactNode) => <>{titulo}<div><DialogClose /></div></>],
  ])("un título que llega después, %s: el botón no pierde el foco", (_, cabecera) => {
    const pinta = (titulo: ReactNode) => (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>{cabecera(titulo)}</DialogHeader>
        </DialogContent>
      </Dialog>
    );
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(pinta(<Nombre />));
    screen.getByRole("button", { name: "Cerrar" }).focus();
    for (const titulo of [<h2 key="1">Factura 12</h2>, "Factura 12", <p key="1">Factura 12</p>, null, <h2 key="1">Factura 12</h2>]) {
      rerender(pinta(titulo));
      expect(screen.getByRole("button", { name: "Cerrar" })).toHaveFocus();
    }
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Factura 12");
  });

  it("si sale un párrafo delante, lo de dentro del título sigue siendo lo mismo", () => {
    const pinta = (aviso?: ReactNode) => (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            {aviso}Editar a <b data-testid="quien">Ana</b>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
    const { rerender } = render(pinta());
    const antes = screen.getByTestId("quien");
    rerender(pinta(<p>Sin guardar</p>));
    expect(screen.getByTestId("quien")).toBe(antes);
  });

  describe("avisa si el nombre falta o no es el título", () => {
    const Titulo = () => <span>Editar</span>;
    function avisos(contenido: ReactNode, props?: DialogContentProps) {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      render(
        <Dialog defaultOpen>
          <DialogContent {...props}>{contenido}</DialogContent>
        </Dialog>,
      );
      const dichos = warn.mock.calls.map(([texto]) => String(texto));
      warn.mockRestore();
      return dichos;
    }

    it.each([
      ["sin cabecera", <p key="1">Hola</p>, "<DialogContent> no tiene nombre"],
      [
        "con un título que es un componente, y un botón",
        <DialogHeader key="2">
          <Titulo />
          <DialogClose />
        </DialogHeader>,
        "<DialogHeader> no distingue el título",
      ],
      [
        "con el texto del título y el botón en un <div>",
        <DialogHeader key="3">
          <div>
            Editar
            <DialogClose />
          </div>
        </DialogHeader>,
        "<DialogHeader> no distingue el título",
      ],
      [
        "con otro texto fuera de ese <div>",
        <DialogHeader key="4">
          <div>
            Editar
            <DialogClose />
          </div>
          <p>Cambia su foto</p>
        </DialogHeader>,
        "<DialogHeader> no distingue el título",
      ],
      [
        "con el texto del título y un `role=\"switch\"` en un <div>",
        <DialogHeader key="5">
          <div>
            Avisos{" "}
            <span role="switch" aria-checked="false" tabIndex={0}>
              Activados
            </span>
          </div>
        </DialogHeader>,
        "<DialogHeader> no distingue el título",
      ],
      [
        "con un título que es un componente, y un enlace en un <div>",
        <DialogHeader key="6">
          <Titulo />
          <div>
            <a href="#volver">Volver</a>
          </div>
        </DialogHeader>,
        "<DialogHeader> no distingue el título",
      ],
      [
        "con un enlace y nada más",
        <DialogHeader key="7">
          <a href="#volver">Volver</a>
        </DialogHeader>,
        "<DialogHeader> no distingue el título",
      ],
    ])("%s, sí", (_, contenido, texto) => {
      const dichos = avisos(contenido);
      expect(dichos).toHaveLength(1);
      expect(dichos[0]).toContain(texto);
    });

    it.each([
      ["un enlace", <a key="1" href="#ana">Ana</a>],
      ["un `<output>`", <output key="2">3 de 5</output>],
    ])("con %s en mitad del título, no", (_, dentro) => {
      const cabecera = (
        <DialogHeader>
          <p>Editar a {dentro}</p>
          <DialogClose />
        </DialogHeader>
      );
      expect(avisos(cabecera)).toEqual([]);
    });

    it("con un título que es un componente, sin botones, no", () => {
      const cabecera = (
        <DialogHeader>
          <Titulo />
        </DialogHeader>
      );
      expect(avisos(cabecera)).toEqual([]);
      expect(screen.getByRole("dialog")).toHaveAccessibleName("Editar");
    });

    it("con un `aria-label`, no, lleve lo que lleve", () => {
      const cabecera = (
        <DialogHeader>
          <Titulo />
          <DialogClose />
        </DialogHeader>
      );
      expect(avisos(cabecera, { "aria-label": "Editar" })).toEqual([]);
    });
  });
});
