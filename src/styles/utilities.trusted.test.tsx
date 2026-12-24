/**
 * Las clases de `igoded-utilities.css` en Chromium: puestas en un componente, al
 * imprimir y con colores forzados.
 */
import { afterEach, describe, expect, it } from "vitest";
import type { CSSProperties } from "react";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { Button } from "@/components/Button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Card } from "@/components/Card";
import { Dialog, DialogContent, DialogHeader } from "@/components/Dialog";
import { Input } from "@/components/Input";
import { Table, TableBody, TableCell, TableRow } from "@/components/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/Tabs";
import utilidades from "@/styles/igoded-utilities.css?inline";
import { delSistema } from "@/test/colores";
import { fotografiar } from "@/test/foto";

const estilo = (el: Element) => getComputedStyle(el);

/** El anillo del elemento con el foco, tras pulsar Tab. */
const anillo = async (): Promise<string[]> => {
  await userEvent.keyboard("{Tab}");
  const { boxShadow, outline } = estilo(document.activeElement!);
  return [boxShadow, outline];
};

/** Se mira el estado final, no el camino. */
const sinTransiciones = <style>{"* { transition: none !important }"}</style>;

afterEach(() => cdp().send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "forced-colors", value: "" }] }));

describe("una utilidad en el `className` de un componente", () => {
  it("le gana al componente", () => {
    render(
      <>
        <Button className="ig-p-8 ig-rounded-none ig-text-3xl">Botón</Button>
        <Card className="ig-rounded-none ig-bg-muted" data-testid="tarjeta">Tarjeta</Card>
        <Input aria-label="Campo" className="ig-p-8" />
        <p className="ig-bg-muted" data-testid="muestra">Muestra</p>
      </>,
    );
    const boton = estilo(screen.getByRole("button"));
    expect([boton.padding, boton.borderRadius, boton.fontSize]).toEqual(["32px", "0px", "30px"]);
    const tarjeta = estilo(screen.getByTestId("tarjeta"));
    expect(tarjeta.borderRadius).toBe("0px");
    expect(tarjeta.backgroundColor).toBe(estilo(screen.getByTestId("muestra")).backgroundColor);
    expect(estilo(screen.getByRole("textbox")).padding).toBe("32px");
  });

  it("también en las partes, y con el puntero encima", async () => {
    render(
      <>
        {sinTransiciones}
        <Dialog defaultOpen>
          <DialogContent>
            <DialogHeader>
              <h2 className="ig-text-3xl">Título</h2>
            </DialogHeader>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="ig-text-right ig-p-8">Celda</TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <Tabs variant="brand" defaultValue="una">
              <TabsList aria-label="Pestañas">
                <TabsTrigger value="una" className="ig-bg-muted ig-text-left">Una</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button appearance="outline" className="ig-bg-muted">Botón</Button>
          </DialogContent>
        </Dialog>
        <p className="ig-bg-muted" data-testid="muestra">Muestra</p>
      </>,
    );
    const fondo = estilo(screen.getByTestId("muestra")).backgroundColor;
    expect(estilo(screen.getByRole("heading")).fontSize).toBe("30px");
    const celda = estilo(screen.getByRole("cell"));
    expect([celda.textAlign, celda.padding]).toEqual(["right", "32px"]);
    const pestana = estilo(screen.getByRole("tab"));
    expect([pestana.textAlign, pestana.backgroundColor]).toEqual(["left", fondo]);
    const boton = screen.getByRole("button", { name: "Botón" });
    await userEvent.hover(boton);
    expect(boton.matches(":hover")).toBe(true);
    expect(estilo(boton).backgroundColor).toBe(fondo);
  });

  it("no enseña lo que está cerrado", () => {
    render(
      <>
        <Tabs defaultValue="una">
          <TabsList aria-label="Pestañas">
            <TabsTrigger value="una">Una</TabsTrigger>
            <TabsTrigger value="dos">Dos</TabsTrigger>
          </TabsList>
          <TabsContent value="una" keepMounted className="ig-flex">Panel uno</TabsContent>
          <TabsContent value="dos" keepMounted className="ig-flex">Panel dos</TabsContent>
        </Tabs>
        <Accordion type="multiple" defaultValue={["una"]}>
          <AccordionItem value="una">
            <AccordionTrigger>Una</AccordionTrigger>
            <AccordionContent keepMounted className="ig-flex">
              Sección una
              <Accordion type="single">
                <AccordionItem value="dentro">
                  <AccordionTrigger>Dentro</AccordionTrigger>
                  <div>
                    <AccordionContent keepMounted className="ig-flex">Sección de dentro</AccordionContent>
                  </div>
                </AccordionItem>
              </Accordion>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <Dialog>
          <DialogContent aria-label="Diálogo" className="ig-flex">Diálogo</DialogContent>
        </Dialog>
      </>,
    );
    const display = (selector: string) => [...document.querySelectorAll(selector)].map((el) => estilo(el).display);
    expect(display(".ig-tabs-content")).toEqual(["flex", "none"]);
    expect(display(".ig-accordion-content")).toEqual(["flex", "none"]);
    expect(display(".ig-dialog")).toEqual(["none"]);
  });

  it("no le quita el anillo del foco", async () => {
    render(
      <>
        {sinTransiciones}
        <Button>Uno</Button>
        <Button className="ig-shadow-lg ig-outline-none">Dos</Button>
      </>,
    );
    const uno = await anillo();
    expect(uno[0]).not.toBe("none");
    expect(await anillo()).toEqual(uno);
    expect(screen.getByRole("button", { name: "Dos" })).toHaveFocus();
  });
});

