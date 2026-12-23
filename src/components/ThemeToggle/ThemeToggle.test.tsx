import { Profiler, StrictMode, useEffect, type ReactElement } from "react";
import { afterAll, afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { useTheme, type Theme } from "@/hooks/useTheme";
import { ThemeToggle } from "./index";

// Para happy-dom el sistema es claro. Que lo siga en vivo se prueba en
// `ThemeToggle.trusted.test.tsx`.
const html = document.documentElement;
const interruptor = () => screen.getByRole<HTMLInputElement>("switch");
const guardado = (clave = "theme") => window.localStorage.getItem(clave);

function limpiarTema(): void {
  window.localStorage.clear();
  html.removeAttribute("data-theme");
}
beforeEach(limpiarTema);
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(limpiarTema);

/** Hace `cambio` y deja que `MutationObserver` lo entregue, todo en un `act`. */
async function trasUn(cambio: () => void): Promise<void> {
  await act(async () => {
    cambio();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/** Cambia el tema con `useTheme`, como cualquier otro componente de la app. */
async function cambiarConUseTheme(tema: Theme): Promise<void> {
  const { result, unmount } = renderHook(() => useTheme());
  await trasUn(() => {
    result.current.setTheme(tema);
  });
  unmount();
}

/** Lo que se ve desde aquí cuando otra pestaña guarda un tema (o lo borra). */
async function cambiarEnOtraPestana(tema: Theme | null): Promise<void> {
  if (tema) window.localStorage.setItem("theme", tema);
  else window.localStorage.removeItem("theme");
  await trasUn(() => {
    window.dispatchEvent(
      new StorageEvent("storage", { key: "theme", newValue: tema }),
    );
  });
}

/** El interruptor, la página y, si se guarda, lo guardado dicen `tema`. */
function esperarTema(tema: Theme, enStorage: string | null = tema): void {
  for (const sw of screen.getAllByRole("switch")) {
    expect(sw).toHaveProperty("checked", tema === "dark");
  }
  expect(html).toHaveAttribute("data-theme", tema);
  expect(guardado()).toBe(enStorage);
}

describe("ThemeToggle — mientras nadie elige", () => {
  it.each([
    ["", undefined],
    [" (StrictMode)", StrictMode],
  ])("enseña el tema del sistema, y no pone ni guarda nada%s", async (_, wrapper) => {
    render(
      <>
        <ThemeToggle />
        <ThemeToggle />
      </>,
      wrapper ? { wrapper } : {},
    );
    await trasUn(() => {});
    for (const sw of screen.getAllByRole("switch")) expect(sw).not.toBeChecked();
    expect(html).not.toHaveAttribute("data-theme");
    expect(guardado()).toBeNull();
  });

  it.each<{ caso: string; attr?: string; storage?: string; tema: Theme }>([
    { caso: "sin nada más", tema: "dark" },
    { caso: "con algo que no es un tema", attr: "system", storage: "system", tema: "dark" },
    { caso: "con otro `data-theme`", attr: "light", tema: "light" },
    { caso: "con otro guardado", attr: "dark", storage: "light", tema: "light" },
  ])("`defaultTheme` $caso: sale $tema, y lo guardado no cambia", async ({ attr, storage, tema }) => {
    if (attr) html.setAttribute("data-theme", attr);
    if (storage) window.localStorage.setItem("theme", storage);
    render(<ThemeToggle defaultTheme="dark" />);
    await trasUn(() => {});
    esperarTema(tema, storage ?? null);
  });

  it("un `defaultTheme` tampoco lo guarda otro interruptor que ya estuviera", async () => {
    render(<ThemeToggle />);
    render(<ThemeToggle defaultTheme="dark" />);
    await trasUn(() => {});
    esperarTema("dark", null);
  });

  it("no reescribe un `data-theme` que ya está bien", async () => {
    html.setAttribute("data-theme", "dark");
    const avisos = vi.fn();
    const observer = new MutationObserver(avisos);
    observer.observe(html, { attributes: true });
    render(<ThemeToggle />);
    await trasUn(() => {});
    observer.disconnect();
    expect(avisos).not.toHaveBeenCalled();
  });

  it("en el servidor, sin `document`, pinta `defaultTheme` o `dark`", () => {
    vi.stubGlobal("document", undefined);
    expect(renderToString(<ThemeToggle />)).toContain(' checked=""');
    expect(renderToString(<ThemeToggle defaultTheme="light" />)).not.toContain(" checked");
  });
});

describe("ThemeToggle — al usarlo", () => {
  it("cambia la página, lo guarda y avisa una vez", async () => {
    const user = userEvent.setup();
    const onThemeChange = vi.fn();
    render(<ThemeToggle onThemeChange={onThemeChange} />);
    await user.click(interruptor());
    esperarTema("dark");
    expect(onThemeChange).toHaveBeenCalledExactlyOnceWith("dark");
  });

  it("se llama como lo que se ve, encendido y apagado; con un icono, lo que diga `aria-label`", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ThemeToggle />);
    expect(interruptor()).toHaveAccessibleName("Tema oscuro");
    await user.click(screen.getByText("Tema oscuro"));
    expect(interruptor()).toBeChecked();
    expect(interruptor()).toHaveAccessibleName("Tema oscuro");
    rerender(<ThemeToggle>Modo noche</ThemeToggle>);
    expect(interruptor()).toHaveAccessibleName("Modo noche");
    rerender(
      <ThemeToggle aria-label="Tema oscuro">
        <svg aria-hidden="true" />
      </ThemeToggle>,
    );
    expect(interruptor()).toHaveAccessibleName("Tema oscuro");
  });

  it("lo guarda en `storageKey`; con `null`, en ningún sitio", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ThemeToggle storageKey="ig:theme" />);
    await user.click(interruptor());
    expect(guardado("ig:theme")).toBe("dark");
    rerender(<ThemeToggle storageKey={null} />);
    await user.click(interruptor());
    expect(guardado("ig:theme")).toBe("dark");
    esperarTema("light", null);
  });

  it("controlado solo avisa: ni cambia la página ni toca lo guardado", async () => {
    const user = userEvent.setup();
    const onThemeChange = vi.fn();
    // `"system"` es lo que guarda next-themes, con la misma clave.
    window.localStorage.setItem("theme", "system");
    render(<ThemeToggle theme="dark" onThemeChange={onThemeChange} />);
    await user.click(interruptor());
    expect(onThemeChange).toHaveBeenCalledExactlyOnceWith("light");
    expect(interruptor()).toBeChecked();
    expect(html).not.toHaveAttribute("data-theme");
    expect(guardado()).toBe("system");
  });
});

