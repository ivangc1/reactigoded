/** Quién está encima, para lo que tenga que verse con un diálogo abierto. */
import { useSyncExternalStore } from "react";
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Dialog, DialogContent } from "./index";
import { subscribeOpenDialogs, topDialog } from "./openDialogs";

function Encima() {
  const dialog = useSyncExternalStore(subscribeOpenDialogs, () => topDialog(document), () => null);
  return <output>{dialog?.getAttribute("aria-label") ?? "ninguno"}</output>;
}

it("dice cuál está encima cada vez que se abre o se cierra uno", () => {
  const app = (...abiertos: string[]) => (
    <>
      <Encima />
      {["Ficha", "Aviso", "Ayuda"].map((nombre) => (
        <Dialog key={nombre} open={abiertos.includes(nombre)} onOpenChange={() => {}}>
          <DialogContent aria-label={nombre} />
        </Dialog>
      ))}
    </>
  );
  const { rerender } = render(app());
  const encima = (...abiertos: string[]) => {
    rerender(app(...abiertos));
    return screen.getByRole("status").textContent;
  };
  expect(encima()).toBe("ninguno");
  expect(encima("Aviso")).toBe("Aviso");
  // El orden es el de abrirse, no el de la página.
  expect(encima("Aviso", "Ficha")).toBe("Ficha");
  expect(encima("Aviso", "Ficha", "Ayuda")).toBe("Ayuda");
  // Se va uno de en medio.
  expect(encima("Aviso", "Ayuda")).toBe("Ayuda");
  expect(encima("Aviso")).toBe("Aviso");
  rerender(<Encima />);
  expect(screen.getByRole("status")).toHaveTextContent("ninguno");
});
