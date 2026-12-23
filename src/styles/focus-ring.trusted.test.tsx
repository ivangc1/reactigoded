/**
 * El anillo de foco en todo lo del DS que recibe el foco del teclado. Que sus
 * dos tonos lleguen a 3:1 sobre cualquier fondo lo mide `npm run test:contrast`
 * en el CSS. Eso no basta para que se vea: aquí se comprueba que no falta en
 * ninguna parte (el navegador pintaría su contorno) y que ningún control lo
 * atenúa con su opacidad, lo tapa con otra sombra o lo recorta. Con colores
 * forzados el navegador quita las sombras y el anillo tiene que ser un outline.
 */
import type { ComponentType } from "react";
import { afterEach, expect, it } from "vitest";
import { composeStories } from "@storybook/react-vite";
import { render, screen } from "@testing-library/react";
import { cdp, userEvent } from "vitest/browser";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Dialog, DialogBody, DialogContent, DialogTrigger } from "@/components/Dialog";
import { Input } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Step, Stepper } from "@/components/Stepper";
import { Table } from "@/components/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/Tabs";
import { Toast } from "@/components/Toast";
import { contrasteDentro } from "@/test/colores";
import { conReset } from "@/test/reset";

/** Emula la preferencia del sistema (alto contraste de Windows). */
const forzarColores = (value: "active" | "none") =>
  cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value }] });

const estilos = (
  <style>{`
    /* Se mira el estado final, no el camino. */
    * { animation: none !important; transition: none !important }
    /* Lo pone reset.css; sin él, la página que use el DS. */
    html { background: var(--ig-bg-base) }
    /* Solo sale en pantallas estrechas. */
    .ig-navbar-menu-button { display: flex !important }
  `}</style>
);

afterEach(async () => {
  delete document.documentElement.dataset["theme"];
  conReset(true);
  await forzarColores("none");
});

/**
 * La casilla, el radio y el interruptor nativos están ocultos: pinta el de al lado. El botón
 * que elige un chip que además se quita no tiene aspecto propio: pinta el chip.
 */
const loQuePinta = (control: Element): Element =>
  (control.matches("[type=checkbox], [type=radio]") && control.nextElementSibling) ||
  (control.matches(".ig-chip-action") && control.parentElement) ||
  control;

/**
 * Por qué no se ve entero el anillo del control enfocado. Vacío: se ve. Con
 * `sombraPropia`, el control lleva una sombra ajena al DS y basta con el contorno.
 */
