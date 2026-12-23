import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Alert } from "./Alert";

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
