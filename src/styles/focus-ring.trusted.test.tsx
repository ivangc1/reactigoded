/**
 * El anillo de foco en los controles del DS, con el foco del teclado. Que sus
 * dos tonos lleguen a 3:1 sobre cualquier fondo lo mide `npm run test:contrast`
 * en el CSS. Eso no basta para que se vea: aquí se comprueba que ningún control
 * lo atenúa con su opacidad, lo tapa con otra sombra o lo recorta. Con colores
 * forzados el navegador quita las sombras y el anillo tiene que ser un outline.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { Accordion, AccordionContent, AccordionHeader, AccordionItem } from "@/components/Accordion";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Input } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import { Toast } from "@/components/Toast";
import { contrasteDentro } from "@/test/colores";

/** Emula la preferencia del sistema (alto contraste de Windows). */
const forzarColores = (value: "active" | "none") =>
  cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value }] });

afterEach(async () => {
  delete document.documentElement.dataset["theme"];
  await forzarColores("none");
});

/** Por qué no se ve entero el anillo del control enfocado. Vacío: se ve. */
function defectos(): string[] {
  const control = document.activeElement!;
  // El checkbox nativo está oculto: el anillo lo pinta la marca de al lado.
  const pintado = control.matches("[type=checkbox]") ? control.nextElementSibling! : control;
  const { boxShadow, outline, outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(pintado);
  const conOutline = outlineStyle !== "none";
  const anillo = conOutline ? outline : boxShadow;
  // Un color opaco se lee como `rgb(…)`; uno translúcido, como `rgba(…)` o `color(… / α)`.
  const colores = anillo.match(/\w+\([^)]*\)/g) ?? [];
  const sobresale = conOutline
    ? parseFloat(outlineWidth) + parseFloat(outlineOffset)
    : Math.max(...[...boxShadow.matchAll(/(\d+)px(?=,|$)/g)].map((m) => Number(m[1])));
  const caja = pintado.getBoundingClientRect();

  const lista = [];
  if (colores.length === 0 || colores.some((color) => !color.startsWith("rgb("))) {
    lista.push(`no es un anillo opaco: ${anillo}`);
  }
  // Con un solo tono, tiene que distinguirse de lo que rodea al control.
  if (conOutline && contrasteDentro(pintado.parentElement!, outlineColor) < 3) {
    lista.push(`se confunde con el fondo: ${anillo}`);
  }
  for (let el: Element | null = pintado; el; el = el.parentElement) {
    const { opacity, overflow } = getComputedStyle(el);
    if (opacity !== "1") lista.push(`lo atenúa ${el.className} (${opacity})`);
    if (el === pintado || overflow === "visible") continue;
    const borde = el.getBoundingClientRect();
    const hueco = Math.min(caja.left - borde.left, borde.right - caja.right, caja.top - borde.top, borde.bottom - caja.bottom);
    if (hueco < sobresale) lista.push(`lo recorta ${el.className}`);
  }
  return lista;
}

it.each([
  ["tema oscuro", "dark", "none"],
  ["tema claro", "light", "none"],
  ["colores forzados", "light", "active"],
] as const)("%s: el anillo se ve entero en todos", async (_caso, tema, forzados) => {
  document.documentElement.dataset["theme"] = tema;
  await forzarColores(forzados);
  render(
    <>
      {/* Se mira el estado final, no el camino. */}
      <style>{"* { animation: none !important; transition: none !important }"}</style>
      <Button>Botón</Button>
      <Input aria-label="Campo" />
      <Input aria-label="Campo inválido" state="invalid" />
      <Input aria-label="Campo válido" state="valid" />
      <NativeSelect aria-label="Lista inválida" state="invalid" />
      <Checkbox aria-label="Casilla" />
      <Accordion>
        {["Primera", "Última"].map((titulo) => (
          <AccordionItem key={titulo} value={titulo}>
            <AccordionHeader hideIcon>{titulo}</AccordionHeader>
            <AccordionContent>…</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <Tabs defaultValue="activa" pills>
        <TabsList aria-label="Píldoras">
          <TabsTrigger value="activa">Píldora activa</TabsTrigger>
        </TabsList>
      </Tabs>
      <Alert dismissible closeLabel="Cerrar aviso" title="Aviso" />
      <Toast dismissible closeLabel="Cerrar toast" title="Toast" />
      <Chip selected removeLabel="Quitar filtro" onRemove={() => {}}>Filtro</Chip>
      <Card as="a" href="#ficha" interactive aria-label="Ficha">…</Card>
    </>,
  );

  const vistos: Record<string, string[]> = {};
  for (let i = 0; i < 13; i++) {
    await userEvent.tab();
    const control = document.activeElement!;
    vistos[control.getAttribute("aria-label") ?? control.textContent] = defectos();
  }
  expect(vistos).toEqual({
    Botón: [],
    Campo: [],
    "Campo inválido": [],
    "Campo válido": [],
    "Lista inválida": [],
    Casilla: [],
    Primera: [],
    Última: [],
    "Píldora activa": [],
    "Cerrar aviso": [],
    "Cerrar toast": [],
    "Quitar filtro": [],
    Ficha: [],
  });

  // La sombra que la tarjeta estrena con el puntero encima no lo sustituye.
  await userEvent.hover(screen.getByRole("link", { name: "Ficha" }));
  expect(defectos()).toEqual([]);
});
