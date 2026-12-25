import { describe, it, expect, vi } from "vitest";
import { createRef, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pagination } from "./Pagination";

describe("Pagination", () => {
  it("renderiza nav con aria-label y todas las páginas si total <= 7", () => {
    render(
      <Pagination page={3} totalPages={5} onPageChange={() => undefined} />,
    );
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeInTheDocument();
    [1, 2, 3, 4, 5].forEach((n) => {
      expect(
        screen.getByRole("button", { name: `Página ${String(n)}` }),
      ).toBeInTheDocument();
    });
  });

  it("marca la página activa con aria-current y clase activa", () => {
    render(
      <Pagination page={2} totalPages={5} onPageChange={() => undefined} />,
    );
    const active = screen.getByRole("button", { name: "Página 2" });
    expect(active).toHaveAttribute("aria-current", "page");
    expect(active).toHaveClass("ig-pagination-item-active");
  });

  it("dispara onPageChange al pulsar otra página", async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(<Pagination page={1} totalPages={5} onPageChange={fn} />);
    await user.click(screen.getByRole("button", { name: "Página 3" }));
    expect(fn).toHaveBeenCalledWith(3);
  });

  it("anterior deshabilitado en página 1, siguiente en última", () => {
    const { rerender } = render(
      <Pagination page={1} totalPages={3} onPageChange={() => undefined} />,
    );
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeEnabled();

    rerender(
      <Pagination page={3} totalPages={3} onPageChange={() => undefined} />,
    );
    expect(screen.getByRole("button", { name: "Anterior" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled();
  });

  /** Lo que hay entre «Anterior» y «Siguiente». */
  const huecos = () => [...screen.getByRole("navigation").children].slice(1, -1).map((el) => el.textContent);

  it.each([
    [1, "1 2 3 4 5 … 10"],
    [4, "1 2 3 4 5 … 10"],
    [5, "1 … 4 5 6 … 10"],
    [6, "1 … 5 6 7 … 10"],
    [7, "1 … 6 7 8 9 10"],
    [10, "1 … 6 7 8 9 10"],
  ])("en la página %i de 10 se ve: %s", (page, vistas) => {
    render(<Pagination page={page} totalPages={10} onPageChange={() => undefined} />);
    expect(huecos().join(" ")).toBe(vistas);
    for (const elipsis of screen.getAllByText("…")) {
      expect(elipsis).toHaveAttribute("aria-hidden", "true");
    }
  });

  it.each([0, 1, 2, 3])("con siblingCount={%i}, los huecos no cambian de número y ninguna elipsis tapa una sola página", (siblingCount) => {
    const slots = siblingCount * 2 + 5;
    for (const totalPages of [slots, slots + 1, slots + 4]) {
      for (let page = 1; page <= totalPages; page++) {
        const { unmount } = render(
          <Pagination page={page} totalPages={totalPages} siblingCount={siblingCount} onPageChange={() => undefined} />,
        );
        const vistos = huecos();
        expect(vistos).toHaveLength(slots);
        vistos.forEach((texto, i) => {
          if (texto === "…") expect(Number(vistos[i + 1]) - Number(vistos[i - 1])).toBeGreaterThan(2);
        });
        unmount();
      }
    }
  });

  it("aplica variant", () => {
    render(
      <Pagination
        page={1}
        totalPages={3}
        onPageChange={() => undefined}
        variant="brand"
        data-testid="p"
      />,
    );
    expect(screen.getByTestId("p")).toHaveClass("ig-tone-brand");
  });

  it("forwarda ref", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Pagination
        ref={ref}
        page={1}
        totalPages={3}
        onPageChange={() => undefined}
      />,
    );
    expect(ref.current?.tagName).toBe("NAV");
  });

  it("prevLabel y nextLabel se ven y se oyen; con prevIcon y nextIcon, solo se oyen", () => {
    const extremos = () => {
      const botones = screen.getAllByRole("button");
      return [botones[0], botones.at(-1)].map((b) => [b?.textContent, b?.getAttribute("aria-label")]);
    };
    const { rerender } = render(<Pagination totalPages={3} prevLabel="Previous" nextLabel="Next" />);
    expect(extremos()).toEqual([
      ["Previous", "Previous"],
      ["Next", "Next"],
    ]);
    rerender(<Pagination totalPages={3} prevIcon="‹" nextIcon={<i>›</i>} />);
    expect(extremos()).toEqual([
      ["‹", "Anterior"],
      ["›", "Siguiente"],
    ]);
    // Un icono con condición: `prevIcon={compacto && <Flecha />}`.
    rerender(<Pagination totalPages={3} prevIcon={false} nextIcon="" />);
    expect(extremos()).toEqual([
      ["Anterior", "Anterior"],
      ["Siguiente", "Siguiente"],
    ]);
  });
});

