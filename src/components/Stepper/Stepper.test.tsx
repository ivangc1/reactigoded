import { createRef, useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Step, Stepper, type StepperProps } from "./index";

const pasos = () => screen.getAllByRole("listitem");
/** Lo que se ve en cada círculo. */
const circulos = () => pasos().map((paso) => paso.querySelector(".ig-step-dot")?.textContent);
const estados = () =>
  pasos().map((paso) =>
    paso.matches(".ig-step-active") ? "actual" : paso.matches(".ig-step-complete") ? "hecho" : "pendiente",
  );

const Compra = (props: Omit<StepperProps, "children">) => (
  <Stepper {...props}>
    <Step>Datos</Step>
    <Step>Pago</Step>
    <Step>Confirmación</Step>
  </Stepper>
);

describe("Stepper", () => {
  it("es una lista con nombre, y cada paso dice su número, su estado y su etiqueta", () => {
    render(<Compra active={1} />);
    expect(screen.getByRole("list", { name: "Progreso" })).toHaveClass("ig-stepper");
    expect(circulos()).toEqual(["✓", "2", "3"]);
    expect(estados()).toEqual(["hecho", "actual", "pendiente"]);
    expect(screen.getAllByRole("img").map((el) => el.getAttribute("aria-label"))).toEqual([
      "Paso 1, completado",
      "Paso 2",
      "Paso 3",
    ]);
    expect(screen.getByRole("img", { current: "step" })).toHaveAccessibleName("Paso 2");
    expect(screen.getByText("Pago")).toHaveClass("ig-step-label");
  });

  it("sin etiqueta, el paso solo lleva el círculo", () => {
    render(
      <Stepper active={0} aria-label="Alta">
        <Step />
        <Step>{false}</Step>
      </Stepper>,
    );
    expect(screen.getByRole("list", { name: "Alta" })).toBeInTheDocument();
    expect(document.querySelector(".ig-step-label")).toBeNull();
    expect(circulos()).toEqual(["1", "2"]);
  });

  it("pasa a cada elemento su ref, sus clases y sus atributos", () => {
    const lista = createRef<HTMLOListElement>();
    const paso = createRef<HTMLLIElement>();
    render(
      <Stepper ref={lista} active={0} className="mia" id="compra">
        <Step ref={paso} className="tuya" id="datos" />
      </Stepper>,
    );
    expect(lista.current).toBe(screen.getByRole("list"));
    expect(lista.current).toHaveClass("ig-stepper", "mia");
    expect(lista.current).toHaveAttribute("id", "compra");
    expect(paso.current).toBe(screen.getByRole("listitem"));
    expect(paso.current).toHaveClass("ig-step", "ig-step-active", "tuya");
    expect(paso.current).toHaveAttribute("id", "datos");
  });

  it("un Step fuera de un Stepper lo dice", () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Step />)).toThrow("Step debe usarse dentro de <Stepper>");
    consola.mockRestore();
  });
});

describe("Stepper: qué paso es el actual", () => {
  it.each([
    [0, ["actual", "pendiente", "pendiente"]],
    [2, ["hecho", "hecho", "actual"]],
    [3, ["hecho", "hecho", "hecho"]],
  ])("active={%d}", (active, esperado) => {
    const aviso = vi.spyOn(console, "warn");
    render(<Compra active={active} />);
    expect(estados()).toEqual(esperado);
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });

  it.each([
    [NaN, ["actual", "pendiente", "pendiente"]],
    [-1, ["actual", "pendiente", "pendiente"]],
    [1.5, ["hecho", "actual", "pendiente"]],
    [7, ["hecho", "hecho", "hecho"]],
  ])("active={%d} se ajusta y avisa una vez", (active, esperado) => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Compra active={active} />);
    rerender(<Compra active={active} aria-label="Compra" />);
    expect(estados()).toEqual(esperado);
    expect(aviso).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(/^\[reactigoded\] <Stepper active=.* con 3 pasos va de 0 a 3/),
    );
    aviso.mockRestore();
  });

  it("sin pasos todavía, no avisa", () => {
    const aviso = vi.spyOn(console, "warn");
    render(<Stepper active={2}>{[]}</Stepper>);
    expect(screen.getByRole("list")).toBeEmptyDOMElement();
    expect(aviso).not.toHaveBeenCalled();
    aviso.mockRestore();
  });

  it("cuenta los pasos de dentro de un Fragment y de un componente tuyo", () => {
    const Pago = ({ children }: { children?: ReactNode }) => <Step>{children ?? "Pago"}</Step>;
    render(
      <Stepper active={1}>
        <>
          <Step>Datos</Step>
          {false}
          <Pago />
        </>
        <Step>Confirmación</Step>
      </Stepper>,
    );
    expect(circulos()).toEqual(["✓", "2", "3"]);
    expect(screen.getByText("Pago").closest("li")).toHaveClass("ig-step-active");
  });
});

