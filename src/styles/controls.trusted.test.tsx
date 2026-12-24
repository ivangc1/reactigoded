/**
 * Lo que deja reconocer un control llega a 3:1 con lo que lo rodea (WCAG 1.4.11),
 * en los dos temas y sobre los cinco fondos del DS, también deshabilitado. Su borde
 * llega a 5:1, para que destaque entre las líneas que solo separan. axe solo mide el
 * texto, y de lo que se puede usar.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Accordion, AccordionItem, AccordionTrigger } from "@/components/Accordion";
import { Button } from "@/components/Button";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Input, InputAddon, InputGroup } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Pagination } from "@/components/Pagination";
import { Progress } from "@/components/Progress";
import { Radio } from "@/components/Radio";
import { Rating } from "@/components/Rating";
import { Sidebar, SidebarToggle } from "@/components/Sidebar";
import { Slider } from "@/components/Slider";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";
import { Textarea } from "@/components/Textarea";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { contraste, delSistema, fondo, pintado } from "@/test/colores";

const CASOS = ["dark", "light"].flatMap((tema) =>
  ["base", "surface", "sunken", "elevated", "muted"].map((detras) => [tema, detras] as const),
);

const VARIANTES = ["brand", "secondary", "success", "warning", "danger", "info"] as const;

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

/** Mide lo que `selector` pinta con `propiedad` y devuelve cuántos ha encontrado. */
const mide = (selector: string, propiedad: string, pseudo?: string, minimo = 3) => {
  const partes = document.querySelectorAll(selector);
  for (const el of partes) {
    const estilo = getComputedStyle(el, pseudo);
    // De una sombra solo cuenta su color, que va el primero. De la barra de `Slider`, que es una
    // parte del navegador, solo se puede leer la variable: `Slider.trusted` mira si se pinta.
    const valor = propiedad.startsWith("--") ? delSistema(`var(${propiedad})`) : estilo.getPropertyValue(propiedad);
    const [color = ""] = /^[a-z]+\([^)]*\)/.exec(valor) ?? [];
    // Una línea que no se pinta también tiene color.
    const linea = /^(?:border|outline).*(?=-color$)/.exec(propiedad)?.[0];
    if (linea) expect.soft(estilo.getPropertyValue(`${linea}-style`), el.className).toBe("solid");
    // El texto y los pseudoelementos van dentro del suyo; un borde o un relleno, dentro del padre.
    const detras = pseudo === undefined && propiedad !== "color" ? el.parentElement : el;
    if (!detras) throw new Error(`${selector} no tiene padre`);
    expect
      .soft(contraste(pintado(el, [color]), fondo(detras)), `${el.className}${pseudo ?? ""}`)
      .toBeGreaterThanOrEqual(minimo);
  }
  return partes.length;
};

it.each(CASOS)("tema %s, fondo %s: se ven los bordes, las pistas y las líneas", (tema, detras) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <div style={{ backgroundColor: `var(--ig-bg-${detras})` }}>
      <Input aria-label="Nombre" />
      <InputGroup>
        <Input aria-label="Precio" />
        <InputAddon>€</InputAddon>
      </InputGroup>
      <Textarea aria-label="Notas" />
      <NativeSelect aria-label="País" />
      {/* Sin componente: el borde se lo da `reset.css`. */}
      <input className="nativo" aria-label="Alias" />
      <Checkbox aria-label="Acepto" />
      <Radio aria-label="Sí" />
      <Chip>Uno</Chip>
      <Button variant="neutral">Dos</Button>
      <Button variant="neutral" appearance="outline">Dos</Button>
      <Pagination totalPages={2} siblingCount={0} />
      <Switch aria-label="Avisos" />
      <Slider aria-label="Volumen" />
      <Progress aria-label="Carga" value={50} />
      <Sidebar><SidebarToggle /></Sidebar>
      <Stepper><Step /><Step /></Stepper>
      <Stepper><Step>Datos</Step><Step>Pago</Step></Stepper>
      <Timeline><TimelineItem title="Alta" /></Timeline>
    </div>,
  );
  const campos = ".ig-input, .ig-input-addon, .ig-textarea, .ig-native-select, .nativo";
  const otros = ".ig-checkbox-mark, .ig-radio-mark, .ig-chip, .ig-btn";
  expect(mide(campos, "border-top-color", undefined, 5)).toBe(6);
  expect(mide(otros, "border-top-color", undefined, 5)).toBe(6);
  expect(mide(".ig-pagination-item:enabled", "border-top-color", undefined, 5)).toBeGreaterThan(2);
  expect(mide(".ig-switch-track", "background-color")).toBe(1);
  expect(mide(".ig-slider", "--ig-neutral-500")).toBe(1);
  expect(mide(".ig-step:not(:last-child)", "background-color", "::before")).toBe(2);
  expect(mide(".ig-timeline", "background-color", "::before")).toBe(1);
  expect(mide(".ig-step:not(.ig-step-active) .ig-step-dot", "box-shadow")).toBe(2);
  expect(mide(".ig-progress", "outline-color")).toBe(1);
});

