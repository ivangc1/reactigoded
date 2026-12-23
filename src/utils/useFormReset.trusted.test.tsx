/**
 * Los controles que no son un campo del navegador tal cual vuelven a su valor
 * inicial con el formulario, como los que sí lo son.
 */
import { useActionState } from "react";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Slider } from "@/components/Slider";

const Campos = ({ volumen = 20, form }: { volumen?: number; form?: string }) => (
  <Slider name="volumen" aria-label="Volumen" defaultValue={volumen} form={form} showValue />
);

const cambiaTodo = async () => {
  screen.getByRole("slider").focus();
  await userEvent.keyboard("{End}");
};

/** Lo que se enviaría y lo que se ve. */
const estado = () => ({
  datos: Object.fromEntries(new FormData(screen.getByRole<HTMLFormElement>("form"))),
  seVe: { volumen: screen.getByRole("slider").nextElementSibling?.textContent },
});
const con = (valores: { volumen: string }) => ({ datos: valores, seVe: valores });
const INICIAL = con({ volumen: "20" });
const CAMBIADO = con({ volumen: "100" });

/** Para comprobar que algo se queda como está. */
const pausa = () =>
  new Promise((listo) => {
    setTimeout(listo, 50);
  });

const pulsa = (name: string) => userEvent.click(screen.getByRole("button", { name }));

it("tras cada envío de un `<form action>`", async () => {
  const envios: unknown[] = [];
  render(
    <form
      aria-label="Encuesta"
      action={(datos: FormData) => {
        envios.push(Object.fromEntries(datos));
      }}
    >
      <Campos />
      <button>Enviar</button>
    </form>,
  );
  await cambiaTodo();
  await pulsa("Enviar");
  await vi.waitFor(() => {
    expect(estado()).toEqual(INICIAL);
  });
  await pulsa("Enviar");
  await vi.waitFor(() => {
    expect(envios).toEqual([CAMBIADO.datos, INICIAL.datos]);
  });
});

it("si la respuesta trae otro `defaultValue`, al nuevo", async () => {
  function Encuesta() {
    const [volumen, envia] = useActionState(() => 60, 20);
    return (
      <form aria-label="Encuesta" action={envia}>
        <Campos volumen={volumen} />
        <button>Enviar</button>
      </form>
    );
  }
  render(<Encuesta />);
  await cambiaTodo();
  await pulsa("Enviar");
  await vi.waitFor(() => {
    expect(estado()).toEqual(con({ volumen: "60" }));
  });
});

it.each([
  ["dentro del formulario", undefined],
  ["fuera, con `form`", "encuesta"],
])("con un botón de restablecer, si el formulario no lo cancela: %s", async (_caso, form) => {
  let cancela = true;
  render(
    <>
      <form
        id="encuesta"
        aria-label="Encuesta"
        onReset={(event) => {
          event.stopPropagation();
          if (cancela) event.preventDefault();
        }}
      >
        {form === undefined && <Campos />}
        <button type="reset">Restablecer</button>
      </form>
      {form !== undefined && <Campos form={form} />}
    </>,
  );
  await cambiaTodo();
  await pulsa("Restablecer");
  await pausa();
  expect(estado()).toEqual(CAMBIADO);
  cancela = false;
  await pulsa("Restablecer");
  await vi.waitFor(() => {
    expect(estado()).toEqual(INICIAL);
  });
});
