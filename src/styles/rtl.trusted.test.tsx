/**
 * Con `dir="rtl"` los componentes se reflejan como el texto. Que la hoja nombre
 * los lados por su sentido lo mira `styles.test.ts`; aquí, lo que no basta con eso.
 */
import { afterEach, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Alert } from "@/components/Alert";
import { Input, InputAddon, InputGroup } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { Progress } from "@/components/Progress";
import { Switch } from "@/components/Switch";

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
