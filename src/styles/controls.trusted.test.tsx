/**
 * Lo que deja reconocer un control llega a 3:1 con lo que lo rodea (WCAG 1.4.11),
 * en los dos temas y sobre los cinco fondos del DS. axe solo mide el texto.
 */
import { afterEach, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Checkbox } from "@/components/Checkbox";
import { Chip } from "@/components/Chip";
import { Input, InputAddon, InputGroup } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Pagination } from "@/components/Pagination";
import { Progress } from "@/components/Progress";
import { Radio } from "@/components/Radio";
import { Sidebar, SidebarToggle } from "@/components/Sidebar";
import { Slider } from "@/components/Slider";
import { Step, Stepper } from "@/components/Stepper";
import { Switch } from "@/components/Switch";
import { Textarea } from "@/components/Textarea";
import { Timeline, TimelineItem } from "@/components/Timeline";
import { contrasteDentro } from "@/test/colores";

const CASOS = ["dark", "light"].flatMap((tema) =>
  ["base", "surface", "sunken", "elevated", "muted"].map((fondo) => [tema, fondo] as const),
);

const VARIANTES = ["brand", "secondary", "success", "warning", "danger", "info"] as const;

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

/** Mide lo que `selector` pinta con `propiedad` y devuelve cuántos ha encontrado. */
const mide = (selector: string, propiedad: string, pseudo?: string) => {
  const partes = document.querySelectorAll(selector);
  for (const el of partes) {
    const estilo = getComputedStyle(el, pseudo);
    // De una sombra solo cuenta su color, que va el primero.
    const [color = ""] = /^[a-z]+\([^)]*\)/.exec(estilo.getPropertyValue(propiedad)) ?? [];
    // Una línea que no se pinta también tiene color.
    const linea = /^(?:border|outline).*(?=-color$)/.exec(propiedad)?.[0];
    if (linea) expect.soft(estilo.getPropertyValue(`${linea}-style`), el.className).toBe("solid");
    // Un pseudoelemento se pinta dentro del suyo; un borde o un relleno, dentro del padre.
    const detras = pseudo === undefined ? el.parentElement : el;
    if (!detras) throw new Error(`${selector} no tiene padre`);
    expect.soft(contrasteDentro(detras, color), `${el.className}${pseudo ?? ""}`).toBeGreaterThanOrEqual(3);
  }
  return partes.length;
};

it.each(CASOS)("tema %s, fondo %s: se ven los bordes, las pistas y las líneas", (tema, fondo) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <div style={{ backgroundColor: `var(--ig-bg-${fondo})` }}>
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
      <button className="ig-btn ig-btn-outline">Dos</button>
      <Pagination totalPages={2} siblingCount={0} />
      <Switch aria-label="Avisos" />
      <Slider aria-label="Volumen" />
      <Progress aria-label="Carga" value={50} />
      <Sidebar><SidebarToggle /></Sidebar>
      <Stepper><Step /><Step /></Stepper>
      <Stepper labeled><Step label="Datos" /><Step label="Pago" /></Stepper>
      <Timeline><TimelineItem title="Alta" /></Timeline>
    </div>,
  );
  const campos = ".ig-input, .ig-input-addon, .ig-textarea, .ig-native-select, .nativo";
  const otros = ".ig-checkbox-mark, .ig-radio-mark, .ig-chip, .ig-btn-outline, .ig-sidebar-toggle";
  expect(mide(campos, "border-top-color")).toBe(6);
  expect(mide(otros, "border-top-color")).toBe(5);
  expect(mide(".ig-pagination-item", "border-top-color")).toBeGreaterThan(2);
  expect(mide(".ig-switch-track, .ig-slider, .ig-step-line", "background-color")).toBe(3);
  expect(mide(".ig-step-item:not(:last-child)", "background-color", "::after")).toBe(1);
  expect(mide(".ig-timeline", "background-color", "::before")).toBe(1);
  expect(mide(".ig-step:not(.ig-step-active)", "box-shadow")).toBe(2);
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
          <Switch variant={variant} aria-label="En parte" indeterminate />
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
  expect(mide(".ig-switch-track", "background-color", "::after")).toBe(18);
  expect(mide(".ig-progress-bar", "background-color")).toBe(7);
});