describe("`ig-focus-ring`", () => {
  const enlace = <a href="#dos" className="ig-focus-ring">Dos</a>;

  it("es el anillo de los componentes", async () => {
    render(<>{sinTransiciones}<Button>Uno</Button>{enlace}</>);
    const uno = await anillo();
    const dos = await anillo();
    expect(screen.getByRole("link", { name: "Dos" })).toHaveFocus();
    expect(dos[0]).toContain(uno[0]);
    expect(dos[1]).toBe(uno[1]);
  });

  it("no sale al pulsar con el ratón", async () => {
    render(enlace);
    const dos = screen.getByRole("link", { name: "Dos" });
    await userEvent.click(dos);
    expect(dos).toHaveFocus();
    expect(estilo(dos).boxShadow).toBe("none");
  });

  it("se ve también con colores forzados, donde no hay sombras", async () => {
    await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
    render(enlace);
    const [sombra, contorno] = await anillo();
    expect(sombra).toBe("none");
    expect(contorno).toMatch(/^2px solid/);
  });
});

it.each([
  ["ig-outline", "1px solid"],
  ["ig-outline-2 ig-outline-brand", "2px solid"],
  ["ig-outline-dashed ig-outline-4", "4px dashed"],
  ["ig-outline-2 ig-outline-0", "0px solid"],
  ["ig-outline-brand", "0px none"],
])("`%s` pinta un contorno de %s", (clases, esperado) => {
  render(<p className={clases}>Texto</p>);
  const { outlineWidth, outlineStyle } = estilo(screen.getByText("Texto"));
  expect(`${outlineStyle === "none" ? "0px" : outlineWidth} ${outlineStyle}`).toBe(esperado);
});