// El tema guardado decide al arrancar la página; después, el último que
// escriba, sea quien sea.
describe.each([
  { modo: "con storageKey", props: {}, seGuarda: true },
  { modo: "con storageKey={null}", props: { storageKey: null }, seGuarda: false },
])("ThemeToggle — manda el último cambio ($modo)", ({ props, seGuarda }) => {
  const esperar = (tema: Theme) => {
    esperarTema(tema, seGuarda ? tema : null);
  };

  it("sigue a useTheme y a quien escriba el atributo, y no llama a onThemeChange", async () => {
    const onThemeChange = vi.fn();
    render(<ThemeToggle {...props} onThemeChange={onThemeChange} />);
    // El que ya se veía, el del sistema: elegirlo también cuenta.
    await cambiarConUseTheme("light");
    esperar("light");
    await cambiarConUseTheme("dark");
    esperar("dark");
    await trasUn(() => {
      html.dataset["theme"] = "light";
    });
    esperar("light");
    expect(onThemeChange).not.toHaveBeenCalled();
  });

  it("sigue a useTheme también después de un clic, y al clic después de useTheme", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle {...props} />);
    await user.click(interruptor());
    esperar("dark");
    await cambiarConUseTheme("light");
    esperar("light");
    await user.click(interruptor());
    esperar("dark");
  });

  it("sin `data-theme`, o con algo que no es un tema, vuelve al del sistema", async () => {
    render(<ThemeToggle {...props} defaultTheme="dark" />);
    for (const quitar of [
      () => {
        html.removeAttribute("data-theme");
      },
      () => {
        html.setAttribute("data-theme", "system");
      },
    ]) {
      await cambiarConUseTheme("dark");
      esperar("dark");
      await trasUn(quitar);
      expect(interruptor()).not.toBeChecked();
      // Lo guardado no se toca: puede ser una navegación que cambia `<html>`.
      expect(guardado()).toBe(seGuarda ? "dark" : null);
    }
  });

  it("dos a la vez siguen los dos al clic en uno y a useTheme", async () => {
    const user = userEvent.setup();
    render(
      <>
        <ThemeToggle {...props} />
        <ThemeToggle {...props} />
      </>,
    );
    await user.click(screen.getAllByRole("switch")[0]!);
    esperar("dark");
    await user.click(screen.getAllByRole("switch")[1]!);
    esperar("light");
    await cambiarConUseTheme("dark");
    esperar("dark");
  });

  // Un tema puesto en un efecto de montaje.
  function Preferencia({ tema }: { tema: Theme }) {
    const { setTheme } = useTheme();
    useEffect(() => {
      setTheme(tema);
    }, [tema, setTheme]);
    return null;
  }
  const preferencia = <Preferencia key="preferencia" tema="light" />;
  const suelto = <ThemeToggle key="interruptor" {...props} />;

  it.each<[string, ReactElement[]]>([
    ["antes que él", [preferencia, suelto]],
    ["después que él", [suelto, preferencia]],
  ])("un setTheme en un efecto de montaje, montado %s", async (_, hijos) => {
    for (const envoltorio of [undefined, StrictMode]) {
      limpiarTema();
      if (seGuarda) window.localStorage.setItem("theme", "dark");
      const { unmount } = render(<>{hijos}</>, {
        ...(envoltorio ? { wrapper: envoltorio } : {}),
      });
      await trasUn(() => {});
      esperar("light");
      unmount();
    }
  });
});

