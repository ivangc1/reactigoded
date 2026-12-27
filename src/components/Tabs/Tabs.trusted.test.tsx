/**
 * Tabs con teclado y puntero reales, su CSS y el árbol de accesibilidad de
 * Chromium.
 */
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { page, userEvent } from "vitest/browser";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Checkbox } from "@/components/Checkbox";
import { Input, Label } from "@/components/Input";
import { Rating } from "@/components/Rating";
import { arbolDe } from "@/test/accesibilidad";
import { conBarra, ensanchaLaBarra } from "@/test/barra";
import { contrasteDelTexto, delSistema } from "@/test/colores";
import { emula } from "@/test/emula";
import { quieto } from "@/test/quieto";
import { conReset } from "@/test/reset";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type TabsContentProps,
  type TabsProps,
  type TabsTriggerProps,
} from "./index";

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

/** Con qué se nota en CSS, y cómo se hace. */
const ESTRECHAR: [string, consulta: string, estrecha: () => unknown][] = [
  ["la ventana", "@media", () => page.viewport(400, 800)],
  ["un contenedor", "@container", ensanchaLaBarra],
];

describe("TabsContent: el panel es parada de Tab solo si hace falta", () => {
  afterEach(() => page.viewport(1280, 800));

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
       <div style="content-visibility: hidden">Texto</div><button>Guardar</button>`,
    ],
    ["un botón que se ve en algo invisible", "<div style='visibility: hidden'>Texto <a href='#mas'>Ver más</a> <button style='visibility: visible'>Guardar</button></div>"],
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
    ["un texto, tras un botón invisible", "<button style='visibility: hidden'>Editar</button><p>Hola</p>"],
    ["un texto que se ve en algo invisible", "<div style='visibility: hidden'><p style='visibility: visible'>Hola</p></div><button>Editar</button>"],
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
          <AccordionTrigger>Envío</AccordionTrigger>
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

  it.each(ESTRECHAR)("y si al estrechar %s se ve otra cosa", async (_, consulta, estrecha) => {
    render(
      conBarra(
        <Ficha>
          <style>{`${consulta} (width < 40rem) { .ancho { display: none } }`}</style>
          <p className="ancho">Sin guardar</p>
          <button>Guardar</button>
        </Ficha>,
      ),
    );
    expect(await tabDesdeLaPestana()).toBe("panel");
    await quieto();
    await estrecha();
    await expect.poll(() => panel().tabIndex).toBe(-1);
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

  it.each(["display: none", "visibility: hidden"])(
    "vale también si se monta dentro de algo que aún no se ve: %s",
    async (estilo) => {
      const container = document.body.appendChild(document.createElement("div"));
      container.style.cssText = estilo;
      render(
        <Ficha>
          <button>Guardar</button>
        </Ficha>,
        { container },
      );
      container.style.cssText = "";
      expect(await tabDesdeLaPestana()).toBe("dentro");
    },
  );
});

/** Pestañas y paneles, con «Extras» apagada y «Envío» seleccionada. */
function Pedido({
  orden = ["Envío", "Extras", "Pago"],
  apagada = { disabled: true },
  ...props
}: TabsProps & { orden?: string[]; apagada?: Partial<TabsTriggerProps> }) {
  return (
    <>
      {/* Se mira el estado final, no el camino. */}
      <style>{"* { transition: none !important }"}</style>
      <a href="#antes">Antes</a>
      <Tabs defaultValue="Envío" {...props}>
        <TabsList aria-label="Pedido">
          {orden.map((nombre) => (
            <TabsTrigger key={nombre} value={nombre} {...(nombre === "Extras" ? apagada : {})}>
              {nombre}
            </TabsTrigger>
          ))}
        </TabsList>
        {orden.map((nombre) => (
          <TabsContent key={nombre} value={nombre}>{`Texto de ${nombre}`}</TabsContent>
        ))}
      </Tabs>
    </>
  );
}

const VARIANTES = [undefined, "brand", "secondary", "success", "warning", "danger", "info"] as const;

it("las que no caben pasan a la línea siguiente; en vertical van siempre en una columna", () => {
  const { rerender } = render(<Pedido style={{ width: 160 }} />);
  const lista = screen.getByRole("tablist");
  expect(lista.scrollWidth).toBe(lista.clientWidth);
  rerender(<Pedido orientation="vertical" style={{ height: 40 }} />);
  expect(new Set(screen.getAllByRole("tab").map((tab) => tab.getBoundingClientRect().x)).size).toBe(1);
});

describe("en vertical, el panel", () => {
  const enVertical = (contenido: ReactNode, { ancho = 400, alto }: { ancho?: number; alto?: number } = {}) => (
    <div style={{ width: ancho }}>
      <Tabs defaultValue="a" orientation="vertical" style={{ height: alto }}>
        <TabsList aria-label="Datos">
          <TabsTrigger value="a">Facturación</TabsTrigger>
          <TabsTrigger value="b">Envíos</TabsTrigger>
        </TabsList>
        <TabsContent value="a" style={{ overflow: alto ? "auto" : undefined }}>{contenido}</TabsContent>
      </Tabs>
    </div>
  );
  const medidas = () => {
    const [lista, abierto] = [screen.getByRole("tablist"), screen.getByRole("tabpanel")].map((el) => el.getBoundingClientRect());
    return { debajo: abierto!.top >= lista!.bottom, ancho: abierto!.width };
  };

  it("va al lado de la lista, y debajo si no le quedan 8rem", () => {
    const { rerender } = render(enVertical("Nada pendiente."));
    expect(medidas().debajo).toBe(false);
    rerender(enVertical("Nada pendiente.", { ancho: 200 }));
    expect(medidas()).toEqual({ debajo: true, ancho: 200 });
  });

  it.each([
    ["él", <div key="d" style={{ height: 900 }}>Enero</div>, "tabpanel"],
    ["lo que lleva dentro", <div key="r" role="region" aria-label="Mes" style={{ height: "100%", overflow: "auto" }}><div style={{ height: 900 }}>Enero</div></div>, "region"],
  ])("con un alto fijo no lo pasa, y se desplaza %s", (_, contenido, role) => {
    render(enVertical(contenido, { alto: 200 }));
    expect(screen.getByRole("tabpanel").offsetHeight).toBe(200);
    const { clientHeight, scrollHeight } = screen.getByRole(role);
    expect([clientHeight, scrollHeight]).toEqual([200, 900]);
  });
});

describe("la pestaña elegida", () => {
  it.each(["dark", "light"])("se lee en todos sus aspectos, en el tema %s", (tema) => {
    render(
      <section data-theme={tema} style={{ background: "var(--ig-bg-base)" }}>
        {VARIANTES.flatMap((variant) =>
          (["underline", "pills"] as const).flatMap((appearance) =>
            (["horizontal", "vertical"] as const).map((orientation) => {
              const nombre = `${orientation}, ${appearance}, ${variant ?? "sin color"}`;
              return (
                <Tabs key={nombre} defaultValue="a" orientation={orientation} appearance={appearance} variant={variant}>
                  <TabsList aria-label={nombre}>
                    <TabsTrigger value="a">{nombre}</TabsTrigger>
                  </TabsList>
                </Tabs>
              );
            }),
          ),
        )}
      </section>,
    );
    const elegidas = screen.getAllByRole("tab", { selected: true });
    expect(elegidas).toHaveLength(28);
    expect(elegidas.filter((tab) => contrasteDelTexto(tab) < 7).map((tab) => tab.textContent)).toEqual([]);
  });

  it.each([
    ["ltr", "right"],
    ["rtl", "left"],
  ] as const)("en vertical, su marca va sobre la línea de la lista (%s)", (dir, lado) => {
    const { rerender } = render(<div dir={dir}><Pedido orientation="vertical" /></div>);
    const lista = screen.getByRole("tablist");
    expect(pestana("Envío").getBoundingClientRect()[lado]).toBeCloseTo(lista.getBoundingClientRect()[lado]);
    expect(getComputedStyle(pestana("Envío")).borderInlineEndWidth).toBe("2px");
    // En píldoras la elegida lleva relleno: ni línea ni marca.
    rerender(<div dir={dir}><Pedido orientation="vertical" appearance="pills" /></div>);
    expect(getComputedStyle(lista).borderWidth).toBe("0px");
    expect(getComputedStyle(pestana("Envío")).borderWidth).toBe("0px");
  });
});

it("las flechas, Inicio y Fin se saltan las que esconde tu CSS, y no las eligen", async () => {
  const onValueChange = vi.fn();
  render(
    <>
      <style>{".oculta { display: none }"}</style>
      <Tabs defaultValue="Envío" onValueChange={onValueChange}>
        <TabsList aria-label="Pedido">
          {["Cesta", "Envío", "Datos", "Pago", "Dudas"].map((texto, i) => (
            <TabsTrigger key={texto} value={texto} className={i % 2 === 0 ? "oculta" : undefined}>{texto}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </>,
  );
  pestana("Envío").focus();
  const pasos = [["ArrowRight", "Pago"], ["ArrowRight", "Envío"], ["ArrowLeft", "Pago"], ["Home", "Envío"], ["End", "Pago"]] as const;
  for (const [tecla, destino] of pasos) {
    await userEvent.keyboard(`{${tecla}}`);
    expect(pestana(destino)).toHaveFocus();
  }
  expect(onValueChange.mock.calls.flat()).toEqual(pasos.map(([, destino]) => destino));
});

describe("si tu CSS esconde la elegida, a la lista se entra por la primera que se ve", () => {
  afterEach(() => page.viewport(1280, 800));

  const onValueChange = vi.fn();
  /** `ocultas`, las que esconde `regla`. */
  function Lista({ regla, ocultas = ["Cesta", "Envío"], ...props }: TabsProps & { regla: string; ocultas?: string[] }) {
    return conBarra(
      <>
        <style>{regla}</style>
        <label><input type="checkbox" /> Solo lo que falta</label>
        <Tabs {...props} onValueChange={onValueChange}>
          <TabsList aria-label="Pedido">
            {["Cesta", "Envío", "Datos", "Pago"].map((texto) => (
              <TabsTrigger key={texto} value={texto} disabled={texto === "Datos"} className={ocultas.includes(texto) ? "oculta" : undefined}>{texto}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </>,
    );
  }
  const paradas = () => screen.getAllByRole("tab", { hidden: true }).filter((tab) => tab.tabIndex === 0).map((tab) => tab.textContent);
  /** Pulsa Tab en lo de delante. La elegida sigue siendo la misma. */
  async function entraEn(parada: string) {
    screen.getByRole("checkbox").focus();
    await userEvent.tab();
    expect(pestana(parada)).toHaveFocus();
    expect(paradas()).toEqual([parada]);
    expect(onValueChange).not.toHaveBeenCalled();
  }

  it.each(ESTRECHAR)("al estrechar %s", async (_, consulta, estrecha) => {
    render(<Lista defaultValue="Envío" regla={`${consulta} (width < 40rem) { .oculta { display: none } }`} />);
    await quieto();
    expect(paradas()).toEqual(["Envío"]);
    await estrecha();
    await expect.poll(paradas).toEqual(["Pago"]);
    await entraEn("Pago");
    expect(screen.getByRole("tab", { selected: true, hidden: true })).toHaveTextContent("Envío");
  });

  it("y si vuelve a verse, otra vez por ella", async () => {
    await page.viewport(400, 800);
    render(<Lista defaultValue="Envío" regla="@media (width < 40rem) { .oculta { display: none } }" />);
    expect(paradas()).toEqual(["Pago"]);
    await page.viewport(1280, 800);
    await expect.poll(paradas).toEqual(["Envío"]);
    await entraEn("Envío");
  });

  it("también si la esconde algo que no se nota, como un `:has()`", async () => {
    render(<Lista defaultValue="Envío" regla=":has(:checked) .oculta { display: none }" />);
    await userEvent.click(screen.getByRole("checkbox"));
    await entraEn("Pago");
  });

  it("también desde el principio, y si ninguna tiene ese `value`", async () => {
    const { rerender } = render(<Lista defaultValue="Envío" regla=".oculta { display: none }" />);
    await entraEn("Pago");
    rerender(<Lista key="2" value="Otra" regla=".oculta { display: none }" />);
    await entraEn("Pago");
  });

  it("si las esconde todas, no cambia nada", async () => {
    const todas = { ocultas: ["Cesta", "Envío", "Datos", "Pago"], regla: ".oculta { display: none }" };
    const { rerender } = render(<Lista defaultValue="Envío" {...todas} />);
    await quieto();
    expect(paradas()).toEqual(["Envío"]);
    rerender(<Lista key="2" {...todas} />);
    expect(screen.getByRole("tab", { selected: true, hidden: true })).toHaveTextContent("Cesta");
  });
});

it("sin `value` ni `defaultValue` empieza en la primera que se ve", () => {
  render(
    <>
      <style>{".oculta { display: none }"}</style>
      <Tabs>
        <TabsList aria-label="Ficha">
          <TabsTrigger value="Resumen" className="oculta">Resumen</TabsTrigger>
          <TabsTrigger value="Datos" disabled>Datos</TabsTrigger>
          <TabsTrigger value="Notas">Notas</TabsTrigger>
        </TabsList>
      </Tabs>
    </>,
  );
  expect(screen.getByRole("tab", { selected: true })).toBe(pestana("Notas"));
});

describe("TabsTrigger deshabilitada: recibe el foco y no se selecciona", () => {
  const elegida = () => screen.getByRole("tab", { selected: true });

  it.each<[string, Partial<TabsTriggerProps>]>([
    ["disabled", { disabled: true }],
    ["aria-disabled", { "aria-disabled": true }],
    ["aria-disabled='true'", { "aria-disabled": "true" }],
  ])("con %s, ni el ratón ni Enter ni Espacio la seleccionan", async (_, apagada) => {
    const onClick = vi.fn();
    const onValueChange = vi.fn();
    render(<Pedido apagada={{ ...apagada, onClick, onClickCapture: onClick }} onValueChange={onValueChange} />);
    // Sin `force`, Playwright espera a que deje de estar deshabilitada.
    await userEvent.click(pestana("Extras"), { force: true });
    expect(pestana("Extras")).toHaveFocus();
    await userEvent.keyboard("{Enter} ");
    expect(elegida()).toBe(pestana("Envío"));
    expect(onClick).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(await arbolDe(pestana("Extras"))).toEqual(['tab "Extras" disabled focusable focused']);
  });

  it.each([
    ["horizontal", "{ArrowRight}", "{ArrowLeft}"],
    ["vertical", "{ArrowDown}", "{ArrowUp}"],
  ] as const)("en %s, las flechas pasan por ella y solo mueven el foco", async (orientation, siguiente, anterior) => {
    const onValueChange = vi.fn();
    const alPulsar = vi.fn();
    render(<Pedido orientation={orientation} onValueChange={onValueChange} />);
    pestana("Extras").addEventListener("click", alPulsar);
    pestana("Envío").focus();
    await userEvent.keyboard(siguiente);
    expect(pestana("Extras")).toHaveFocus();
    expect(elegida()).toBe(pestana("Envío"));
    expect(alPulsar).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard(siguiente);
    expect(pestana("Pago")).toHaveFocus();
    expect(elegida()).toBe(pestana("Pago"));
    await userEvent.keyboard(anterior + anterior);
    expect(pestana("Envío")).toHaveFocus();
    expect(elegida()).toBe(pestana("Envío"));
    expect(onValueChange.mock.calls).toEqual([["Pago"], ["Envío"]]);
  });

  it("si el padre aún no ha cambiado el valor, la flecha de vuelta pide la que estaba", async () => {
    const onValueChange = vi.fn();
    render(<Pedido orden={["Envío", "Pago"]} value="Envío" onValueChange={onValueChange} />);
    pestana("Envío").focus();
    await userEvent.keyboard("{ArrowRight}{ArrowLeft}");
    expect(pestana("Envío")).toHaveFocus();
    expect(onValueChange.mock.calls).toEqual([["Pago"], ["Envío"]]);
  });

  it.each([
    ["Home", ["Extras", "Envío", "Pago"]],
    ["End", ["Envío", "Pago", "Extras"]],
  ])("%s también llega a ella", async (tecla, orden) => {
    render(<Pedido orden={orden} />);
    pestana("Envío").focus();
    await userEvent.keyboard(`{${tecla}}`);
    expect(pestana("Extras")).toHaveFocus();
    expect(elegida()).toBe(pestana("Envío"));
  });

  it.each([
    ["delante", ["Extras", "Envío"], "{ArrowLeft}"],
    ["detrás", ["Envío", "Extras"], "{ArrowRight}"],
  ])("con ella %s, la lista sigue siendo una sola parada de Tab", async (_, orden, flecha) => {
    render(<Pedido orden={orden} />);
    pestana("Envío").focus();
    await userEvent.keyboard(flecha);
    expect(pestana("Extras")).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("tabpanel")).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(pestana("Envío")).toHaveFocus();
    await userEvent.keyboard(flecha);
    await userEvent.tab({ shift: true });
    expect(screen.getByRole("link", { name: "Antes" })).toHaveFocus();
  });

  it("si se deshabilita con el foco puesto, no lo pierde", async () => {
    const { rerender } = render(<Pedido apagada={{}} />);
    await userEvent.click(pestana("Extras"));
    rerender(<Pedido />);
    expect(elegida()).toBe(pestana("Extras"));
    // Al `disabled` nativo se lo quita el navegador en el siguiente fotograma.
    await new Promise(requestAnimationFrame);
    await userEvent.keyboard("{ArrowRight}");
    expect(pestana("Pago")).toHaveFocus();
  });

  describe("su aspecto", () => {
    afterEach(async () => {
      conReset(true);
      await emula();
    });

    it.each([true, false])("es el mismo con y sin reset (%s), con el ratón y con el foco", async (reset) => {
      conReset(reset);
      render(<Pedido />);
      const extras = pestana("Extras");
      const aspecto = () => {
        const { color, cursor, filter, opacity, transform } = getComputedStyle(extras);
        return { color, cursor, filter, opacity, transform };
      };
      const vistos = [aspecto()];
      await userEvent.hover(extras, { force: true });
      expect(extras.matches(":hover")).toBe(true);
      vistos.push(aspecto());
      extras.addEventListener("mousedown", () => vistos.push(aspecto()));
      await userEvent.click(extras, { force: true });
      await userEvent.keyboard("{ArrowLeft}{ArrowRight}");
      expect(extras.matches(":focus-visible")).toBe(true);
      vistos.push(aspecto());
      // Sin opacidad: atenuaría también el anillo de foco.
      expect(vistos).toEqual(
        Array(4).fill({
          color: delSistema("var(--ig-text-disabled)"),
          cursor: "not-allowed",
          filter: "none",
          opacity: "1",
          transform: "none",
        }),
      );
    });

    it.each(["underline", "pills"] as const)("también si es la seleccionada, en todas las variantes (%s)", (appearance) => {
      render(
        VARIANTES.map((variant) => (
          <Pedido key={variant ?? "sin"} value="Extras" onValueChange={() => {}} variant={variant} appearance={appearance} />
        )),
      );
      for (const extras of screen.getAllByRole("tab", { selected: true })) {
        expect(getComputedStyle(extras).color).toBe(delSistema("var(--ig-text-disabled)"));
        expect(contrasteDelTexto(extras)).toBeGreaterThanOrEqual(3);
      }
    });

    it.each([
      { appearance: "underline", value: "Envío" },
      { appearance: "pills", value: "Envío" },
      { appearance: "underline", value: "Extras" },
      { appearance: "pills", value: "Extras" },
    ] as const)("con colores forzados, solo ella va en GrayText ($appearance, elegida: $value)", async ({ appearance, value }) => {
      await emula({ "forced-colors": "active" });
      render(<Pedido appearance={appearance} value={value} onValueChange={() => {}} />);
      const grises = screen
        .getAllByRole("tab")
        .filter((tab) => getComputedStyle(tab).color === delSistema("GrayText"));
      expect(grises).toEqual([pestana("Extras")]);
      for (const tab of screen.getAllByRole("tab")) {
        expect(contrasteDelTexto(tab), tab.textContent).toBeGreaterThan(4.5);
      }
    });
  });
});

describe("al quitar una pestaña", () => {
  type Elegir = (quedan: string[], setValue: (value: string) => void) => void;

  /** Se cierran con Supr. Con `elegir`, el valor lo lleva el padre. */
  function Cerrables({ onValueChange, elegir, oculta }: { onValueChange?: (value: string) => void; elegir?: Elegir; oculta?: string }) {
    const [ids, setIds] = useState(["uno", "dos", "tres"]);
    const [value, setValue] = useState("dos");
    const cerrar = (id: string) => {
      const quedan = ids.filter((otro) => otro !== id);
      setIds(quedan);
      elegir?.(quedan, setValue);
    };
    return (
      <>
        <style>{".oculta { display: none }"}</style>
        <button onClick={() => { cerrar("dos"); }}>Cerrar dos</button>
        <Tabs {...(elegir ? { value } : { defaultValue: "dos" })} onValueChange={onValueChange}>
          <TabsList aria-label="Documentos">
            {ids.map((id) => (
              <TabsTrigger key={id} value={id} className={id === oculta ? "oculta" : undefined} onKeyDown={(e) => { if (e.key === "Delete") cerrar(id); }}>
                {id}
              </TabsTrigger>
            ))}
          </TabsList>
          {ids.map((id) => (
            <TabsContent key={id} value={id}>{`Texto de ${id}`}</TabsContent>
          ))}
        </Tabs>
      </>
    );
  }
  const elegida = () => screen.queryByRole("tab", { selected: true })?.textContent;

  it.each([false, true])("el foco pasa a la de al lado, que queda elegida (StrictMode: %s)", async (estricto) => {
    const onValueChange = vi.fn();
    render(<Cerrables onValueChange={onValueChange} />, { reactStrictMode: estricto });
    pestana("dos").focus();
    await userEvent.keyboard("{Delete}");
    expect(pestana("tres")).toHaveFocus();
    expect(elegida()).toBe("tres");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Texto de tres");
    await userEvent.keyboard("{Delete}");
    expect(pestana("uno")).toHaveFocus();
    expect(elegida()).toBe("uno");
    expect(onValueChange.mock.calls).toEqual([["tres"], ["uno"]]);
  });

  it("si tu CSS esconde la de al lado, va a la siguiente que se ve", async () => {
    render(<Cerrables oculta="tres" />);
    pestana("dos").focus();
    await userEvent.keyboard("{Delete}");
    expect(pestana("uno")).toHaveFocus();
    expect(elegida()).toBe("uno");
  });

  it("si el foco está en otro sitio, no lo mueve", async () => {
    render(<Cerrables />);
    await userEvent.click(boton("Cerrar dos"));
    expect(elegida()).toBe("tres");
    expect(boton("Cerrar dos")).toHaveFocus();
  });

  it("si el padre elige otra a la vez, va a esa; si no elige, a la de al lado, sin elegirla", async () => {
    const onValueChange = vi.fn();
    const { unmount } = render(
      <Cerrables onValueChange={onValueChange} elegir={([primera], setValue) => { if (primera) setValue(primera); }} />,
    );
    pestana("dos").focus();
    await userEvent.keyboard("{Delete}");
    expect(pestana("uno")).toHaveFocus();
    expect(elegida()).toBe("uno");
    unmount();

    const avisos = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Cerrables onValueChange={onValueChange} elegir={() => {}} />);
    pestana("dos").focus();
    await userEvent.keyboard("{Delete}");
    expect(pestana("tres")).toHaveFocus();
    expect(elegida()).toBeUndefined();
    expect(avisos.mock.calls).toEqual([[expect.stringContaining('<Tabs value="dos">')]]);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