describe("lo que se pinta desde fuera llega a lo de dentro, y manda lo más cercano", () => {
  const parte = (texto: string, nombre: string) => getComputedStyle(screen.getByText(texto), nombre);

  it("la selección", () => {
    render(
      <>
        <p>Fuera</p>
        <section className="ig-selection-danger">
          <p>De peligro</p>
          <div className="ig-selection-brand">
            <p className="ig-text-success">De marca</p>
            <p className="ig-selection-default">Como fuera</p>
          </div>
        </section>
      </>,
    );
    const de = (texto: string) => {
      const { backgroundColor, color } = parte(texto, "::selection");
      return [backgroundColor, color];
    };
    expect(de("De peligro")[0]).toBe(delSistema("color-mix(in srgb, var(--ig-danger) 40%, transparent)"));
    expect(de("De marca")).toEqual(["color-mix(in srgb, var(--ig-brand) 40%, transparent)", "var(--ig-success)"].map(delSistema));
    expect(de("Como fuera")).toEqual(de("Fuera"));
  });

  it("las viñetas", () => {
    render(
      <ul className="ig-marker-danger ig-marker-lg">
        <li>De peligro</li>
        <li className="ig-marker-brand">De marca</li>
        <li>
          <ol className="ig-marker-brand">
            <li>De marca también</li>
          </ol>
        </li>
      </ul>,
    );
    const colores = ["De peligro", "De marca", "De marca también"].map((texto) => parte(texto, "::marker").color);
    expect(colores).toEqual(["danger", "brand", "brand"].map((color) => delSistema(`var(--ig-${color})`)));
    expect(parte("De peligro", "::marker").fontSize).toBe("20px");
    expect(estilo(screen.getByText("De peligro")).color).toBe(estilo(document.body).color);
  });
});

it("`ig-mask-squircle` llega más a las esquinas que un círculo, y no del todo", async () => {
  render(<div className="ig-mask-squircle ig-bg-black" style={{ width: 100, height: 100 }} data-testid="icono" />);
  const punto = await fotografiar(screen.getByTestId("icono"));
  const pintado = (x: number, y: number) => String(punto(x, y)) === String(punto(50, 50));
  // En (12, 12) un círculo ya no pinta; en (3, 3), ella tampoco.
  expect([pintado(12, 12), pintado(3, 3)]).toEqual([true, false]);
});

it("`ig-print-hidden` y `ig-print-only`: una sale en pantalla y la otra en papel", async () => {
  render(
    <>
      <p className="ig-print-hidden">Pantalla</p>
      <p className="ig-print-only">Papel</p>
      <p className="ig-flex ig-print-only">Papel, en fila</p>
    </>,
  );
  const seVen = () => ["Pantalla", "Papel"].filter((texto) => estilo(screen.getByText(texto)).display !== "none");
  expect(seVen()).toEqual(["Pantalla"]);
  await cdp().send("Emulation.setEmulatedMedia", { media: "print" });
  expect(seVen()).toEqual(["Papel"]);
  expect(estilo(screen.getByText("Papel, en fila")).display).toBe("flex");
});

it("`ig-space-x` e `ig-divide-x` separan por el lado en el que empieza el texto", () => {
  render(
    <div dir="rtl" className="ig-flex ig-space-x-4 ig-divide-x">
      <span>uno</span>
      <span>dos</span>
    </div>,
  );
  const dos = estilo(screen.getByText("dos"));
  expect([dos.marginRight, dos.borderRightWidth]).toEqual(["16px", "1px"]);
  expect([dos.marginLeft, dos.borderLeftWidth]).toEqual(["0px", "0px"]);
});

it("las de dos lados siguen al texto si va de arriba abajo", () => {
  render(<div className="ig-px-4 ig-my-2 ig-border-x" style={{ writingMode: "vertical-rl" }}>Texto</div>);
  const { padding, margin, borderWidth } = estilo(screen.getByText("Texto"));
  expect(`${padding} / ${margin} / ${borderWidth}`).toBe("16px 0px / 0px 8px / 1px 0px");
});

it.each(["all", "colors", "opacity", "shadow", "transform"])("`ig-transition-%s` dura algo por sí sola", (que) => {
  render(<p className={`ig-transition-${que}`}>Texto</p>);
  expect(estilo(screen.getByText("Texto")).transitionDuration).toBe("0.15s");
});

