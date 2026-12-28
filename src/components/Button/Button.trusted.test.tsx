/** El botón en el navegador: cargando, en un enlace y con solo un icono. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "vitest/browser";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { Dialog, DialogTrigger } from "@/components/Dialog";
import { Menu, MenuTrigger } from "@/components/floating/Menu";
import { Input } from "@/components/Input";
import { NativeSelect } from "@/components/NativeSelect";
import { arbolDe } from "@/test/accesibilidad";
import { contrasteDelTexto, contrasteDentro } from "@/test/colores";

const VARIANTES = ["brand", "secondary", "success", "warning", "danger", "info"] as const;

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

describe("Button loading", () => {
  it.each(["dark", "light"])("tema %s: el indicador se distingue en las 24 variantes", (tema) => {
    document.documentElement.dataset["theme"] = tema;
    render(
      <>
        <style>{"* { transition: none !important }"}</style>
        {(["solid", "outline", "ghost", "link"] as const).flatMap((appearance) =>
          VARIANTES.map((variant) => (
            <Button key={`${appearance} ${variant}`} appearance={appearance} variant={variant} loading>
              {`${appearance} ${variant}`}
            </Button>
          )),
        )}
      </>,
    );
    const contrastes = screen
      .getAllByRole("button")
      .map((el) => [el.textContent, contrasteDentro(el, getComputedStyle(el, "::after").borderTopColor)] as const);
    expect(contrastes).toHaveLength(24);
    expect(contrastes.filter(([, valor]) => valor < 3)).toEqual([]);
  });

  it("conserva el foco, y no envía otra vez: ni con el teclado, ni con Enter en un campo", async () => {
    const onSubmit = vi.fn((event: React.SubmitEvent) => {
      event.preventDefault();
    });
    const form = (loading: boolean) => (
      <form onSubmit={onSubmit}>
        <input aria-label="Nombre" />
        <Button type="submit" loading={loading}>
          Guardar
        </Button>
      </form>
    );
    const { rerender } = render(form(false));
    const button = screen.getByRole("button", { name: "Guardar" });
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(form(true));
    expect(button).toHaveFocus();
    expect((await arbolDe(button))[0]).toBe('button "Guardar" disabled focusable focused busy=1');
    await userEvent.keyboard("{Enter} ");
    screen.getByRole("textbox").focus();
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);

    button.focus();
    rerender(form(false));
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("esconde el texto y el icono, y conserva su nombre", () => {
    render(
      <>
        <style>{"* { transition: none !important }"}</style>
        <Button loading>
          <svg data-testid="icono" />
          Enviando
        </Button>
      </>,
    );
    const boton = screen.getByRole("button", { name: "Enviando" });
    expect(getComputedStyle(boton).webkitTextFillColor).toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(screen.getByTestId("icono")).opacity).toBe("0");
  });
});

describe("Button asChild", () => {
  afterEach(() => {
    history.replaceState(null, "", " ");
  });

  it("un enlace deshabilitado no se sigue: el Tab lo salta, y con Enter no va a ningún sitio", async () => {
    render(
      <>
        <Button asChild>
          <a href="#alta">Crear cuenta</a>
        </Button>
        <Button asChild disabled>
          <a href="#pago">Pagar</a>
        </Button>
        <Button>Ayuda</Button>
      </>,
    );
    const [alta, pago] = screen.getAllByRole("link");
    await userEvent.tab();
    expect(alta).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(location.hash).toBe("#alta");
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Ayuda" })).toHaveFocus();

    // Un lector de pantalla sí puede llegar hasta él.
    pago!.focus();
    await userEvent.keyboard("{Enter}");
    expect(location.hash).toBe("#alta");
    expect((await arbolDe(pago!))[0]).toMatch(/^link "Pagar" disabled focusable focused/);
  });

  it("un enlace cargando conserva el foco, y Enter ni lo sigue ni ejecuta lo que lleva", async () => {
    const heard = vi.fn();
    const link = (loading: boolean) => (
      <Button asChild loading={loading}>
        <a href="#pago" onClickCapture={heard} onClick={heard}>Pagar</a>
      </Button>
    );
    const { rerender } = render(link(false));
    await userEvent.tab();
    rerender(link(true));
    expect(screen.getByRole("link", { name: "Pagar" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(location.hash).toBe("");
    expect(heard).not.toHaveBeenCalled();

    rerender(link(false));
    await userEvent.keyboard("{Enter}");
    expect(location.hash).toBe("#pago");
    expect(heard).toHaveBeenCalledTimes(2);
  });
});

it.each(["xs", "sm", "md", "lg", "xl"] as const)("IconButton %s: cuadrado, y del alto de un Button", (size) => {
  const { container } = render(
    <>
      <Button size={size}>Guardar</Button>
      <IconButton size={size} aria-label="Información">i</IconButton>
      <IconButton size={size} aria-label="Favorito">★</IconButton>
      <IconButton size={size} aria-label="Buscar">
        <svg width="24" height="24" />
      </IconButton>
      {/* Ni se encoge ni se estira con lo que tiene al lado. */}
      <div style={{ display: "flex", width: 150 }}>
        <IconButton size={size} aria-label="Cerrar">×</IconButton>
        <p>Una frase larga, que ocupa varias líneas</p>
      </div>
      <div style={{ display: "grid" }}>
        <IconButton size={size} aria-label="Borrar">×</IconButton>
      </div>
    </>,
  );
  const alto = screen.getByRole("button", { name: "Guardar" }).offsetHeight;
  const medidas = [...container.querySelectorAll<HTMLElement>(".ig-btn-icon")].map((el) => [el.offsetWidth, el.offsetHeight]);
  expect(medidas).toEqual(Array(5).fill([alto, alto]));
});

