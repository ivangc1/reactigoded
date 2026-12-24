/**
 * Con `dir="rtl"` los componentes se reflejan como el texto. Que la hoja nombre
 * los lados por su sentido lo mira `styles.test.ts`; aquí, lo que no basta con eso.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Alert } from "@/components/Alert";
import { Input, InputAddon, InputGroup } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Progress } from "@/components/Progress";
import { Rating } from "@/components/Rating";
import { Switch } from "@/components/Switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/Tabs";

afterEach(() => {
  document.documentElement.removeAttribute("dir");
});

it.each([
  ["ltr", "left", "right"],
  ["rtl", "right", "left"],
] as const)("%s", (dir, inicio, fin) => {
  document.documentElement.dir = dir;
  render(
    <>
      <style>{"* { transition: none !important }"}</style>
      <Switch defaultChecked>Avisos</Switch>
      <Alert title="Aviso" />
      <NativeSelect aria-label="Ciudad">
        <option>Lugo</option>
      </NativeSelect>
      <InputGroup>
        <InputAddon>€</InputAddon>
        <Input aria-label="Precio" />
      </InputGroup>
      <Progress indeterminate aria-label="Cargando" />
    </>,
  );
  const lee = (selector: string, propiedad: string, pseudo?: string) =>
    getComputedStyle(document.querySelector(selector)!, pseudo).getPropertyValue(propiedad);

  // Encendido, el tirador está al final.
  expect(lee(".ig-switch-track", fin, "::after")).toBe("2px");
  expect(lee(".ig-alert", `border-${inicio}-width`)).toBe("4px");
  expect(lee(".ig-alert", `border-${fin}-width`)).toBe("0px");
  // La flecha del desplegable, en el hueco que se le deja.
  expect(lee(".ig-native-select", `padding-${fin}`)).toBe("40px");
  expect(lee(".ig-native-select", "background-position")).toBe(fin === "right" ? "calc(100% - 8px) 50%" : "8px 50%");
  expect(lee(".ig-input-addon", `border-top-${inicio}-radius`)).toBe("6px");
  expect(lee(".ig-input-addon", `border-top-${fin}-radius`)).toBe("0px");
  expect(getComputedStyle(screen.getByRole("progressbar")).direction).toBe("ltr");
});

it("la flecha de un desplegable mira el `dir` más cercano", () => {
  render(
    <div dir="rtl">
      <NativeSelect aria-label="uno" />
      <div dir="ltr">
        <NativeSelect aria-label="dos" />
        <NativeSelect aria-label="tres" dir="rtl" />
      </div>
    </div>,
  );
  const flecha = (name: string) => getComputedStyle(screen.getByRole("combobox", { name })).backgroundPosition;
  expect(["uno", "dos", "tres"].map(flecha)).toEqual(["8px 50%", "calc(100% - 8px) 50%", "8px 50%"]);
});

it.each([
  ["ltr", "{ArrowRight}", "{ArrowLeft}"],
  ["rtl", "{ArrowLeft}", "{ArrowRight}"],
] as const)("%s: la flecha va hacia donde señala", async (dir, siguiente, anterior) => {
  render(
    <div dir={dir}>
      <Tabs defaultValue="ficha">
        <TabsList aria-label="Vistas">
          <TabsTrigger value="ficha">Ficha</TabsTrigger>
          <TabsTrigger value="tabla">Tabla</TabsTrigger>
          <TabsTrigger value="mapa">Mapa</TabsTrigger>
        </TabsList>
      </Tabs>
      <Rating aria-label="Nota" defaultValue={2} />
    </div>,
  );
  const elegida = () => screen.getByRole("tab", { selected: true }).textContent;
  await userEvent.tab();
  await userEvent.keyboard(siguiente);
  expect(elegida()).toBe("Tabla");
  await userEvent.keyboard(anterior);
  expect(elegida()).toBe("Ficha");

  await userEvent.tab();
  await userEvent.keyboard(siguiente);
  expect(screen.getByRole("radio", { checked: true })).toHaveAccessibleName(/3/);
});