describe("dos clases de la misma familia", () => {
  it.each<[string, CSSProperties]>([
    ["ig-rotate-45 ig-scale-150 ig-scale-x-50", { rotate: "45deg", scale: "0.5 1.5" }],
    ["ig-translate-x-4 ig--translate-y-2", { translate: "16px -8px" }],
    ["ig-translate-x-4 ig-translate-z-4", { translate: "16px 0 16px" }],
    ["ig-rotate-y-45 ig-skew-x-12", { transform: "rotateY(45deg) skewX(12deg)" }],
    ["ig-filter-warm ig-blur-sm ig-grayscale", { filter: "var(--ig-filter-warm) blur(4px) grayscale(100%)" }],
    ["ig-backdrop-blur ig-backdrop-saturate-150", { backdropFilter: "blur(8px) saturate(1.5)" }],
    [
      "ig-ring-4 ig-ring-danger ig-ring-inset ig-shadow-md ig-glow-brand",
      { boxShadow: "inset 0 0 0 4px var(--ig-danger), var(--ig-glow-brand), var(--ig-shadow-md)" },
    ],
    [
      "ig-glass-brand ig-glass-heavy",
      {
        backdropFilter: "blur(20px)",
        backgroundColor:
          "color-mix(in srgb, var(--ig-brand) 15%, color-mix(in srgb, var(--ig-fundus) 20%, var(--ig-glass-behind)))",
      },
    ],
    ["ig-tabular-nums ig-slashed-zero", { fontVariantNumeric: "tabular-nums slashed-zero" }],
    ["ig-touch-pan-x ig-touch-pinch-zoom", { touchAction: "pan-x pinch-zoom" }],
    ["ig-column-rule-2 ig-column-rule-brand ig-column-rule-dashed", { columnRule: "2px dashed var(--ig-brand)" }],
    [
      "ig-gradient-brand ig-bg-surface",
      { backgroundImage: "var(--ig-gradient-brand)", backgroundColor: "var(--ig-bg-surface)" },
    ],
    ["ig-gradient-brand ig-bg-clip-text ig-text-transparent", { backgroundClip: "text", color: "transparent" }],
    ["ig--scale-x-100 ig-scale-y-50", { scale: "-1 0.5" }],
    ["ig--translate-1/2", { translate: "-50% -50%" }],
    ["ig-transition-opacity ig-transition-discrete ig-delay-75", { transition: "opacity 150ms ease 75ms allow-discrete" }],
  ])("se suman: %s", (clases, aMano) => {
    render(
      <>
        <p className={clases}>Con clases</p>
        <p style={aMano}>A mano</p>
      </>,
    );
    const propiedades = Object.keys(aMano) as (keyof CSSStyleDeclaration)[];
    const [conClases, esperado] = ["Con clases", "A mano"].map((texto) => {
      const e = estilo(screen.getByText(texto));
      return propiedades.map((propiedad) => e[propiedad]);
    });
    expect(conClases).toEqual(esperado);
  });

  it("no les llegan a los elementos de dentro", () => {
    render(
      <div className="ig-blur-sm ig-ring-4 ig-scale-150">
        <p className="ig-grayscale ig-ring-inset ig-scale-x-50">Dentro</p>
      </div>,
    );
    const dentro = estilo(screen.getByText("Dentro"));
    expect([dentro.filter, dentro.scale]).toEqual(["grayscale(1)", "0.5 1"]);
    expect(dentro.boxShadow).toMatch(/0px 0px 0px 3px inset/);
  });

  it("`ig-filter-none` los quita todos", () => {
    render(<p className="ig-blur-sm ig-filter-none ig-grayscale">Texto</p>);
    expect(estilo(screen.getByText("Texto")).filter).toBe("none");
  });
});