it.each(["dark", "light"])("tema %s: se ven las marcas, el tirador y hasta dónde llega una barra", (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <>
      {VARIANTES.map((variant) => (
        <div key={variant}>
          <Checkbox variant={variant} aria-label="Sí" defaultChecked />
          <Checkbox variant={variant} aria-label="En parte" indeterminate />
          <Radio variant={variant} aria-label="Sí" defaultChecked />
          <Switch variant={variant} aria-label="No" />
          <Switch variant={variant} aria-label="Sí" defaultChecked />
          <Progress variant={variant} aria-label="Carga" value={50} />
        </div>
      ))}
      {/* Sin componente: el relleno sin variante. */}
      <div className="ig-progress">
        <div className="ig-progress-bar" />
      </div>
    </>,
  );
  expect(mide(":checked + .ig-checkbox-mark", "border-bottom-color", "::after")).toBe(6);
  expect(mide(":indeterminate + .ig-checkbox-mark", "background-color", "::after")).toBe(6);
  expect(mide(":checked + .ig-radio-mark", "background-color", "::after")).toBe(6);
  expect(mide(".ig-switch-track", "background-color", "::after")).toBe(12);
  expect(mide(".ig-progress-bar", "background-color")).toBe(7);
});

it.each(CASOS)("tema %s, fondo %s: con `aria-invalid` se ve el error", (tema, detras) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <div
      data-testid="error"
      style={{ backgroundColor: `var(--ig-bg-${detras})`, color: "var(--ig-danger)" }}
    >
      <style>{"* { transition: none !important }"}</style>
      <Input aria-label="Nombre" aria-invalid />
      <Input aria-label="Correo" aria-invalid state="valid" />
      <Textarea aria-label="Notas" aria-invalid />
      <NativeSelect aria-label="País" aria-invalid />
      <Checkbox aria-label="Acepto" aria-invalid />
      <Checkbox aria-label="Avisos" aria-invalid defaultChecked />
      <div role="radiogroup" aria-label="Plan" aria-invalid>
        <Radio aria-label="Libre" />
      </div>
      <Switch aria-label="Sonido" aria-invalid />
      <Rating aria-invalid max={1} />
    </div>,
  );
  const { color } = getComputedStyle(screen.getByTestId("error"));
  const campos = ".ig-input, .ig-textarea, .ig-native-select, .ig-checkbox-mark, .ig-radio-mark";
  for (const [selector, propiedad, cuantos] of [
    [campos, "border-top-color", 7],
    [".ig-switch-track", "outline-color", 1],
    [".ig-rating-star", "color", 1],
  ] as const) {
    expect(mide(selector, propiedad, undefined, 5)).toBe(cuantos);
    for (const el of document.querySelectorAll(selector)) {
      expect.soft(getComputedStyle(el).getPropertyValue(propiedad), el.className).toBe(color);
    }
  }
});

it.each([
  ["Input", Input],
  ["Textarea", Textarea],
  ["NativeSelect", NativeSelect],
] as const)("un %s con `aria-invalid={false}` no se ve en rojo, aunque lleve `state=\"invalid\"`", (_, Campo) => {
  render(
    <>
      <Campo aria-label="Sin nada" />
      <Campo aria-label="Con false" state="invalid" aria-invalid={false} />
      <Campo aria-label="Con «false»" state="invalid" aria-invalid="false" />
      <Campo aria-label="Con error" state="invalid" />
    </>,
  );
  const [normal, ...bordes] = screen.getAllByLabelText(/./).map((campo) => getComputedStyle(campo).borderTopColor);
  expect(bordes.map((borde) => borde === normal)).toEqual([true, true, false]);
});