describe("Pagination — clamp de inputs fuera de rango", () => {
  it("clamp page > totalPages al máximo", () => {
    render(
      <Pagination page={99} totalPages={5} onPageChange={() => {}} />,
    );
    expect(
      screen.getByRole("button", { name: "Página 5" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("clamp page < 1 al mínimo", () => {
    render(
      <Pagination page={-3} totalPages={5} onPageChange={() => {}} />,
    );
    expect(
      screen.getByRole("button", { name: "Página 1" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("clamp totalPages < 1 no crashea y renderiza al menos una página", () => {
    render(
      <Pagination page={1} totalPages={0} onPageChange={() => {}} />,
    );
    expect(
      screen.getByRole("button", { name: "Página 1" }),
    ).toBeInTheDocument();
  });

  it("con cero páginas no avisa: la lista está vacía o aún no ha llegado", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { rerender } = render(<Pagination page={3} totalPages={0} onPageChange={() => undefined} />);
    expect(warn).not.toHaveBeenCalled();
    rerender(<Pagination page={3} totalPages={2} onPageChange={() => undefined} />);
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      "[reactigoded] <Pagination page=3 totalPages=2> no puede ser: se ve la página 2 de 2.",
    );
    warn.mockRestore();
  });

  it("clamp NaN cae a defaults (1, 1)", () => {
    render(
      <Pagination
        page={Number.NaN}
        totalPages={Number.NaN}
        onPageChange={() => {}}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Página 1" }),
    ).toHaveAttribute("aria-current", "page");
  });

  // Es lo que da `Math.ceil(total / porPagina)` con `porPagina` a 0.
  it("totalPages infinito: una sola página, y avisa", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Pagination totalPages={Infinity} />);
    expect(screen.getAllByRole("button", { name: /Página/ })).toHaveLength(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("se ve la página 1 de 1"));
    warn.mockRestore();
  });

  it("siblingCount negativo se clampa a 0", () => {
    render(
      <Pagination
        page={5}
        totalPages={10}
        siblingCount={-3}
        onPageChange={() => {}}
      />,
    );
    // Sin siblings: 1, …, 5, …, 10 (al menos primera, current y última).
    expect(
      screen.getByRole("button", { name: "Página 1" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Página 5" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Página 10" }),
    ).toBeInTheDocument();
  });

  it("anterior/siguiente usan safeCurrent (no el page crudo)", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={99}
        totalPages={5}
        onPageChange={onPageChange}
      />,
    );
    // page clamped a 5; anterior debe ir a 4, no a 98.
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it("uncontrolled: arranca en defaultPage y avanza con click", async () => {
    const user = userEvent.setup();
    render(<Pagination totalPages={5} defaultPage={2} />);
    expect(
      screen.getByRole("button", { name: "Página 2" }),
    ).toHaveAttribute("aria-current", "page");

    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(
      screen.getByRole("button", { name: "Página 3" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("uncontrolled: defaultPage por defecto es 1", () => {
    render(<Pagination totalPages={5} />);
    expect(
      screen.getByRole("button", { name: "Página 1" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("uncontrolled: onPageChange (opcional) recibe el nuevo page como side-effect", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination
        totalPages={5}
        defaultPage={1}
        onPageChange={onPageChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    // Y el state interno avanzó solo (no hace falta rerender):
    expect(
      screen.getByRole("button", { name: "Página 2" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("controlled: setPage interno NO actualiza el visible si el consumer no rerendera", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={2}
        totalPages={5}
        onPageChange={onPageChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(onPageChange).toHaveBeenCalledWith(3);
    // page sigue siendo 2 hasta que el consumer rerendere
    expect(
      screen.getByRole("button", { name: "Página 2" }),
    ).toHaveAttribute("aria-current", "page");
  });
});

describe("Pagination: sin controlar, si cambia totalPages", () => {
  // En uncontrolled, si totalPages baja por debajo del page interno
  // el componente debe sincronizar el state al clamped current,
  // y NO debe disparar onPageChange (sync silencioso). Cuando totalPages
  // sube de nuevo, NO debe "saltar" al valor viejo (3 ≠ 5).
  it("sincroniza state interno cuando totalPages baja por debajo del current", () => {
    const { rerender } = render(<Pagination totalPages={10} defaultPage={5} />);
    expect(
      screen.getByRole("button", { name: "Página 5" }),
    ).toHaveAttribute("aria-current", "page");

    rerender(<Pagination totalPages={3} defaultPage={5} />);
    expect(
      screen.getByRole("button", { name: "Página 3" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("NO vuelve al valor viejo cuando totalPages sube de nuevo", () => {
    const { rerender } = render(<Pagination totalPages={10} defaultPage={5} />);
    rerender(<Pagination totalPages={3} defaultPage={5} />);
    rerender(<Pagination totalPages={10} defaultPage={5} />);
    // El state interno es 3 (clamped), NO 5. Hasta que el usuario
    // o un setPage explícito lo mueva, se queda donde estaba.
    expect(
      screen.getByRole("button", { name: "Página 3" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("NO llama a onPageChange durante el silent sync", () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <Pagination totalPages={10} defaultPage={5} onPageChange={onPageChange} />,
    );
    rerender(
      <Pagination totalPages={3} defaultPage={5} onPageChange={onPageChange} />,
    );
    expect(onPageChange).not.toHaveBeenCalled();
  });

  describe("getPageLabel", () => {
    it("por defecto, «Página N»", () => {
      render(<Pagination totalPages={3} defaultPage={1} />);
      expect(
        screen.getByRole("button", { name: "Página 1" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Página 2" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Página 3" }),
      ).toBeInTheDocument();
    });

    it("con el tuyo, cambian todas", () => {
      render(
        <Pagination
          totalPages={3}
          defaultPage={1}
          getPageLabel={(p) => `Page ${String(p)}`}
        />,
      );
      expect(
        screen.getByRole("button", { name: "Page 1" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Page 2" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Page 3" }),
      ).toBeInTheDocument();
      // Default ES NO aparece.
      expect(
        screen.queryByRole("button", { name: "Página 1" }),
      ).not.toBeInTheDocument();
    });
  });
});

// Que el foco no se pierda al pulsar, con teclado y puntero reales, está en
// `Pagination.trusted.test.tsx`: happy-dom lo deja en el botón deshabilitado.
describe("Pagination — foco cuando se deshabilita «Anterior» o «Siguiente»", () => {
  const boton = (name: string) => screen.getByRole("button", { name });

  it("controlled: pasa a la página actual cuando llega, aunque sea más tarde", () => {
    const { rerender } = render(
      <Pagination page={2} totalPages={3} onPageChange={() => undefined} />,
    );
    boton("Siguiente").focus();
    fireEvent.click(boton("Siguiente"));
    expect(boton("Siguiente")).toHaveFocus();
    rerender(
      <Pagination page={3} totalPages={3} onPageChange={() => undefined} />,
    );
    expect(boton("Página 3")).toHaveFocus();
  });

  it("no lo mueve si lo tiene otro elemento", () => {
    function Harness() {
      const [page, setPage] = useState(1);
      return (
        <>
          <button
            onClick={() => {
              setPage(3);
            }}
          >
            ir al final
          </button>
          <Pagination page={page} totalPages={3} onPageChange={setPage} />
        </>
      );
    }
    render(<Harness />);
    boton("ir al final").focus();
    fireEvent.click(boton("ir al final"));
    expect(boton("Siguiente")).toBeDisabled();
    expect(boton("ir al final")).toHaveFocus();
  });

  it("no lo mueve de «Siguiente» si el que se deshabilita es «Anterior»", () => {
    const { rerender } = render(
      <Pagination page={2} totalPages={3} onPageChange={() => undefined} />,
    );
    boton("Siguiente").focus();
    rerender(
      <Pagination page={1} totalPages={3} onPageChange={() => undefined} />,
    );
    expect(boton("Anterior")).toBeDisabled();
    expect(boton("Siguiente")).toHaveFocus();
  });
});

describe("Pagination: defaultPage fuera de rango", () => {
  it("se queda en la última, también cuando totalPages sube después", () => {
    function Harness() {
      const [total, setTotal] = useState(3);
      return (
        <>
          <button
            data-testid="bump"
            onClick={() => {
              setTotal(15);
            }}
          >
            bump
          </button>
          <Pagination
            defaultPage={10}
            totalPages={total}
            onPageChange={vi.fn()}
          />
        </>
      );
    }
    const { container } = render(<Harness />);
    // Render inicial: clampado a totalPages=3.
    const current1 = container.querySelector('[aria-current="page"]');
    expect(current1?.textContent).toBe("3");
    fireEvent.click(screen.getByTestId("bump"));
    const current2 = container.querySelector('[aria-current="page"]');
    expect(current2?.textContent).toBe("3");
  });
});