describe("entre dos clases que se contradicen gana la más concreta", () => {
  it.each<[string, CSSProperties]>([
    ["ig-ps-0 ig-px-8 ig-p-4", { padding: "16px 32px 16px 0px" }],
    ["ig-px-4 ig-p-safe", { padding: "0px 16px" }],
    ["ig-w-px ig-size-8", { width: "1px", height: "32px" }],
    ["ig-px-8 ig-max-w-sm ig-container", { paddingRight: "32px", maxWidth: "384px" }],
    ["ig-hidden ig-center", { display: "none" }],
    ["ig-items-start ig-place-items-center", { alignItems: "flex-start", justifyItems: "center" }],
    ["ig-p-4 ig-not-sr-only", { padding: "16px" }],
    ["ig-border-0 ig-bg-brand ig-glass", { borderWidth: "0px", backgroundColor: "var(--ig-brand)" }],
    ["ig-leading-loose ig-text-fluid-sm", { lineHeight: "2" }],
    ["ig-rounded-tl-none ig-rounded-s-lg ig-rounded-full", { borderTopLeftRadius: "0px", borderBottomLeftRadius: "var(--ig-rounded-lg)" }],
    ["ig-justify-self-end ig-place-self-center", { alignSelf: "center", justifySelf: "end" }],
    ["ig-normal-nums ig-tabular-nums", { fontVariantNumeric: "normal" }],
    ["ig-scroll-mt-16 ig-scroll-my-4 ig-scroll-m-8", { scrollMargin: "64px 32px 16px" }],
  ])("%s", (clases, aMano) => {
    render(
      <>
        <p className={clases}>Con clases</p>
        <p className={clases} style={aMano}>Con clases y a mano</p>
      </>,
    );
    const [conClases, esperado] = ["Con clases", "Con clases y a mano"].map((texto) => {
      const e = estilo(screen.getByText(texto));
      return (Object.keys(aMano) as (keyof CSSStyleDeclaration)[]).map((propiedad) => e[propiedad]);
    });
    expect(conClases).toEqual(esperado);
  });

  /** Lo que pone cada clase y en qué regla de la hoja: `margin-inline-start` cuenta como `margin-left`. */
  const queYDonde = () => {
    const FISICAS = Object.entries({
      "inline-start": "left", "inline-end": "right", "block-start": "top", "block-end": "bottom",
      "inline-size": "width", "block-size": "height", "inset-": "",
      "start-start-": "top-left-", "start-end-": "top-right-", "end-start-": "bottom-left-", "end-end-": "bottom-right-",
    });
    const fisica = (propiedad: string) => FISICAS.reduce((p, [logica, lado]) => p.replace(logica, lado), propiedad);
    const clases = new Map<string, Map<string, number>>();
    const mira = (reglas: CSSRuleList, puesto?: number) => {
      [...reglas].forEach((regla, i) => {
        if (regla instanceof CSSMediaRule) mira(regla.cssRules, i);
        if (!(regla instanceof CSSStyleRule)) return;
        for (const [, clase] of regla.selectorText.matchAll(/(?:^|, )\.((?:\\.|[^,])+)/g)) {
          const suyas = clases.get(clase!) ?? new Map<string, number>();
          for (const propiedad of regla.style) suyas.set(fisica(propiedad), puesto ?? i);
          clases.set(clase!, suyas);
        }
      });
    };
    const hoja = new CSSStyleSheet();
    hoja.replaceSync(utilidades);
    mira(hoja.cssRules);
    return [...clases];
  };

  it("la que decide menos cosas va detrás en la hoja", () => {
    /** ` > * + *`, `::marker`…: las que no miran al mismo elemento no se contradicen. */
    const aQuien = (clase: string) => /[ :].*/.exec(clase)?.[0];
    const clases = queYDonde();
    const pierden = clases.flatMap(([concreta, suyas]) =>
      clases
        .filter(
          ([general, todas]) =>
            todas.size > suyas.size &&
            aQuien(general) === aQuien(concreta) &&
            // `ig-ring-2` cambia algo de `ig-ring`: gana ella.
            !general.startsWith(`${concreta}-`) &&
            [...suyas.keys()].every((propiedad) => todas.has(propiedad)) &&
            [...suyas].some(([propiedad, puesto]) => puesto < todas.get(propiedad)!),
        )
        .map(([general]) => `${concreta} va delante de ${general}`),
    );
    expect(pierden).toEqual([]);
  });
});

