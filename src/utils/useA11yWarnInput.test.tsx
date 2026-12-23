import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { Label } from "@/components/Input";
import { useA11yWarnInput } from "./useA11yWarnInput";

function Campo(props: ComponentProps<"input">) {
  const ref = useRef<HTMLInputElement>(null);
  useA11yWarnInput(ref, "Input");
  return <input ref={ref} {...props} />;
}

const espia = () => vi.spyOn(console, "warn").mockImplementation(() => {});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useA11yWarnInput", () => {
  it.each<[string, ReactNode]>([
    ["sin nada", <Campo key="1" />],
    ["con `aria-label` vacío", <Campo key="2" aria-label=" " />],
    ["con `aria-labelledby` a un id que no existe", <Campo key="3" aria-labelledby="no-existe" />],
    ["con `placeholder` vacío", <Campo key="4" placeholder="" />],
    [
      "con una etiqueta vacía",
      <div key="5">
        <Label htmlFor="x" />
        <Campo id="x" />
      </div>,
    ],
  ])("avisa: %s", (_caso, elemento) => {
    const warn = espia();
    render(elemento);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledWith(
      "[reactigoded] <Input> no tiene nombre para un lector de pantalla. " +
        "Ponle un <Label htmlFor> con el mismo `id`, o `aria-label`.",
    );
  });

  it.each<[string, ReactNode]>([
    ["`aria-label`", <Campo key="1" aria-label="Correo" />],
    [
      "`aria-labelledby`",
      <div key="2">
        <span id="t">Correo</span>
        <Campo aria-labelledby="no-existe t" />
      </div>,
    ],
    [
      "`<label htmlFor>`",
      <div key="3">
        <Label htmlFor="correo">Correo</Label>
        <Campo id="correo" />
      </div>,
    ],
    [
      "un `<label>` alrededor",
      <Label key="4">
        Correo <Campo />
      </Label>,
    ],
    [
      "una etiqueta que es un icono con nombre",
      <Label key="5">
        <img src="/sobre.svg" alt="Correo" /> <Campo />
      </Label>,
    ],
    ["`title`", <Campo key="6" title="Correo" />],
    ["`placeholder`", <Campo key="7" placeholder="tu@correo.es" />],
    ["`type=hidden`, que no se lee", <Campo key="8" type="hidden" />],
    ["`type=submit`, que se llama como su `value`", <Campo key="9" type="submit" value="Enviar" />],
  ])("calla con %s", (_caso, elemento) => {
    const warn = espia();
    render(elemento);
    expect(warn).not.toHaveBeenCalled();
  });

  it("avisa si el nombre se queda vacío después, y solo una vez", () => {
    const warn = espia();
    const { rerender } = render(<Campo aria-label="Correo" />);
    expect(warn).not.toHaveBeenCalled();
    rerender(<Campo aria-label="" />);
    rerender(<Campo aria-label="" />);
    expect(warn).toHaveBeenCalledOnce();
  });
});
