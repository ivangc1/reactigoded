/**
 * Tabs con teclado y puntero reales y su CSS, en Chromium.
 */
import { useEffect, useState, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Accordion, AccordionContent, AccordionHeader, AccordionItem } from "@/components/Accordion";
import { Checkbox } from "@/components/Checkbox";
import { Input, Label } from "@/components/Input";
import { Rating } from "@/components/Rating";
import { Tabs, TabsContent, TabsList, TabsTrigger, type TabsContentProps } from "./index";

const pestana = (name: string) => screen.getByRole("tab", { name });
const boton = (name: string) => screen.getByRole("button", { name });
const panel = () => screen.getByTestId("panel");

/** Un botón que se deshabilita al pulsarlo. */
function Enviar() {
  const [enviado, setEnviado] = useState(false);
  return (
    <button
      disabled={enviado}
      onClick={() => {
        setEnviado(true);
      }}
    >
      Enviar
    </button>
  );
}

function Ficha({ children, ...props }: Omit<TabsContentProps, "value">) {
  return (
    <Tabs defaultValue="datos">
      <TabsList aria-label="Ficha">
        <TabsTrigger value="datos">Datos</TabsTrigger>
        <TabsTrigger value="notas">Notas</TabsTrigger>
      </TabsList>
      <TabsContent data-testid="panel" {...props} value="datos">
        {children}
      </TabsContent>
      <TabsContent {...props} value="notas">
        <Enviar />
      </TabsContent>
    </Tabs>
  );
}

/** Pulsa Tab en la pestaña y dice dónde cae el foco. */
async function tabDesdeLaPestana(): Promise<"panel" | "dentro" | "fuera"> {
  pestana("Datos").focus();
  await userEvent.tab();
  if (document.activeElement === panel()) return "panel";
  return panel().contains(document.activeElement) ? "dentro" : "fuera";
}