it.each(CASOS)("tema %s, fondo %s: lo deshabilitado se lee y se ve", (tema, detras) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <div style={{ backgroundColor: `var(--ig-bg-${detras})` }}>
      <style>{"* { transition: none !important }"}</style>
      {/* Lo que tiene color propio. */}
      {VARIANTES.map((variant) => (
        <div key={variant} className="de-color">
          {(["solid", "outline", "ghost", "link"] as const).map((appearance) => (
            <Button key={appearance} variant={variant} appearance={appearance} disabled>Dos</Button>
          ))}
          <Chip variant={variant} selectable disabled>Uno</Chip>
          <Chip variant={variant} selectable selected disabled>Uno</Chip>
          <Checkbox variant={variant} aria-label="Sí" defaultChecked disabled />
          <Checkbox variant={variant} aria-label="En parte" indeterminate disabled />
          <Radio variant={variant} aria-label="Sí" defaultChecked disabled />
          <Switch variant={variant} aria-label="Sí" defaultChecked disabled />
          <div className={`ig-alert ig-tone-${variant}`}><button className="ig-close" disabled>×</button></div>
        </div>
      ))}
      {/* Lo neutro. */}
      {(["solid", "outline", "ghost", "link"] as const).map((appearance) => (
        <Button key={appearance} variant="neutral" appearance={appearance} disabled>Dos</Button>
      ))}
      <Chip selectable disabled>Uno</Chip>
      <Checkbox disabled>Acepto</Checkbox>
      <Radio disabled>Sí</Radio>
      <Switch disabled>Avisos</Switch>
      <Slider aria-label="Volumen" disabled />
      <Input aria-label="Nombre" placeholder="Ana" disabled />
      <Textarea aria-label="Notas" placeholder="Ninguna" disabled />
      <NativeSelect aria-label="País" disabled />
      {/* Sin componente: se lo da `reset.css`. */}
      <input className="nativo" aria-label="Alias" placeholder="Ani" disabled />
      <Pagination totalPages={2} siblingCount={0} />
      <Sidebar><SidebarToggle disabled /></Sidebar>
      <Accordion><AccordionItem value="uno"><AccordionTrigger disabled>Uno</AccordionTrigger></AccordionItem></Accordion>
      <Tabs defaultValue="uno">
        <TabsList aria-label="Vistas">
          <TabsTrigger value="uno" disabled>Uno</TabsTrigger>
          <TabsTrigger value="dos" disabled>Dos</TabsTrigger>
        </TabsList>
      </Tabs>
      {["menu-item", "sidebar-item", "close", "rating-star", "rating-star ig-rating-star-filled"].map(
        (clase) => <button key={clase} className={`suelto ig-${clase}`} disabled>×</button>,
      )}
    </div>,
  );
  expect(mide(".de-color button", "color")).toBe(42);
  expect(mide(".de-color .ig-btn[class*=outline], .de-color .ig-chip", "border-top-color")).toBe(18);
  expect(mide(".de-color :is(.ig-checkbox-mark, .ig-radio-mark, .ig-switch-track)", "background-color")).toBe(24);
  expect(mide(".de-color :checked + .ig-checkbox-mark", "border-bottom-color", "::after")).toBe(6);
  expect(mide(".de-color :is(.ig-radio-mark, .ig-switch-track)", "background-color", "::after")).toBe(12);

  const campos = ".ig-input, .ig-textarea, .ig-native-select, .nativo";
  const botones = ":is(.ig-btn:not(.ig-btn-ghost, .ig-btn-link), .ig-chip, .ig-pagination-prev):not(.de-color *)";
  const soloTexto = ":is(.ig-btn-ghost, .ig-btn-link):not(.de-color *)";
  const marcas = ":not(:checked, :indeterminate) + .ig-checkbox-mark, :not(:checked) + .ig-radio-mark";
  expect(mide(`${campos}, ${botones}, ${soloTexto}`, "color")).toBe(11);
  expect(mide(`${campos}, ${botones}, ${marcas}`, "border-top-color")).toBe(11);
  expect(mide(".ig-input, .ig-textarea, .nativo", "color", "::placeholder")).toBe(3);
  expect(mide(".ig-checkbox:has(:disabled), .ig-radio:has(:disabled), .ig-switch:has(:disabled)", "color")).toBe(27);
  expect(mide(":not(:checked) + .ig-switch-track", "box-shadow")).toBe(1);
  expect(mide(":not(:checked) + .ig-switch-track", "background-color", "::after")).toBe(1);
  expect(mide(".ig-slider", "--ig-neutral-500")).toBe(1);
  expect(mide(".ig-accordion-trigger, .ig-tabs-trigger, .suelto", "color")).toBe(8);
});

it("lo deshabilitado no parece que se pueda usar", () => {
  render([false, true].map((disabled) => (
    <div key={String(disabled)}>
      <Checkbox disabled={disabled}>Acepto</Checkbox>
      <Radio disabled={disabled}>Sí</Radio>
      <Switch disabled={disabled}>Avisos</Switch>
      <Slider aria-label="Volumen" disabled={disabled} />
      <Input aria-label="Nombre" disabled={disabled} />
      <Chip selectable disabled={disabled}>Uno</Chip>
      <Button disabled={disabled}>Dos</Button>
    </div>
  )));
  const aspecto = (el: Element) => {
    const estilo = getComputedStyle(el);
    return ["background-color", "border-top-width", "color", "opacity", "--ig-slider-thumb"]
      .map((propiedad) => estilo.getPropertyValue(propiedad));
  };
  for (const clase of ["checkbox", "checkbox-mark", "radio", "radio-mark", "switch", "switch-track", "slider", "input", "chip", "btn"]) {
    const [libre, deshabilitado] = [...document.querySelectorAll(`.ig-${clase}`)].map(aspecto);
    expect.soft(deshabilitado, clase).not.toEqual(libre);
  }
});
