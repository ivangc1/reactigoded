import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Toast } from "@/components/Toast";
import { Alert } from "./Alert";

it.each([
  ["Alert", <Alert key="alert" title="Guardado" />],
  ["Toast", <Toast key="toast" title="Guardado" />],
  ["Alert con ×", <Alert key="alert" title="Guardado" dismissible />],
  ["Toast con ×", <Toast key="toast" title="Guardado" onDismiss={() => {}} />],
])("%s, con solo el título, deja debajo lo mismo que encima", (_nombre, aviso) => {
  render(aviso);
  const caja = screen.getByRole("status").getBoundingClientRect();
  const titulo = screen.getByText("Guardado").getBoundingClientRect();
  expect(caja.bottom - titulo.bottom).toBe(titulo.top - caja.top);
});

it("una palabra que no cabe se parte: ni se sale del aviso ni empuja la ×", () => {
  const fichero = "informe_trimestral_definitivo_version_final_corregido_2026.pdf";
  render(
    <div style={{ width: 280 }}>
      <Alert title={fichero} dismissible>
        {fichero}
      </Alert>
    </div>,
  );
  const aviso = screen.getByRole("status");
  expect(aviso.getBoundingClientRect().width).toBe(280);
  expect(aviso.scrollWidth).toBe(aviso.clientWidth);
});
