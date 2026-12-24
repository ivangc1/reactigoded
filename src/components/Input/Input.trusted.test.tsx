/** Lo que mide un campo de cada tipo, y qué color de borde gana con el foco. */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { NativeSelect } from "@/components/NativeSelect";
import { Textarea } from "@/components/Textarea";
import { Input } from "./Input";
import tokens from "@/styles/igoded-tokens.css?inline";

const TIPOS = [
  ...["text", "email", "password", "number", "search", "tel", "url"],
  ...["date", "time", "datetime-local", "month", "week", "file", "color"],
];

/** Los estilos que Safari les da en un Mac a las partes de una fecha. En una capa: pierden con los del DS. */
const SAFARI = `@layer {
  input::-webkit-datetime-edit { display: inline-block; overflow: hidden; padding: 1px; }
  input::-webkit-datetime-edit-fields-wrapper { display: inline-block; white-space: pre; }
  ${["year", "month", "day", "hour", "minute"].map((parte) => `input::-webkit-datetime-edit-${parte}-field`).join()} {
    display: inline-block;
    padding: 1px;
  }
}`;

/** Lo que la hoja guarda para un iPhone. */
const IPHONE = /@supports \(-webkit-touch-callout: none\) \{([^}]+\})/.exec(tokens)?.[1] ?? "";

describe.each([
  { donde: "en Chromium", css: "", letra: 12 },
  { donde: "con los estilos de Safari", css: SAFARI, letra: 12 },
  { donde: "en un iPhone", css: IPHONE, letra: 16 },
])("$donde", ({ css, letra }) => {
  it.each([
    ["sm", 32],
    ["md", 39],
    ["lg", 50],
  ] as const)("talla %s: un campo de cualquier tipo mide %i px de alto", (size, alto) => {
    const { container } = render(
      <>
        <style>{css}</style>
        {TIPOS.map((type) => (
          <Input key={type} type={type} size={size} aria-label={type} />
        ))}
        <NativeSelect size={size} aria-label="NativeSelect" />
      </>,
    );
    const campos = [...container.querySelectorAll("input, select")];
    expect(campos.map((campo) => [campo.ariaLabel, campo.getBoundingClientRect().height])).toEqual(
      [...TIPOS, "NativeSelect"].map((nombre) => [nombre, alto]),
    );
    const letras = campos.map((campo) => parseFloat(getComputedStyle(campo).fontSize));
    expect(Math.min(...letras)).toBeGreaterThanOrEqual(letra);
  });
});

it("en un iPhone, un Textarea crece con su letra", () => {
  render(
    <>
      <style>{IPHONE}</style>
      <Textarea aria-label="Notas" rows={2} />
    </>,
  );
  const { fontSize, lineHeight } = getComputedStyle(screen.getByRole("textbox"));
  expect([fontSize, lineHeight]).toEqual(["16px", "24px"]);
});

it("un campo de búsqueda conserva su ×", async () => {
  render(<Input type="search" aria-label="Buscar" defaultValue="zapatos" style={{ width: 200 }} />);
  const campo = screen.getByRole("searchbox");
  expect(getComputedStyle(campo).appearance).toBe("none");
  await userEvent.click(campo, { position: { x: 200 - 13 - 9, y: 19 } });
  expect(campo).toHaveValue("");
});

it.each([
  "invalid",
  "valid",
] as const)("con el foco, un campo %s conserva el color de su borde", async (state) => {
  render(
    <>
      {/* Se mira el estado final, no el camino. */}
      <style>{"* { transition: none !important }"}</style>
      <Input state={state} aria-label="Input" />
      <input className={`ig-input ig-input-${state}`} aria-label="Solo clases" />
      <Textarea state={state} aria-label="Textarea" />
      <NativeSelect state={state} aria-label="NativeSelect" />
    </>,
  );

  for (const nombre of ["Input", "Solo clases", "Textarea", "NativeSelect"]) {
    const campo = screen.getByLabelText(nombre);
    const enReposo = getComputedStyle(campo).borderColor;
    await userEvent.tab();
    expect(campo).toHaveFocus();
    expect.soft(getComputedStyle(campo).borderColor, nombre).toBe(enReposo);
  }
});
