/**
 * Escape con capas flotantes dentro de un `<dialog>` modal, con teclado de
 * confianza. Un Escape cierra solo la capa de arriba (Menu abierto, Tooltip
 * visible) y deja el foco donde dice el patrón WAI-ARIA APG; el Dialog se
 * cierra con el Escape siguiente.
 *
 * Solo se ve con entrada de confianza: la petición de cierre del `<dialog>` es
 * la acción por defecto del `keydown` de Escape, y un evento sintético (el de
 * los `play()`) nunca la dispara. No hay submenús en el DS; cuando los haya,
 * entran aquí.
 */
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTrigger,
} from "@/components/Dialog";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@/components/floating/Menu";
import { Tooltip } from "@/components/floating/Tooltip";
import { FloatingTreeRoot } from "@/components/floating/primitives";

function MenuEnDialogo({ closeOnEsc = true }: { closeOnEsc?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <Dialog>
      <DialogTrigger>Abrir diálogo</DialogTrigger>
      <DialogContent ref={dialogRef} closeOnEsc={closeOnEsc}>
        <DialogHeader>
          <h2>Editar documento</h2>
        </DialogHeader>
        <DialogBody>
          <Menu>
            <MenuTrigger>Acciones</MenuTrigger>
            <MenuContent container={dialogRef}>
              <MenuItem>Duplicar</MenuItem>
              <MenuItem>Archivar</MenuItem>
            </MenuContent>
          </Menu>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function TooltipEnDialogo() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <Dialog>
      <DialogTrigger>Abrir diálogo</DialogTrigger>
      <DialogContent ref={dialogRef}>
        <DialogHeader>
          <h2>Borrar archivo</h2>
        </DialogHeader>
        <DialogBody>
          <Tooltip text="Se borra sin pasar por la papelera" container={dialogRef}>
            <button type="button">Eliminar permanente</button>
          </Tooltip>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/** Abre el diálogo con teclado (Enter sobre su trigger) y lo devuelve. */
async function abrirDialogo(): Promise<HTMLDialogElement> {
  screen.getByRole("button", { name: "Abrir diálogo" }).focus();
  await userEvent.keyboard("{Enter}");
  const dialog = await screen.findByRole("dialog");
  expect(dialog).toBeInstanceOf(HTMLDialogElement);
  return dialog as HTMLDialogElement;
}

/** Abre el menú con Enter sobre su trigger (foco al primer item). */
async function abrirMenu(): Promise<void> {
  const trigger = screen.getByRole("button", { name: "Acciones" });
  await vi.waitFor(() => {
    expect(trigger).toHaveFocus();
  });
  await userEvent.keyboard("{Enter}");
  // El primer item recibe el foco cuando el menú ya tiene sitio, y con la máquina
  // ocupada eso puede pasar del segundo que `waitFor` espera por defecto.
  await vi.waitFor(
    () => {
      expect(screen.getByRole("menuitem", { name: "Duplicar" })).toHaveFocus();
    },
    { timeout: 5000 },
  );
}

describe("Escape cierra solo la capa flotante de arriba dentro de un Dialog", () => {
  it("Menu abierto: el primer Escape cierra el menú y devuelve el foco a su botón; el segundo, el diálogo", async () => {
    render(<MenuEnDialogo />);
    const dialog = await abrirDialogo();
    await abrirMenu();

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(dialog.open).toBe(true);
    expect(screen.getByRole("button", { name: "Acciones" })).toHaveFocus();

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(dialog.open).toBe(false);
    });
    expect(screen.getByRole("button", { name: "Abrir diálogo" })).toHaveFocus();
  });

  it("igual con <FloatingTreeRoot> (cierre en cascada de los flotantes)", async () => {
    render(
      <FloatingTreeRoot>
        <MenuEnDialogo />
      </FloatingTreeRoot>,
    );
    const dialog = await abrirDialogo();
    await abrirMenu();

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(dialog.open).toBe(true);
    expect(screen.getByRole("button", { name: "Acciones" })).toHaveFocus();

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(dialog.open).toBe(false);
    });
  });

  it("Tooltip visible: el primer Escape lo oculta sin mover el foco; el segundo cierra el diálogo", async () => {
    render(<TooltipEnDialogo />);
    const dialog = await abrirDialogo();
    const boton = screen.getByRole("button", { name: "Eliminar permanente" });
    await vi.waitFor(() => {
      expect(boton).toHaveFocus();
      expect(document.querySelector(".ig-tooltip")).not.toBeNull();
    });

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(document.querySelector(".ig-tooltip")).toBeNull();
    });
    expect(dialog.open).toBe(true);
    expect(boton).toHaveFocus();

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(dialog.open).toBe(false);
    });
  });

  it("Dialog con closeOnEsc={false}: Escape cierra el menú y el diálogo sigue abierto con los siguientes", async () => {
    render(<MenuEnDialogo closeOnEsc={false} />);
    const dialog = await abrirDialogo();
    await abrirMenu();

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(dialog.open).toBe(true);
    expect(screen.getByRole("button", { name: "Acciones" })).toHaveFocus();

    await userEvent.keyboard("{Escape}".repeat(5));
    expect(dialog.open).toBe(true);
  });
});
