/**
 * Escape sobre diálogos abiertos, con teclado de confianza: a cuál llega y si lo
 * cierra lo decide el navegador, y un Escape sintético no lo dispara.
 */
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
}

function Cuadro({
  nombre,
  Contenido = DialogContent,
  children,
  ...props
}: CuadroProps) {
  return (
    <Dialog>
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

const pulsar = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

/**
 * Espera a que estén abiertos justo esos, para el navegador y para React. El
 * navegador cierra primero y su evento `close` puede tardar medio segundo: hasta
 * que no dicen lo mismo no ha pasado todo.
 */
const esperarAbiertos = (...nombres: string[]) =>
  vi.waitFor(
    () => {
      const botones = screen.getAllByText(/^Abrir /).map((boton) => ({
        nombre: boton.textContent.replace("Abrir ", ""),
        enReact: boton.getAttribute("aria-expanded") === "true",
      }));
      const navegador = botones.filter((b) =>
        screen.getByTestId(b.nombre).matches(":modal"),
      );
      expect(navegador.map((b) => b.nombre)).toEqual(nombres);
      expect(botones.filter((b) => b.enReact)).toEqual(navegador);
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
