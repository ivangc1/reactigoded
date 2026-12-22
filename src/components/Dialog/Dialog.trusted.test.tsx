/**
 * Escape sobre diálogos abiertos, con teclado de confianza: a cuál llega y si lo
 * cierra lo decide el navegador, y un Escape sintético no lo dispara.
 */
import { StrictMode } from "react";
import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import {
  AlertDialogContent,
  type AlertDialogContentProps,
} from "@/components/AlertDialog";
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
  vi.waitFor(
    () => {
      const cuadros = screen.getAllByText(/^Abrir /).map((trigger) => ({
        nombre: trigger.textContent.replace("Abrir ", ""),
        enReact: trigger.getAttribute("aria-expanded") === "true",
      }));
      const enNavegador = cuadros.filter((c) =>
        screen.getByTestId(c.nombre).matches(":modal"),
      );
      expect(enNavegador.map((c) => c.nombre)).toEqual(nombres);
      expect(cuadros.filter((c) => c.enReact)).toEqual(enNavegador);
    },
    { timeout: 3000 },
  );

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
  await vi.waitFor(() => {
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