it.each([
  ["sm", 32],
  ["md", 39],
  ["lg", 50],
] as const)("talla %s: un botón mide de alto lo que un campo, %i px", (size, alto) => {
  const { container } = render(
    <div style={{ display: "flex", alignItems: "flex-start" }}>
      <Button size={size}>Buscar</Button>
      <Button size={size} asChild>
        <a href="#buscar">Buscar</a>
      </Button>
      <IconButton size={size} aria-label="Buscar">⌕</IconButton>
      <Input size={size} aria-label="Nombre" />
      <NativeSelect size={size} aria-label="País" />
      {/* Los que abren un diálogo o un menú solo tienen esa talla. */}
      {size === "md" && (
        <>
          <Dialog>
            <DialogTrigger>Abrir</DialogTrigger>
          </Dialog>
          <Menu>
            <MenuTrigger>Abrir</MenuTrigger>
          </Menu>
        </>
      )}
    </div>,
  );
  const partes = [...container.firstElementChild!.children];
  expect(partes.map((el) => el.getBoundingClientRect().height)).toEqual(partes.map(() => alto));
});

it.each(["dark", "light"])("tema %s: un botón neutro se lee a 7:1 en todos los fondos, también al pasar por encima", async (tema) => {
  document.documentElement.dataset["theme"] = tema;
  render(
    <>
      <style>{"* { transition: none !important }"}</style>
      {["base", "surface", "sunken", "elevated", "muted"].map((fondo) => (
        <div key={fondo} style={{ backgroundColor: `var(--ig-bg-${fondo})` }}>
          {(["solid", "outline", "ghost"] as const).map((appearance) => (
            <Button key={appearance} variant="neutral" appearance={appearance}>
              {`${appearance} ${fondo}`}
            </Button>
          ))}
        </div>
      ))}
    </>,
  );
  const buttons = screen.getAllByRole("button");
  expect(buttons).toHaveLength(15);
  for (const button of buttons) {
    const relleno = getComputedStyle(button).backgroundColor;
    expect.soft(contrasteDelTexto(button), button.textContent).toBeGreaterThanOrEqual(7);
    await userEvent.hover(button);
    expect.soft(getComputedStyle(button).backgroundColor, button.textContent).not.toBe(relleno);
    expect.soft(contrasteDelTexto(button), `${button.textContent}, encima`).toBeGreaterThanOrEqual(7);
  }
});

it("un botón con aspecto de enlace no lleva relleno en ninguna talla, y mide 24 px o más", () => {
  render(
    <>
      {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <Button key={size} appearance="link" size={size}>
          {size}
        </Button>
      ))}
    </>,
  );
  for (const button of screen.getAllByRole("button")) {
    const texto = document.createRange();
    texto.selectNodeContents(button);
    expect.soft(button.getBoundingClientRect().width, button.textContent).toBeCloseTo(texto.getBoundingClientRect().width);
    expect.soft(button.offsetHeight, button.textContent).toBeGreaterThanOrEqual(24);
  }
});

it("un texto que no cabe se parte sin salirse, y un botón corto se queda en una línea", () => {
  const largo = "Guardar los cambios y volver al listado de entradas";
  render(
    <div style={{ width: 288 }}>
      <Button>{largo}</Button>
      <Button block>{largo}</Button>
      <Button>informe_trimestral_de_ventas_version_definitiva.pdf</Button>
      <div style={{ display: "flex" }}>
        <Button block>Guardar los cambios del formulario</Button>
        <Button block>Volver</Button>
      </div>
      <div style={{ display: "flex" }}>
        <p>Un título que ocupa más de una línea</p>
        <Button style={{ alignSelf: "start" }}>Nueva entrada</Button>
      </div>
      <table>
        <tbody>
          <tr>
            <td>Una descripción que ocupa más de una línea</td>
            <td><Button>Ver el detalle</Button></td>
          </tr>
        </tbody>
      </table>
    </div>,
  );
  // Cuántas líneas ocupa depende de lo ancha que sea la letra del equipo: solo se mira si se parte.
  const partidos = screen.getAllByRole("button").map((button) => {
    const texto = document.createRange();
    texto.selectNodeContents(button);
    const dentro = texto.getBoundingClientRect();
    const caja = button.getBoundingClientRect();
    expect.soft(dentro.left, button.textContent).toBeGreaterThanOrEqual(caja.left);
    expect.soft(dentro.right, button.textContent).toBeLessThanOrEqual(caja.right);
    expect.soft(caja.right, button.textContent).toBeLessThanOrEqual(button.closest("div")!.getBoundingClientRect().right);
    return Math.round(dentro.height / 21) > 1;
  });
  expect(partidos).toEqual([true, true, true, true, false, false, false]);
});
