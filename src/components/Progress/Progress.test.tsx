import { createRef } from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Progress } from "./Progress";

const barra = () => screen.getByRole("progressbar");
/** El `style` de lo que se rellena. `toHaveStyle` da por buena cualquier variable. */
const estilo = () => barra().firstElementChild?.getAttribute("style");

/** Lo que le dice de su valor a un lector de pantalla. */
const valor = () =>
  Object.fromEntries(
    ["min", "max", "now", "text"].map((dato) => [dato, barra().getAttribute(`aria-value${dato}`)]),
  );

describe("Progress", () => {
  it("da el valor y el máximo tal cual, y a la barra el porcentaje entero", () => {
    render(<Progress value={1} max={3} />);
    expect(valor()).toEqual({ min: "0", max: "3", now: "1", text: null });
    // Solo la variable: con `'unsafe-hashes'`, una CSP admite los 101 valores.
    expect(estilo()).toBe("--ig-progress-percent: 33%;");
  });

  it("no llena la barra hasta el final: un 99,6 % no sale como terminado", () => {
    const { rerender } = render(<Progress value={99.6} />);
    expect(estilo()).toBe("--ig-progress-percent: 99%;");
    rerender(<Progress value={100} />);
    expect(estilo()).toBe("--ig-progress-percent: 100%;");
  });

  it.each([
    { value: 150, max: 100, now: "100", total: "100" },
    { value: -5, max: 100, now: "0", total: "100" },
    { value: 50, max: -5, now: "50", total: "100" },
    { value: 50, max: 0, now: "50", total: "100" },
    { value: 50, max: Number.NaN, now: "50", total: "100" },
    { value: 50, max: Number.POSITIVE_INFINITY, now: "50", total: "100" },
    { value: Number.NaN, max: 100, now: "0", total: "100" },
    { value: Number.POSITIVE_INFINITY, max: 100, now: "100", total: "100" },
  ])("value=$value max=$max: dice $now de $total", ({ value, max, now, total }) => {
    render(<Progress value={value} max={max} />);
    expect(valor()).toEqual({ min: "0", max: total, now, text: null });
  });

  it("`indeterminate` no da ningún valor", () => {
    render(<Progress indeterminate value={40} formatValue={(value) => `${String(value)} %`} />);
    expect(valor()).toEqual({ min: "0", max: "100", now: null, text: null });
    expect(barra()).toHaveClass("ig-progress-indeterminate");
    expect(estilo()).toBeNull();
  });

  it("se llama «Progreso», o «Cargando» si es `indeterminate`; `aria-label` y `aria-labelledby` mandan", () => {
    const { rerender } = render(<Progress value={40} />);
    expect(barra()).toHaveAccessibleName("Progreso");
    rerender(<Progress indeterminate />);
    expect(barra()).toHaveAccessibleName("Cargando");
    rerender(<Progress value={40} aria-label="Subiendo las fotos" />);
    expect(barra()).toHaveAccessibleName("Subiendo las fotos");
    rerender(
      <>
        <h2 id="titulo">Copia de seguridad</h2>
        <Progress value={40} aria-labelledby="titulo" />
      </>,
    );
    expect(barra()).toHaveAccessibleName("Copia de seguridad");
  });

  it("`formatValue` dice el valor, no el nombre; un `aria-valuetext` tuyo gana", () => {
    const formatValue = (value: number, max: number) => `${String(value)} de ${String(max)}`;
    const { rerender } = render(
      <Progress value={7} max={12} aria-label="Correos enviados" formatValue={formatValue} />,
    );
    expect(barra()).toHaveAccessibleName("Correos enviados");
    expect(valor()).toMatchObject({ now: "7", text: "7 de 12" });
    rerender(<Progress value={7} max={12} formatValue={formatValue} aria-valuetext="siete" />);
    expect(valor()).toMatchObject({ text: "siete" });
  });

  it.each(["brand", "secondary", "success", "warning", "danger", "info"] as const)(
    "variant=%s pone su clase",
    (variant) => {
      render(<Progress variant={variant} />);
      expect(barra()).toHaveClass("ig-progress", `ig-tone-${variant}`, { exact: true });
    },
  );

  it.each(["sm", "lg"] as const)("size=%s pone su clase", (size) => {
    render(<Progress size={size} />);
    expect(barra()).toHaveClass("ig-progress", `ig-progress-${size}`, { exact: true });
  });

  it("entrega el elemento en `ref`", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Progress ref={ref} />);
    expect(ref.current).toBe(barra());
  });
});

describe("Progress — AllStates", () => {
  it("enseña las variantes y el indeterminado", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Progress.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    for (const v of ["brand", "secondary", "success", "warning", "danger", "info"]) {
      expect(container.querySelector(`.ig-progress.ig-tone-${v}`)).not.toBeNull();
    }
    expect(container.querySelector(".ig-progress-indeterminate")).not.toBeNull();
  });
});