function defectos({ sombraPropia = false } = {}): string[] {
  const pintado = loQuePinta(document.activeElement!);
  const { boxShadow: sombras, outline, outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(pintado);
  // `ig-focus-ring` deja sitio para una sombra y un halo: sin ellos, no pintan nada.
  const boxShadow = sombras.replaceAll(/, rgba\(0, 0, 0, 0\) 0px 0px 0px 0px/g, "");
  if (outlineStyle === "auto") return ["es el contorno del navegador"];
  // Un color opaco se lee como `rgb(…)`; uno translúcido, como `rgba(…)` o `color(… / α)`.
  const contorno = outlineStyle !== "none" && outlineColor.startsWith("rgb(");
  const sombra = /^(rgb\([^)]*\) 0px 0px 0px [1-9]\d*px(, |$))+$/.test(boxShadow);
  if (!contorno && !sombra) return [`no es un anillo opaco: ${outline} · ${boxShadow}`];
  const sobresale = contorno
    ? parseFloat(outlineWidth) + parseFloat(outlineOffset)
    : Math.max(...[...boxShadow.matchAll(/(\d+)px(?=,|$)/g)].map((m) => Number(m[1])));
  const caja = pintado.getBoundingClientRect();

  const lista = [];
  if (!sombra) {
    if (sobresale > 0 && !sombraPropia && !matchMedia("(forced-colors: active)").matches) {
      lista.push(`otra sombra tapa la separación: ${boxShadow}`);
    }
    // Con un solo tono, tiene que distinguirse de lo que tiene detrás.
    if (contrasteDentro(sobresale > 0 ? pintado.parentElement! : pintado, outlineColor) < 3) {
      lista.push(`se confunde con el fondo: ${outline}`);
    }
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
      {estilos}
      <Button>Botón</Button>
      <Input aria-label="Campo" />
      <Input aria-label="Campo inválido" state="invalid" />
      <Input aria-label="Campo válido" state="valid" />
      <NativeSelect aria-label="Lista inválida" state="invalid" />
      <Checkbox aria-label="Casilla" />
      <Accordion>
        {["Primera", "Última"].map((titulo) => (
          <AccordionItem key={titulo} value={titulo}>
            <AccordionTrigger icon={false}>{titulo}</AccordionTrigger>
            <AccordionContent>…</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <Tabs defaultValue="activa" appearance="pills">
        <TabsList aria-label="Píldoras">
          <TabsTrigger value="activa">Píldora activa</TabsTrigger>
        </TabsList>
        <TabsContent value="activa">Panel</TabsContent>
      </Tabs>
      <Alert dismissible closeLabel="Cerrar aviso" title="Aviso" />
      <Toast onDismiss={() => {}} closeLabel="Cerrar toast" title="Toast" />
      <Chip selectable selected removeLabel="Quitar filtro" onRemove={() => {}}>Filtro</Chip>
      <Card asChild interactive><a href="#ficha">Ficha</a></Card>
      <Card asChild elevated interactive><button type="button">Tarjeta que es un botón</button></Card>
      <Stepper>
        <Step>Datos</Step>
        <Step>Pago</Step>
      </Stepper>
      {/* La tarjeta recorta lo que se sale de ella. */}
      <Card>
        <Table scrollable scrollAreaLabel="Tabla ancha" />
      </Card>
      <Card>
        <Tabs defaultValue="datos">
          <TabsList aria-label="Pestañas en una tarjeta">
            <TabsTrigger value="datos">Pestaña en una tarjeta</TabsTrigger>
          </TabsList>
          <TabsContent value="datos">Panel en una tarjeta</TabsContent>
        </Tabs>
      </Card>
    </>,
  );

  const vistos: Record<string, string[]> = {};
  for (let i = 0; i < 21; i++) {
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
    Panel: [],
    "Cerrar aviso": [],
    "Cerrar toast": [],
    Filtro: [],
    "Quitar filtro": [],
    Ficha: [],
    "Tarjeta que es un botón": [],
    "1 Datos": [],
    "2 Pago": [],
    "Tabla ancha": [],
    "Pestaña en una tarjeta": [],
    "Panel en una tarjeta": [],
  });

  // La sombra que la tarjeta estrena con el puntero encima no lo sustituye.
  screen.getByRole("link", { name: "Ficha" }).focus();
  await userEvent.hover(document.activeElement!);
  expect(defectos()).toEqual([]);
});

it.each([
  ["una tarjeta que es un botón", <Card key="t" asChild interactive style={{ boxShadow: "0 1px 4px #0003" }}><button type="button">Ficha</button></Card>],
  ["un botón", <Button key="b" style={{ boxShadow: "0 1px 4px #0003" }}>Guardar</Button>],
])("una sombra propia no borra el foco: %s", async (_caso, ui) => {
  render(
    <>
      {estilos}
      {ui}
    </>,
  );
  await userEvent.tab();
  expect(getComputedStyle(document.activeElement!).boxShadow).toContain("0px 1px 4px");
  expect(defectos({ sombraPropia: true })).toEqual([]);
});

it("un diálogo a pantalla completa sin nada que enfocar lo recibe, con el anillo por dentro", async () => {
  render(
    <>
      {estilos}
      <Dialog>
        <DialogTrigger>Aviso</DialogTrigger>
        <DialogContent size="full" aria-label="Aviso">
          Texto
        </DialogContent>
      </Dialog>
    </>,
  );
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  expect(document.activeElement).toHaveClass("ig-dialog-full");
  expect(defectos()).toEqual([]);
  // Fuera de la pantalla no se vería.
  expect(getComputedStyle(document.activeElement!).outlineOffset).toBe("-2px");
});

it("el cuerpo de un diálogo que no cabe recibe el foco, con el anillo por dentro", async () => {
  // Con reset.css, el trigger tendría el anillo de cualquier `<button>`.
  conReset(false);
  render(
    <>
      {estilos}
      <Dialog>
        <DialogTrigger>Condiciones</DialogTrigger>
        <DialogContent aria-label="Condiciones">
          <DialogBody>{"Texto largo. ".repeat(3000)}</DialogBody>
        </DialogContent>
      </Dialog>
    </>,
  );
  await userEvent.tab();
  expect(defectos()).toEqual([]);
  await userEvent.keyboard("{Enter}");
  expect(document.activeElement).toHaveClass("ig-dialog-body");
  expect(defectos()).toEqual([]);
});

/** Las stories de los componentes: una parte nueva entra sola en el recorrido. */
const stories = Object.values(
  import.meta.glob<Parameters<typeof composeStories>[0]>("../components/**/*.stories.tsx", { eager: true }),
).flatMap((modulo) => Object.values<ComponentType>(composeStories(modulo)));

/** Lo que el DS pinta y puede recibir el foco. */
const enfocables = (): HTMLElement[] =>
  [...document.body.querySelectorAll<HTMLElement>("*")].filter((el) => {
    // Las clases `ig-story-*` son de las propias stories.
    if (![...loQuePinta(el).classList].some((clase) => /^ig-(?!story-)/.test(clase))) return false;
    // El anillo del Slider va en el tirador, que `getComputedStyle` no enseña.
    if (el.matches("[type=range]")) return false;
    if (el.matches("a[href], button, input, select, textarea, summary, [tabindex]")) return true;
    // El navegador también se lo da a lo que se desplaza y al diálogo, si no hay
    // dentro nada que enfocar. Aquí, siempre.
    if (!/auto|scroll/.test(getComputedStyle(el).overflow) && !el.matches("dialog")) return false;
    el.tabIndex = -1;
    return true;
  });

it.each([
  ["con reset.css, tema oscuro", false, "dark", "none"],
  ["sin reset.css, tema claro", true, "light", "none"],
  ["con reset.css, colores forzados", false, "light", "active"],
  ["sin reset.css, colores forzados", true, "light", "active"],
] as const)("stories, %s: nada se queda con el contorno del navegador", async (_caso, sinReset, tema, forzados) => {
  conReset(!sinReset);
  await forzarColores(forzados);
  // Tras una tecla, el foco puesto por código también se ve (`:focus-visible`).
  await userEvent.tab();

  const vistas = new Set<string>();
  const sinVer = new Set<string>();
  const mal = new Set<string>();
  for (const Story of stories) {
    const { unmount } = render(
      <>
        {estilos}
        <Story />
      </>,
    );
    document.documentElement.dataset["theme"] = tema; // Alguna story lo cambia.
    for (const el of enfocables()) {
      const pintado = loQuePinta(el);
      const parte = pintado.classList[0]!;
      const { borderRadius } = getComputedStyle(pintado);
      el.focus();
      if (document.activeElement !== el) {
        sinVer.add(parte);
        continue;
      }
      vistas.add(parte);
      if (getComputedStyle(pintado).borderRadius !== borderRadius) mal.add(`${pintado.className}: cambia el radio`);
      for (const defecto of defectos()) mal.add(`${pintado.className}: ${defecto}`);
    }
    unmount();
  }
  expect([...mal]).toEqual([]);
  // Ocultas o deshabilitadas en una story, pero no en todas.
  expect([...sinVer].filter((parte) => !vistas.has(parte))).toEqual([]);
  expect(vistas.size).toBeGreaterThan(25);
});

it.each(["dark", "light"])("tema %s: los anillos `.ig-ring-*` llegan a 3:1 sobre la página", (tema) => {
  document.documentElement.dataset["theme"] = tema;
  const contrastes = ["1", "2", "4", "inset", "brand", "secondary", "success", "warning", "danger", "info"].map((anillo) => {
    const { container } = render(<i className={`ig-ring-${anillo}`} />);
    const [color] = getComputedStyle(container.firstElementChild!).boxShadow.match(/^\w+\([^)]*\)/)!;
    return [anillo, contrasteDentro(document.body, color)] as const;
  });
  expect(contrastes.filter(([, contraste]) => contraste < 3)).toEqual([]);
});
