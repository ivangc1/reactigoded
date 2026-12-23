import { describe, it, expect, vi } from "vitest";
import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Alert } from "./Alert";

describe("Alert", () => {
  it("renderiza con role=status y aria-live=polite por defecto (info)", () => {
    render(<Alert>Mensaje informativo</Alert>);
    const el = screen.getByRole("status");
    expect(el).toHaveClass("ig-alert", "ig-alert-info");
    expect(el).toHaveAttribute("aria-live", "polite");
  });

  it("usa role=alert, sin repetirlo en aria-live, para variant danger", () => {
    render(<Alert variant="danger">Algo falló</Alert>);
    const el = screen.getByRole("alert");
    expect(el).toHaveClass("ig-alert-danger");
    expect(el).not.toHaveAttribute("aria-live");
  });

  it("usa role=alert también para variant warning", () => {
    render(<Alert variant="warning">Cuidado</Alert>);
    expect(screen.getByRole("alert")).toHaveClass("ig-alert-warning");
  });

  it("`neutral` no lleva clase de color: es `ig-alert` sola", () => {
    render(<Alert variant="neutral">Aviso</Alert>);
    expect(screen.getByRole("status")).toHaveClass("ig-alert", { exact: true });
  });

  it("tu `role` y tu `aria-live` ganan: con otro rol ya no es una región viva", () => {
    const { rerender } = render(<Alert variant="danger" role="note">Fijo</Alert>);
    expect(screen.getByRole("note")).not.toHaveAttribute("aria-live");
    rerender(<Alert role="note">Fijo</Alert>);
    expect(screen.getByRole("note")).not.toHaveAttribute("aria-live");
    rerender(<Alert aria-live="off">Fijo</Alert>);
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "off");
  });

  it("renderiza title y description", () => {
    render(<Alert title="Cabecera">Detalle</Alert>);
    expect(screen.getByText("Cabecera")).toHaveClass("ig-alert-title");
    expect(screen.getByText("Detalle")).toHaveClass("ig-alert-description");
  });

  it("un `0` se pinta; de lo que React no pinta no queda ni el hueco", () => {
    const { container, rerender } = render(<Alert icon={0} title={0}>{0}</Alert>);
    const partes = () =>
      [...container.querySelectorAll(".ig-alert-icon, .ig-alert-title, .ig-alert-description")].map(
        (parte) => parte.textContent,
      );
    expect(partes()).toEqual(["0", "0", "0"]);
    rerender(<Alert icon={false} title="">{null}</Alert>);
    expect(partes()).toEqual([]);
  });

  it("modo controlado: open=false oculta", () => {
    render(
      <Alert open={false} dismissible>
        Hola
      </Alert>,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("forwarda ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Alert ref={ref}>x</Alert>);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it("defaultOpen=false oculta el alert al render inicial (uncontrolled)", () => {
    render(<Alert defaultOpen={false}>oculto</Alert>);
    expect(screen.queryByText("oculto")).not.toBeInTheDocument();
  });

  it("onOpenChange(false) se dispara al pulsar cerrar (uncontrolled)", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Alert dismissible onOpenChange={onOpenChange}>
        Mensaje
      </Alert>,
    );
    await user.click(screen.getByRole("button", { name: /cerrar/i }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByText("Mensaje")).not.toBeInTheDocument();
  });

  it("modo controlado: open=true muestra; reabrir tras cerrar requiere setear open=true", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <Alert dismissible open onOpenChange={onOpenChange}>
        Hola
      </Alert>,
    );
    await user.click(screen.getByRole("button", { name: /cerrar/i }));
    // Como es controlado, solo dispara callback; el alert sigue abierto.
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByText("Hola")).toBeInTheDocument();
    // Solo el consumer puede cerrarlo cambiando open.
    rerender(
      <Alert dismissible open={false} onOpenChange={onOpenChange}>
        Hola
      </Alert>,
    );
    expect(screen.queryByText("Hola")).not.toBeInTheDocument();
  });
});
