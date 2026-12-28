import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTrigger,
} from "./index";

// Las partes son las de `Dialog`, y se prueban en `Dialog.test.tsx`. Aquí, lo que tiene
// de suyo `AlertDialogContent`.
describe("AlertDialog", () => {
  it("AlertDialogContent expone role=alertdialog (override del role=dialog automático)", () => {
    render(
      <AlertDialog open onOpenChange={vi.fn()}>
        <AlertDialogContent data-testid="m">
          <AlertDialogBody>x</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByTestId("m")).toHaveAttribute("role", "alertdialog");
  });

  it("AlertDialogContent permite override del role por el consumer", () => {
    render(
      <AlertDialog open onOpenChange={vi.fn()}>
        <AlertDialogContent role="dialog" data-testid="m">
          <AlertDialogBody>x</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByTestId("m")).toHaveAttribute("role", "dialog");
  });

  it("AlertDialogContent NO cierra al click en backdrop por defecto", () => {
    const onOpenChange = vi.fn();
    render(
      <AlertDialog open onOpenChange={onOpenChange}>
        <AlertDialogContent data-testid="m">
          <AlertDialogBody>x</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    fireEvent.click(screen.getByTestId("m"));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("AlertDialogContent permite override de closeOnBackdrop=true", () => {
    const onOpenChange = vi.fn();
    render(
      <AlertDialog open onOpenChange={onOpenChange}>
        <AlertDialogContent closeOnBackdrop data-testid="m">
          <AlertDialogBody>x</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    fireEvent.click(screen.getByTestId("m"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("AlertDialogTrigger es alias funcional de DialogTrigger (abre via context)", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    render(
      <AlertDialog defaultOpen={false}>
        <AlertDialogTrigger>Abrir</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogBody>x</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(spy).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it("Composición completa AlertDialog uncontrolled funciona end-to-end con asChild", async () => {
    const user = userEvent.setup();
    const showSpy = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    const closeSpy = vi.spyOn(HTMLDialogElement.prototype, "close");
    render(
      <AlertDialog defaultOpen={false}>
        <AlertDialogTrigger>Borrar</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <h2>Confirmar borrado</h2>
          </AlertDialogHeader>
          <AlertDialogBody>Esta acción es irreversible.</AlertDialogBody>
          <AlertDialogFooter>
            <AlertDialogClose asChild>
              <button type="button" className="ig-btn ig-tone-secondary">
                Cancelar
              </button>
            </AlertDialogClose>
            <AlertDialogClose asChild>
              <button type="button" className="ig-btn ig-tone-danger">
                Sí, borrar
              </button>
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );
    // Trigger abre.
    await user.click(screen.getByRole("button", { name: "Borrar" }));
    expect(showSpy).toHaveBeenCalledOnce();
    // Cancelar cierra (via context, sin onClick consumer).
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(closeSpy).toHaveBeenCalled();
    showSpy.mockRestore();
    closeSpy.mockRestore();
  });
});

// WAI-ARIA APG (alertdialog): `aria-describedby` apunta al elemento que
// contiene el mensaje. Ese elemento es AlertDialogBody.
describe("AlertDialog: descripción accesible desde AlertDialogBody", () => {
  it("el mensaje del AlertDialogBody es la descripción del alertdialog", () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogHeader>
            <h2>Confirmar borrado</h2>
          </AlertDialogHeader>
          <AlertDialogBody>Esta acción no se puede deshacer.</AlertDialogBody>
          <AlertDialogFooter>
            <AlertDialogClose>Cancelar</AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const alerta = screen.getByRole("alertdialog", {
      name: "Confirmar borrado",
      description: "Esta acción no se puede deshacer.",
    });
    const cuerpo = screen.getByText("Esta acción no se puede deshacer.");
    expect(alerta).toHaveAttribute("aria-describedby", cuerpo.id);
  });

  it("respeta el id propio del AlertDialogBody", () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogBody id="mensaje">Se borrarán 3 archivos.</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByRole("alertdialog")).toHaveAttribute("aria-describedby", "mensaje");
  });

  it("un aria-describedby del consumer gana", () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent aria-describedby="otra-cosa">
          <AlertDialogBody>Mensaje</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByRole("alertdialog")).toHaveAttribute("aria-describedby", "otra-cosa");
  });

  it("lo encuentra aunque vaya dentro de un componente propio", () => {
    function Mensaje() {
      return (
        <div>
          <AlertDialogBody>Se cerrará la sesión.</AlertDialogBody>
        </div>
      );
    }
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <Mensaje />
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription("Se cerrará la sesión.");
  });

  it("deja de describirlo cuando se quita", () => {
    const Aviso = ({ conMensaje }: { conMensaje: boolean }) => (
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          {conMensaje && <AlertDialogBody>Mensaje</AlertDialogBody>}
        </AlertDialogContent>
      </AlertDialog>
    );
    const { rerender } = render(<Aviso conMensaje />);
    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription("Mensaje");
    rerender(<Aviso conMensaje={false} />);
    expect(screen.getByRole("alertdialog")).not.toHaveAttribute("aria-describedby");
  });

  it("si hay varios, los que se ven, en su orden", () => {
    const pinta = (paso: number) => (
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogBody hidden={paso === 2}>Se borran 3 archivos.</AlertDialogBody>
          <div style={paso === 1 ? { display: "none" } : undefined}>
            <AlertDialogBody>Escribe su nombre.</AlertDialogBody>
          </div>
          <AlertDialogBody>No se puede deshacer.</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>
    );
    const { rerender } = render(pinta(1));
    for (const [paso, mensaje] of [
      [1, "Se borran 3 archivos. No se puede deshacer."],
      [2, "Escribe su nombre. No se puede deshacer."],
      [1, "Se borran 3 archivos. No se puede deshacer."],
      [3, "Se borran 3 archivos. Escribe su nombre. No se puede deshacer."],
    ] as const) {
      rerender(pinta(paso));
      expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(mensaje);
    }
  });

  it("si está oculto y no hay otro, cuenta: está para que se lea", () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogBody hidden>Se cerrará la sesión.</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription("Se cerrará la sesión.");
  });

  it("el cuerpo de un diálogo que está dentro no cuenta", () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent data-testid="fuera">
          <AlertDialogBody>El de fuera</AlertDialogBody>
          <AlertDialog defaultOpen>
            <AlertDialogContent>
              <AlertDialogBody>El de dentro</AlertDialogBody>
            </AlertDialogContent>
          </AlertDialog>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByTestId("fuera")).toHaveAccessibleDescription("El de fuera");
  });

  it("cada vez que se abre ya tiene nombre y descripción", () => {
    const alAbrir: (string | null)[] = [];
    const showModal = vi
      .spyOn(HTMLDialogElement.prototype, "showModal")
      .mockImplementation(function (this: HTMLDialogElement) {
        alAbrir.push(this.getAttribute("aria-labelledby"), this.getAttribute("aria-describedby"));
        this.setAttribute("open", "");
      });
    const aviso = (open: boolean) => (
      <AlertDialog open={open} onOpenChange={vi.fn()}>
        <AlertDialogContent>
          <AlertDialogHeader id="titulo">Título</AlertDialogHeader>
          <AlertDialogBody id="mensaje">Mensaje</AlertDialogBody>
        </AlertDialogContent>
      </AlertDialog>
    );
    const { rerender } = render(aviso(true));
    expect(alAbrir).toEqual(["titulo", "mensaje"]);
    rerender(aviso(false));
    rerender(aviso(true));
    expect(alAbrir).toEqual(["titulo", "mensaje", "titulo", "mensaje"]);
    showModal.mockRestore();
  });

  it("sin AlertDialogBody no hay aria-describedby", () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogHeader>Solo título</AlertDialogHeader>
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByRole("alertdialog")).not.toHaveAttribute("aria-describedby");
  });
});
