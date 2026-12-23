/** Las recetas de «Tu marca» (docs/DesignTokens.mdx), aplicadas tal como están escritas. */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp } from "vitest/browser";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card, CardHeader } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Progress } from "@/components/Progress";
import { Radio } from "@/components/Radio";
import { Switch } from "@/components/Switch";
import { apilar, contraste, delSistema } from "@/test/colores";
import doc from "../../docs/DesignTokens.mdx?raw";
import utilidades from "./igoded-utilities.css?inline";

const seccion = doc.slice(doc.indexOf("## Tu marca"), doc.indexOf("## Fondos y textos"));
const [dosTonos = "", unColor = "", unPapel = "", colorDeMas = "", letraYEsquinas = ""] = [...seccion.matchAll(/```css\n([^`]+)```/g)].map(([, css]) => css);
const [, trozo = ""] = /<section\s+data-theme="light"\s+style="([^"]+)"/.exec(seccion) ?? [];

const COLORES = ["color", "backgroundColor", "backgroundImage", "borderLeftColor", "boxShadow"] as const;
const colores = (el: Element) => COLORES.map((nombre) => getComputedStyle(el)[nombre]).join(" · ");

/** Lo que lleva la marca, y una insignia que no la lleva. */
const Piezas = () => (
  <>
    {/* Se mira el estado final, no el camino. */}
    <style>{"* { transition: none !important }"}</style>
    <Card variant="brand" data-testid="tarjeta">
      <CardHeader data-testid="título">Título</CardHeader>
    </Card>
    <Button data-testid="botón">Enviar</Button>
    <Badge variant="brand" data-testid="insignia">
      Nuevo
    </Badge>
    <Progress variant="brand" value={50} aria-label="Subida" />
    <div className="ig-gradient-to-r-brand" data-testid="degradado" />
    <div className="ig-glow-brand" data-testid="brillo" />
    <div className="ig-text-gradient-brand" data-testid="texto con degradado" />
    <Checkbox defaultChecked>Acepto</Checkbox>
    <Badge variant="success" data-testid="hecho">
      Hecho
    </Badge>
  </>
);
const NOMBRES = ["tarjeta", "título", "botón", "insignia", "degradado", "brillo", "texto con degradado", "hecho"];

const pon = (css: string) => {
  const hoja = document.head.appendChild(document.createElement("style"));
  hoja.dataset["receta"] = "";
  hoja.textContent = css;
};

/** Los colores de cada pieza, con la barra de `Progress` y la marca de la casilla. */
const mira = () =>
  Object.fromEntries([
    ...NOMBRES.map((nombre) => [nombre, colores(screen.getByTestId(nombre))]),
    ["barra", colores(screen.getByRole("progressbar").querySelector(".ig-progress-bar")!)],
    ["casilla", colores(document.querySelector(".ig-checkbox-mark")!)],
  ]) as Record<string, string>;

const quietas = (antes: Record<string, string>, despues: Record<string, string>) =>
  Object.keys(antes).filter((nombre) => antes[nombre] === despues[nombre]);

afterEach(async () => {
  delete document.documentElement.dataset["theme"];
  document.querySelector("style[data-receta]")?.remove();
  await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "" }] });
});

it("la documentación tiene las recetas", () => {
  expect(dosTonos).toContain("--ig-vitreus-lux");
  expect(unColor).toContain("oklch(from");
  expect(unPapel).toContain("--ig-brand");
  expect(colorDeMas).toContain("--ig-acme");
  expect(letraYEsquinas).toContain("--ig-font-base");
  expect(trozo).toContain("--ig-vitreus-lux");
});

it("la letra y las esquinas cambian en los componentes, y la letra también en sus clases", () => {
  const letras = [...utilidades.matchAll(/^\.(ig-font-[a-z]+) \{\s*font-family/gm)].map(([, clase = ""]) => clase);
  render(
    <>
      <style>{"* { transition: none !important }"}</style>
      <Button data-testid="botón">Enviar</Button>
      <Card data-testid="tarjeta" />
      {letras.map((clase) => (
        <p key={clase} className={clase} data-testid={clase} />
      ))}
    </>,
  );
  const como = () =>
    Object.fromEntries(
      ["botón", "tarjeta", ...letras].map((nombre) => {
        const { fontFamily, borderRadius } = getComputedStyle(screen.getByTestId(nombre));
        return [nombre, `${fontFamily} · ${borderRadius}`];
      }),
    );
  const antes = como();
  pon(letraYEsquinas);
  expect(letras.length).toBeGreaterThan(2);
  expect(quietas(antes, como())).toEqual(["ig-font-mono"]);
});

it("y todas las tallas de letra, también las fluidas", () => {
  const tallas = [...utilidades.matchAll(/^\.(ig-text-(?:fluid-)?(?:xs|sm|base|lg|\d?xl)) \{/gm)].map(([, clase = ""]) => clase);
  expect(tallas).toHaveLength(26);
  render(
    <>
      {tallas.map((clase) => (
        <p key={clase} className={clase} data-testid={clase} />
      ))}
    </>,
  );
  const como = () => Object.fromEntries(tallas.map((clase) => [clase, getComputedStyle(screen.getByTestId(clase)).fontSize]));
  const antes = como();
  pon(letraYEsquinas);
  expect(quietas(antes, como())).toEqual([]);
});

it.each(["light", "dark"])("tema %s: con dos tonos, o con los que salen de uno, cambia todo lo que lleva la marca", (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(<Piezas />);
  const antes = mira();
  for (const receta of [dosTonos, unColor]) {
    pon(receta);
    expect(quietas(antes, mira())).toEqual(["hecho"]);
    const [marca, encima, pagina] = ["--ig-brand", "--ig-text-on-brand", "--ig-bg-base"].map((t) => apilar([delSistema(`var(${t})`)]));
    expect(contraste(marca!, encima!)).toBeGreaterThan(4.5);
    expect(contraste(marca!, pagina!)).toBeGreaterThan(4.5);
    document.querySelector("style[data-receta]")?.remove();
  }
});

it.each(["light", "dark"])("tema %s: `--ig-brand` a solas cambia todo menos lo que usa los dos tonos", (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(<Piezas />);
  const antes = mira();
  pon(unPapel);
  expect(quietas(antes, mira())).toEqual(["degradado", "hecho", "barra"]);
});

it.each(["light", "dark"])("tema %s: con `--ig-brand` a solas se ven la marca de la casilla, el punto del radio y el tirador", (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <>
      <Checkbox aria-label="Sí" defaultChecked />
      <Checkbox aria-label="En parte" indeterminate />
      <Radio aria-label="Este" defaultChecked />
      <Switch aria-label="Encendido" defaultChecked />
    </>,
  );
  pon(`* { transition: none !important } ${unPapel}`);
  const contrastes = [...document.querySelectorAll("input")].map((campo) => {
    const pieza = campo.nextElementSibling!;
    const { borderBottomWidth, borderBottomColor, backgroundColor } = getComputedStyle(pieza, "::after");
    const marca = borderBottomWidth === "0px" ? backgroundColor : borderBottomColor;
    return contraste(apilar([getComputedStyle(pieza).backgroundColor]), apilar([marca]));
  });
  expect(contrastes).toHaveLength(4);
  expect(Math.min(...contrastes)).toBeGreaterThan(4.5);
});

it.each(["light", "dark"])("tema %s: el color de más se lee sobre todos los fondos", (tema) => {
  document.documentElement.dataset["theme"] = tema;
  pon(colorDeMas);
  const fondos = ["base", "surface", "elevated", "muted", "sunken"];
  const [color, ...detras] = ["--ig-acme", ...fondos.map((f) => `--ig-bg-${f}`)].map((t) => apilar([delSistema(`var(${t})`)]));
  expect(Math.min(...detras.map((fondo) => contraste(color!, fondo)))).toBeGreaterThan(4.5);
});

it("en un trozo con `data-theme`, solo cambia el trozo", () => {
  document.documentElement.dataset["theme"] = "light";
  const { rerender } = render(<Piezas />);
  const antes = mira();
  rerender(
    <section data-theme="light" ref={(el) => el?.setAttribute("style", trozo)}>
      <Piezas />
    </section>,
  );
  expect(quietas(antes, mira())).toEqual(["hecho"]);
  expect(delSistema("var(--ig-brand)")).toBe(delSistema("#053a40"));
});

it("con colores forzados, el botón sigue siendo del sistema", async () => {
  await cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
  pon(unPapel);
  render(
    <section ref={(el) => el?.setAttribute("style", "--ig-brand: #6d28d9; --ig-text-on-brand: white")}>
      <Button>Enviar</Button>
    </section>,
  );
  const { backgroundColor, color } = getComputedStyle(screen.getByRole("button"));
  expect([backgroundColor, color]).toEqual([delSistema("LinkText"), delSistema("Canvas")]);
});