describe("TabsContent: el panel es parada de Tab solo si hace falta", () => {
  it.each([
    ["un botón", "<button>Guardar</button>"],
    ["un enlace", "<p><a href='#mas'>Ver más</a> en la web</p>"],
    ["un campo con su etiqueta", "<label for='n'>Nombre</label><input id='n'>"],
    ["un campo dentro de su etiqueta", "<label><b>Nombre</b> <input></label>"],
    ["un desplegable", "<details><summary>Más</summary>Texto</details>"],
    ["un texto editable", "<div contenteditable>Escribe</div>"],
    ["un audio con controles", "<audio controls></audio>"],
    ["una región enfocable", "<div role='region' aria-label='Log' tabindex='0'>Texto</div>"],
    [
      "un botón, tras lo que no se ve ni se lee",
      `<style>.fuera { display: none } .oculto { visibility: hidden }</style>
       <h2 hidden>Datos</h2><p class="fuera">Texto</p><p class="oculto">Texto</p><p inert>Texto</p>
       <span aria-hidden="true">★</span><img alt="" src="data:,"><input type="hidden"><hr>
       <button>Guardar</button>`,
    ],
  ])("si empieza por %s, Tab va derecho a él", async (_, __html) => {
    render(
      <Ficha>
        <div dangerouslySetInnerHTML={{ __html }} />
      </Ficha>,
    );
    expect(await tabDesdeLaPestana()).toBe("dentro");
  });

  it.each([
    ["nada", ""],
    ["texto", "<p>Hola</p>"],
    ["un encabezado", "<h2>Datos</h2><button>Guardar</button>"],
    ["un encabezado enfocable solo por código", "<h2 tabindex='-1'>Datos</h2><button>Guardar</button>"],
    ["una imagen", "<img alt='Plano' src='data:,'><button>Guardar</button>"],
    ["un gráfico", "<svg><path /></svg><button>Guardar</button>"],
    ["un botón deshabilitado", "<button disabled>Guardar</button><a href='#mas'>Ver más</a>"],
    ["un botón al que Tab no llega", "<button tabindex='-1'>Copiar</button><p>Hola</p>"],
    ["un campo deshabilitado", "<label>Nombre <input disabled></label><button>Editar</button>"],
    ["un <a> sin href", "<a>Ver más</a><button>Guardar</button>"],
    ["una etiqueta sin campo", "<label>Nombre</label><button>Guardar</button>"],
    ["una barra de progreso", "<progress value='1' max='3'></progress><button>Cancelar</button>"],
    ["algo vacío con nombre", "<span role='status' aria-label='Al día'></span><button>Editar</button>"],
  ])("si empieza por %s, Tab para en el panel", async (_, __html) => {
    render(
      <Ficha>
        <div dangerouslySetInnerHTML={{ __html }} />
      </Ficha>,
    );
    expect(await tabDesdeLaPestana()).toBe("panel");
  });

  it.each<[string, ReactNode]>([
    [
      "Label e Input",
      <div key="1">
        <Label htmlFor="n">Nombre</Label>
        <Input id="n" />
      </div>,
    ],
    ["Checkbox", <Checkbox key="1">Acepto</Checkbox>],
    [
      "Accordion",
      <Accordion key="1">
        <AccordionItem value="a">
          <AccordionHeader>Envío</AccordionHeader>
          <AccordionContent>En dos días</AccordionContent>
        </AccordionItem>
      </Accordion>,
    ],
    ["Rating, con la tercera estrella", <Rating key="1" defaultValue={3} aria-label="Nota" />],
    [
      "otras Tabs, con la segunda",
      <Tabs key="1" defaultValue="y">
        <TabsList aria-label="Dentro">
          <TabsTrigger value="x">X</TabsTrigger>
          <TabsTrigger value="y">Y</TabsTrigger>
        </TabsList>
      </Tabs>,
    ],
  ])("si empieza por %s, Tab va derecho a él", async (_, contenido) => {
    render(<Ficha>{contenido}</Ficha>);
    expect(await tabDesdeLaPestana()).toBe("dentro");
  });

  it("se ajusta si el contenido llega de la red, sin que el panel pierda el foco", async () => {
    let llega!: (nombre: string) => void;
    const datos = new Promise<string>((resolve) => {
      llega = resolve;
    });
    function Perfil() {
      const [nombre, setNombre] = useState<string>();
      useEffect(() => {
        void datos.then(setNombre);
      }, []);
      if (nombre === undefined) return "Cargando…";
      return <Input aria-label="Nombre" defaultValue={nombre} />;
    }
    render(
      <Ficha>
        <Perfil />
      </Ficha>,
    );
    expect(await tabDesdeLaPestana()).toBe("panel");
    llega("Ana");
    const nombre = await screen.findByDisplayValue("Ana");
    expect(panel()).toHaveFocus();
    await userEvent.tab();
    expect(nombre).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(pestana("Datos")).toHaveFocus();
  });

  it("y si lo que cambia es un texto", async () => {
    const con = (aviso: string) => (
      <Ficha>
        <p>{aviso}</p>
        <button>Guardar</button>
      </Ficha>
    );
    const { rerender } = render(con(" "));
    expect(await tabDesdeLaPestana()).toBe("dentro");
    rerender(con("Sin guardar"));
    expect(await tabDesdeLaPestana()).toBe("panel");
  });

  it.each([false, true])(
    "y si lo primero se deshabilita, en un panel que se abre después (keepMounted: %s)",
    async (keepMounted) => {
      render(<Ficha keepMounted={keepMounted}>Hola</Ficha>);
      await userEvent.click(pestana("Notas"));
      await userEvent.tab();
      expect(boton("Enviar")).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      expect(boton("Enviar")).toBeDisabled();
      await userEvent.click(pestana("Notas"));
      await userEvent.tab();
      expect(screen.getByRole("tabpanel")).toHaveFocus();
    },
  );

  it("si el consumer pasa tabIndex, gana el suyo", async () => {
    const { rerender } = render(<Ficha tabIndex={-1}>Hola</Ficha>);
    expect(await tabDesdeLaPestana()).toBe("fuera");
    rerender(
      <Ficha tabIndex={0}>
        <button>Guardar</button>
      </Ficha>,
    );
    expect(await tabDesdeLaPestana()).toBe("panel");
  });

  it("vale también si se monta dentro de algo que aún no se ve", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    container.hidden = true;
    render(
      <Ficha>
        <button>Guardar</button>
      </Ficha>,
      { container },
    );
    container.hidden = false;
    expect(await tabDesdeLaPestana()).toBe("dentro");
  });
});
