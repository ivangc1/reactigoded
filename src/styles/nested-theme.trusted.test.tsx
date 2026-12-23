/** Un trozo de la página con `data-theme` se ve como una página entera con ese tema. */
import { afterEach, describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { cdp } from "vitest/browser";
import { Alert } from "@/components/Alert";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card, CardBody } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Input } from "@/components/Input";
import { Pagination } from "@/components/Pagination";
import { Progress } from "@/components/Progress";
import { Step, Stepper } from "@/components/Stepper";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import tokens from "./igoded-tokens.css?raw";

type Tema = "light" | "dark";

const COLORES = ["color", "backgroundColor", "backgroundImage", "borderTopColor", "boxShadow"] as const;

/** Los colores de cada pieza, con el tema puesto en la página o solo en un trozo. */
const colores = (pagina: Tema, trozo?: Tema) => {
  document.documentElement.dataset["theme"] = pagina;
  const { container, unmount } = render(
    <section
      {...(trozo && { "data-theme": trozo })}
      style={{ background: "var(--ig-bg-base)", color: "var(--ig-text-body)" }}
    >
      <Card variant="brand" elevated>
        <CardBody>Tarjeta</CardBody>
      </Card>
      <Alert variant="success" title="Hecho" />
      <Badge variant="info">Nuevo</Badge>
      <Button variant="danger">Borrar</Button>
      <Input aria-label="Nombre" />
      <Checkbox defaultChecked>Acepto</Checkbox>
      <Pagination totalPages={3} />
      <Progress aria-label="Subida" value={40} />
      <Stepper defaultActive={1}>
        <Step>Datos</Step>
        <Step>Pago</Step>
      </Stepper>
      <Tabs defaultValue="a">
        <TabsList aria-label="Vistas">
          <TabsTrigger value="a">Una</TabsTrigger>
          <TabsTrigger value="b">Otra</TabsTrigger>
        </TabsList>
      </Tabs>
    </section>,
  );
  const vistos = [...container.querySelectorAll("*")].map((el) => {
    const estilo = getComputedStyle(el);
    return `${el.className} · ${COLORES.map((nombre) => estilo[nombre]).join(" · ")}`;
  });
  unmount();
  return vistos;
};

afterEach(async () => {
  delete document.documentElement.dataset["theme"];
  await cdp().send("Emulation.setEmulatedMedia", { media: "", features: [] });
});

it.each([
  ["light", "dark"],
  ["dark", "light"],
] as const)("un trozo %s dentro de una página %s", (trozo, pagina) => {
  const dentro = colores(pagina, trozo);
  expect(dentro).toEqual(colores(trozo));
  expect(dentro).not.toEqual(colores(pagina));
});

/** Lo que vale en `el` cada variable de la hoja. */
const variables = (el: Element) => {
  const estilo = getComputedStyle(el);
  const nombres = new Set([...tokens.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--ig-[\w-]+):/g)].map(([, nombre = ""]) => nombre));
  expect(nombres.size).toBeGreaterThan(300);
  return [...nombres].map((nombre) => `${nombre}: ${estilo.getPropertyValue(nombre).replace(/\s+/g, " ")}`);
};

describe.each([
  ["", ""],
  ["prefers-contrast", "more"],
  ["forced-colors", "active"],
])("un `data-theme` que no es `light` ni `dark` (%s %s)", (name, value) => {
  it.each(["light", "dark"] as const)("cuenta como si no estuviera, en una página %s", async (sistema) => {
    const features = [{ name: "prefers-color-scheme", value: sistema }, ...(name ? [{ name, value }] : [])];
    await cdp().send("Emulation.setEmulatedMedia", { media: "", features });
    const { container } = render(
      <>
        <section data-theme="otro" />
        <div data-theme={sistema === "light" ? "dark" : "light"}>
          <section data-theme="otro" />
        </div>
      </>,
    );
    const sinNada = variables(document.documentElement);
    for (const el of container.querySelectorAll("section")) expect(variables(el)).toEqual(variables(el.parentElement!));
    document.documentElement.dataset["theme"] = "otro";
    expect(variables(document.documentElement)).toEqual(sinNada);
    document.documentElement.dataset["theme"] = sistema;
    expect(variables(document.documentElement)).toEqual(sinNada);
  });
});

it("al imprimir, las variables son las del tema claro, diga lo que diga `data-theme`", async () => {
  document.documentElement.dataset["theme"] = "light";
  const claras = variables(document.documentElement);
  await cdp().send("Emulation.setEmulatedMedia", { media: "print", features: [{ name: "prefers-color-scheme", value: "dark" }] });
  const { container } = render(["light", "dark", "otro"].map((tema) => <section key={tema} data-theme={tema} />));
  for (const tema of ["light", "dark", "otro", undefined]) {
    if (tema) document.documentElement.dataset["theme"] = tema;
    else delete document.documentElement.dataset["theme"];
    for (const el of [document.documentElement, ...container.querySelectorAll("section")]) expect(variables(el)).toEqual(claras);
  }
});