describe("los bordes", () => {
  it.each([
    ["ig-border", "1px solid"],
    ["ig-border-2 ig-border-dashed", "2px dashed"],
    ["ig-border-t", "1px 0px 0px solid none none"],
    ["ig-border-t-2 ig-border-dotted", "2px 0px 0px dotted"],
    ["ig-border-x ig-border-s-2", "0px 1px 0px 2px none solid"],
    ["ig-border-2 ig-border-t-0", "0px 2px 2px solid"],
    ["ig-border-dashed", "0px dashed"],
  ])("`%s` pinta solo lo suyo", (clases, esperado) => {
    render(<p className={clases}>Texto</p>);
    const { borderWidth, borderStyle } = estilo(screen.getByText("Texto"));
    expect(`${borderWidth} ${borderStyle}`).toBe(esperado);
  });

  it("en un componente, el estilo no cambia el grosor y un lado no quita los demás", () => {
    render(
      <>
        <Card className="ig-border-dashed">Rayas</Card>
        <Card className="ig-border-t-4">Arriba</Card>
      </>,
    );
    const rayas = estilo(screen.getByText("Rayas"));
    expect([rayas.borderWidth, rayas.borderStyle]).toEqual(["1px", "dashed"]);
    expect(estilo(screen.getByText("Arriba")).borderWidth).toBe("4px 1px 1px");
  });

  it("`ig-divide-*` cambia la línea entre los hijos, no sus bordes", () => {
    render(
      <div className="ig-divide-y-2 ig-divide-dashed ig-divide-danger">
        <p>Uno</p>
        <p>Dos</p>
        <Card>Tres</Card>
        <p className="ig-text-danger">Color</p>
      </div>,
    );
    const { color } = estilo(screen.getByText("Color"));
    const dos = estilo(screen.getByText("Dos"));
    expect([dos.borderWidth, dos.borderTopStyle, dos.borderTopColor]).toEqual(["2px 0px 0px", "dashed", color]);
    const tres = estilo(screen.getByText("Tres"));
    expect([tres.borderTopStyle, tres.borderBottomStyle]).toEqual(["dashed", "solid"]);
    expect(tres.borderBottomColor).not.toBe(color);
  });
});

it.each([
  ["ig-from-black ig-to-white", "linear-gradient(to right, black, white)"],
  ["ig-from-black ig-via-brand ig-to-white", "linear-gradient(to right, black, var(--ig-brand), white)"],
])("`ig-bg-gradient-to-r %s` va de un color a otro sin pararse", (clases, aMano) => {
  render(
    <>
      <p className={`ig-bg-gradient-to-r ${clases}`}>Con clases</p>
      <p style={{ backgroundImage: aMano }}>A mano</p>
    </>,
  );
  const [conClases, esperado] = ["Con clases", "A mano"].map((texto) => estilo(screen.getByText(texto)).backgroundImage);
  expect(conClases).toBe(esperado);
});

it("con otra `--ig-text-base`, la altura de línea de cada talla crece lo mismo que su letra", () => {
  const tallas = [...utilidades.matchAll(/^\.(ig-text-[\w-]+) \{\s*font-size/gm)].map(([, clase = ""]) => clase);
  render(tallas.map((clase) => <p key={clase} className={clase} data-testid={clase} />));
  const mide = () =>
    tallas.map((clase) => {
      const { fontSize, lineHeight } = estilo(screen.getByTestId(clase));
      return [clase, parseFloat(lineHeight) / parseFloat(fontSize)] as const;
    });
  const antes = mide();
  document.documentElement.style.setProperty("--ig-text-base", "2rem");
  const despues = mide();
  document.documentElement.style.removeProperty("--ig-text-base");
  expect(tallas.length).toBeGreaterThan(20);
  expect(despues.filter(([, proporcion], i) => Math.abs(proporcion - antes[i]![1]) > 0.01)).toEqual([]);
});

it("no hay ninguna regla que el navegador no entienda", () => {
  const vacias: string[] = [];
  const mira = (reglas: CSSRuleList) => {
    for (const regla of reglas) {
      if (regla instanceof CSSStyleRule && regla.style.length === 0) vacias.push(regla.selectorText);
      if (regla instanceof CSSGroupingRule) mira(regla.cssRules);
    }
  };
  for (const hoja of document.styleSheets) mira(hoja.cssRules);
  expect(vacias).toEqual([]);
});
