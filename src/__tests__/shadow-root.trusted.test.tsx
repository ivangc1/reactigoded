/**
 * Dentro de un shadow root, para el documento el foco lo tiene el elemento que lo lleva. En
 * Chromium y con el teclado de verdad: es el navegador el que quita el foco.
 */
import { createRef, useState, type ReactNode } from "react";
import { expect, it, onTestFinished } from "vitest";
import { render, waitFor, within } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Button } from "@/components/Button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/Dialog";
import { Pagination } from "@/components/Pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/Tabs";
import { ToastProvider, useToast } from "@/components/Toast";
import { Tooltip } from "@/components/floating/Tooltip";

/** Pinta en un shadow root. `foco` dice cómo se llama lo que lo tiene ahí dentro. */
function enSombra(pinta: (sitio: HTMLElement) => ReactNode) {
  const anfitrion = document.createElement("div");
  document.body.append(anfitrion);
  onTestFinished(() => {
    anfitrion.remove();
  });
  const raiz = anfitrion.attachShadow({ mode: "open" });
  const [container, sitio] = [document.createElement("div"), document.createElement("div")];
  raiz.append(container, sitio);
  render(pinta(sitio), { container });
  const foco = () => raiz.activeElement?.getAttribute("aria-label") ?? raiz.activeElement?.textContent;
  const enfoca = (nombre: string, role = "button") => {
    within(container).getByRole(role, { name: nombre }).focus();
  };
  return { sitio, foco, enfoca };
}

it("Pagination: si «Siguiente» se apaga, el foco va a la página actual", async () => {
  const { foco, enfoca } = enSombra(() => <Pagination totalPages={3} defaultPage={2} />);
  enfoca("Siguiente");
  await userEvent.keyboard("{Enter}");
  await waitFor(() => {
    expect(foco()).toBe("Página 3");
  });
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
  const { foco, enfoca } = enSombra(() => <Fichas />);
  enfoca("Boreal", "tab");
  await userEvent.keyboard("{Delete}");
  await waitFor(() => {
    expect(foco()).toBe("Cobre");
  });
});

it("Tooltip: sigue abierto si el puntero se va y el botón tiene el foco del teclado", async () => {
  const boton = createRef<HTMLButtonElement>();
  const { sitio, foco } = enSombra((nodo) => (
    <Tooltip content="Guarda los cambios" openDelay={0} container={nodo}>
      <button ref={boton} type="button">
        Guardar
      </button>
    </Tooltip>
  ));
  await userEvent.tab();
  expect(foco()).toBe("Guardar");
  await within(sitio).findByRole("tooltip");
  boton.current?.dispatchEvent(new MouseEvent("mouseenter"));
  boton.current?.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: document.body }));
  // Lo que tarda en cerrarse cuando sí toca.
  await new Promise((sigue) => {
    setTimeout(sigue, 500);
  });
  expect(within(sitio).getByRole("tooltip")).toBeVisible();
});

it("Toast: al quitarlos uno a uno, el foco pasa al siguiente y vuelve a donde estaba", async () => {
  function Avisar() {
    const { toast } = useToast();
    return (
      <button
        type="button"
        onClick={() => {
          for (const title of ["Uno", "Dos", "Tres"]) toast({ title, duration: 0 });
        }}
      >
        Avisar
      </button>
    );
  }
  const { sitio, foco, enfoca } = enSombra((nodo) => (
    <ToastProvider container={nodo}>
      <Avisar />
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
  const { foco, enfoca } = enSombra(() => <Ficha />);
  enfoca("Abrir");
  for (const siguiente of ["Preguntar", "Descartar", "Abrir"]) {
    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(foco()).toBe(siguiente);
    });
  }
});