describe("ThemeToggle — lo guardado y lo que cambia con el interruptor desmontado", () => {
  /** Monta un interruptor y devuelve los temas que ha llegado a pintar. */
  function montar() {
    const pintados = new Set<Theme>();
    const { unmount } = render(
      <Profiler
        id="tema"
        onRender={() => {
          pintados.add(interruptor().checked ? "dark" : "light");
        }}
      >
        <ThemeToggle />
      </Profiler>,
    );
    return { pintados: [...pintados], unmount };
  }

  it("arranca con lo guardado, sin pintar antes otro tema", () => {
    window.localStorage.setItem("theme", "dark");
    expect(montar().pintados).toEqual(["dark"]);
    esperarTema("dark");
  });

  it("sigue a otra pestaña, también después de un clic", async () => {
    const user = userEvent.setup();
    const onThemeChange = vi.fn();
    render(<ThemeToggle onThemeChange={onThemeChange} />);
    await user.click(interruptor());
    onThemeChange.mockClear();
    await cambiarEnOtraPestana("light");
    esperarTema("light");
    await cambiarEnOtraPestana("dark");
    esperarTema("dark");
    expect(onThemeChange).not.toHaveBeenCalled();
  });

  it("de otra pestaña vale lo que hay guardado, no lo que traiga un aviso atrasado", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem("theme", "dark");
    render(<ThemeToggle />);
    await user.click(interruptor());
    await trasUn(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "theme", newValue: "dark" }));
    });
    esperarTema("light");
  });

  it("si otra pestaña borra lo guardado, no cambia nada", async () => {
    window.localStorage.setItem("theme", "dark");
    render(<ThemeToggle />);
    await cambiarEnOtraPestana(null);
    esperarTema("dark", null);
    // `localStorage.clear()` llega sin clave.
    await trasUn(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    esperarTema("dark", null);
  });

  it("al montarse después de un cambio de useTheme, ni voltea la página ni pinta el tema guardado", async () => {
    window.localStorage.setItem("theme", "dark");
    await cambiarConUseTheme("light");
    const primero = montar();
    esperarTema("light");
    expect(primero.pintados).toEqual(["light"]);
    primero.unmount();
    await cambiarConUseTheme("dark");
    expect(montar().pintados).toEqual(["dark"]);
    esperarTema("dark");
  });

  it("si el último cambio es de otra pestaña, al volver a montarse gana lo guardado", async () => {
    const { unmount } = montar();
    // Guardado por el interruptor: deja de estar pendiente, aunque el tema de
    // `useTheme` sea el que ya había.
    await cambiarConUseTheme("light");
    await cambiarConUseTheme("light");
    unmount();
    await cambiarEnOtraPestana("dark");
    expect(html).toHaveAttribute("data-theme", "light");
    montar();
    esperarTema("dark");
  });

  it("si no se puede guardar, el tema no se pierde en el render siguiente ni al volver a montarse", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("localStorage", {
      getItem: () => "dark",
      setItem: () => {
        throw new DOMException("sin espacio", "QuotaExceededError");
      },
    });
    // Un cambio de `useTheme`…
    const { rerender, unmount } = render(<ThemeToggle />);
    await cambiarConUseTheme("light");
    rerender(<ThemeToggle />);
    esperarTema("light", "dark");
    unmount();
    const segundo = montar();
    esperarTema("light", "dark");
    // …y uno del propio interruptor.
    await user.click(interruptor());
    await user.click(interruptor());
    segundo.unmount();
    montar();
    esperarTema("light", "dark");
  });

  it("controlado: decide el padre, no useTheme ni otra pestaña", async () => {
    const onThemeChange = vi.fn();
    render(<ThemeToggle theme="dark" onThemeChange={onThemeChange} />);
    await cambiarConUseTheme("light");
    expect(guardado()).toBeNull();
    await cambiarEnOtraPestana("light");
    expect(interruptor()).toBeChecked();
    expect(onThemeChange).not.toHaveBeenCalled();
  });

  it("al cambiar storageKey gana lo guardado en la clave nueva; si no hay nada, sigue el tema que había", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem("ana", "light");
    const { rerender } = render(<ThemeToggle />);
    await user.click(interruptor());
    rerender(<ThemeToggle storageKey="luis" />);
    expect(interruptor()).toBeChecked();
    expect(guardado("luis")).toBeNull();
    rerender(<ThemeToggle storageKey="ana" />);
    expect(interruptor()).not.toBeChecked();
    expect(guardado("ana")).toBe("light");
  });
});