describe("Stepper: cuando se puede pulsar", () => {
  it("cada paso es un botón que lleva también su etiqueta", () => {
    render(<Compra active={1} onActiveChange={() => {}} />);
    expect(screen.getAllByRole("button").map((el) => el.getAttribute("type"))).toEqual(Array(3).fill("button"));
    expect(screen.getByRole("button", { name: "Paso 1, completado Datos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { current: "step" })).toHaveAccessibleName("Paso 2 Pago");
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("con `active` y sin `onActiveChange`, solo informa", () => {
    render(<Compra active={1} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("pide el paso que se pulsa, y ninguno al pulsar el actual", async () => {
    const pide = vi.fn();
    render(<Compra active={1} onActiveChange={pide} />);
    await userEvent.click(screen.getByText("Confirmación"));
    await userEvent.click(screen.getByText("Pago"));
    await userEvent.click(screen.getByText("✓"));
    expect(pide.mock.calls).toEqual([[2], [0]]);
    // El padre no ha cambiado `active`.
    expect(estados()).toEqual(["hecho", "actual", "pendiente"]);
  });

  it("con el teclado: Tab va paso a paso, Intro y Espacio lo eligen", async () => {
    const cambia = vi.fn();
    render(<Compra onActiveChange={cambia} />);
    const [datos, pago, confirmacion] = screen.getAllByRole("button");
    await userEvent.tab();
    expect(datos).toHaveFocus();
    await userEvent.tab();
    expect(pago).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(estados()).toEqual(["hecho", "actual", "pendiente"]);
    await userEvent.tab();
    await userEvent.keyboard(" ");
    expect(confirmacion).toHaveFocus();
    expect(estados()).toEqual(["hecho", "hecho", "actual"]);
    expect(cambia.mock.calls).toEqual([[1], [2]]);
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });
});

describe("Stepper: cuando lleva él el paso", () => {
  it("empieza en `defaultActive`, o en el primero", () => {
    const { unmount } = render(<Compra />);
    expect(estados()).toEqual(["actual", "pendiente", "pendiente"]);
    unmount();
    render(<Compra defaultActive={2} />);
    expect(estados()).toEqual(["hecho", "hecho", "actual"]);
  });

  function Quita({ quedan, defaultActive }: { quedan: number; defaultActive: number }) {
    const [total, setTotal] = useState(4);
    return (
      <>
        <Stepper defaultActive={defaultActive}>
          {Array.from({ length: total }, (_, i) => (
            <Step key={i} />
          ))}
        </Stepper>
        <input
          type="checkbox"
          aria-label="Menos pasos"
          onChange={(event) => {
            setTotal(event.target.checked ? quedan : 4);
          }}
        />
      </>
    );
  }

  it("si quitan el paso actual, lo es el último que queda, y lo sigue siendo si vuelven", async () => {
    render(<Quita quedan={2} defaultActive={3} />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(estados()).toEqual(["hecho", "actual"]);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(estados()).toEqual(["hecho", "actual", "pendiente", "pendiente"]);
  });

  it("si estaba todo completado, lo sigue estando", async () => {
    render(<Quita quedan={2} defaultActive={4} />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(estados()).toEqual(["hecho", "hecho"]);
  });
});

describe("Stepper: en otro idioma", () => {
  it("`getStepLabel` sustituye lo que se dice de cada círculo", () => {
    const { rerender } = render(
      <Compra active={1} getStepLabel={(step, { completed }) => `Step ${String(step)}${completed ? " (done)" : ""}`} />,
    );
    expect(screen.getAllByRole("img").map((el) => el.getAttribute("aria-label"))).toEqual([
      "Step 1 (done)",
      "Step 2",
      "Step 3",
    ]);
    rerender(
      <Compra
        active={1}
        onActiveChange={() => {}}
        getStepLabel={(step, { current }) => `Step ${String(step)}${current ? " (current)" : ""}`}
      />,
    );
    expect(screen.getByRole("button", { name: "Step 2 (current) Pago" })).toBeInTheDocument();
  });

  it("`aria-label` en un Step manda en el suyo", () => {
    const pasosConNombre = (
      <>
        <Step aria-label="Datos, ya está" />
        <Step aria-label="Pago, vas por aquí" />
      </>
    );
    const { rerender } = render(<Stepper active={1}>{pasosConNombre}</Stepper>);
    expect(screen.getByRole("img", { name: "Datos, ya está" })).toBeInTheDocument();
    rerender(
      <Stepper active={1} onActiveChange={() => {}}>
        {pasosConNombre}
      </Stepper>,
    );
    expect(screen.getByRole("button", { name: "Pago, vas por aquí" })).toBeInTheDocument();
  });
});
