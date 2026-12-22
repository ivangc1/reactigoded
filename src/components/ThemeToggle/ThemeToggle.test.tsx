import { StrictMode, useEffect, type ReactElement } from "react";
import { afterAll, afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, renderHook, screen, act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { useTheme, type Theme } from "@/hooks/useTheme";
import { ThemeToggle } from "./index";

describe("ThemeToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  afterAll(() => {
    // Se limpia UNA vez, con todo desmontado. Hacerlo en afterEach tocaba
    // el atributo con el componente aún montado —el cleanup de RTL corre en
    // su propio hook y no está garantizado que vaya antes—, y ThemeToggle lo
    // observa: recibía una notificación legítima fuera de act().
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-mode");
  });

  it("renderiza por defecto en dark y muestra label 'Dark' (dark-first desde 1.0.0-beta.3)", () => {
    render(<ThemeToggle />);
    expect(screen.getByRole("switch")).toBeChecked();
    expect(screen.getByText("Dark")).toBeInTheDocument();
  });

  it("uncontrolled: click actualiza UI vía override React, no vía StorageEvent (regresión beta.20 derive)", async () => {
    // Anti-regresión del bug del intento 1: si setDerivedValue fuese
    // writeStoredTheme (escritura directa a localStorage), el
    // useSyncExternalStore NO notificaría same-tab y el state React no
    // cambiaría, dejando el switch checked tras el toggle.
    // setDerivedValue debe actualizar una fuente React local (override).
    const user = userEvent.setup();
    render(<ThemeToggle defaultTheme="dark" />);
    const sw = screen.getByRole("switch");
    expect(sw).toBeChecked();
    await user.click(sw);
    expect(sw).not.toBeChecked();
    expect(window.localStorage.getItem("theme")).toBe("light");
  });

  it("hidrata desde localStorage si hay valor guardado (dark)", () => {
    window.localStorage.setItem("theme", "dark");
    render(<ThemeToggle />);
    expect(screen.getByRole("switch")).toBeChecked();
    expect(screen.getByText("Dark")).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("storage='light' GANA al default dark-first (regression beta.4)", () => {
    // Caso crítico: el DS arranca dark por defecto desde 1.0.0-beta.3, pero
    // si el usuario YA persistió 'light' en una sesión previa, ese valor
    // debe ganar al default. Sin esto, el default pisaría su preferencia.
    window.localStorage.setItem("theme", "light");
    render(<ThemeToggle />);
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(screen.getByText("Light")).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    // El effect aplica current="light" al storage, NO sobrescribe a dark.
    expect(window.localStorage.getItem("theme")).toBe("light");
  });

  it("toggle desde dark→light aplica data-theme y persiste en localStorage", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.click(screen.getByRole("switch"));
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(window.localStorage.getItem("theme")).toBe("light");
  });

  it("respeta defaultTheme cuando no hay nada en storage", () => {
    render(<ThemeToggle defaultTheme="dark" />);
    expect(screen.getByRole("switch")).toBeChecked();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("modo controlado: respeta theme y dispara onThemeChange", async () => {
    const user = userEvent.setup();
    const onThemeChange = vi.fn();
    render(<ThemeToggle theme="dark" onThemeChange={onThemeChange} />);
    expect(screen.getByRole("switch")).toBeChecked();
    await user.click(screen.getByRole("switch"));
    expect(onThemeChange).toHaveBeenCalledWith("light");
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("storageKey={null} no persiste en localStorage", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle storageKey={null} />);
    await user.click(screen.getByRole("switch"));
    expect(window.localStorage.getItem("theme")).toBeNull();
  });

  it("attribute={null} no aplica nada al <html>", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle attribute={null} />);
    await user.click(screen.getByRole("switch"));
    expect(document.documentElement).not.toHaveAttribute("data-theme");
  });

  it("attribute custom usa el atributo indicado", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle attribute="data-mode" />);
    // Default dark; primer click → light.
    await user.click(screen.getByRole("switch"));
    expect(document.documentElement).toHaveAttribute("data-mode", "light");
  });

  it("label custom como función recibe el tema actual", async () => {
    const user = userEvent.setup();
    const label = (t: "light" | "dark") => (t === "dark" ? "🌙" : "☀️");
    render(<ThemeToggle label={label} />);
    // Default dark.
    expect(screen.getByText("🌙")).toBeInTheDocument();
    await user.click(screen.getByRole("switch"));
    expect(screen.getByText("☀️")).toBeInTheDocument();
  });

  it("aria-label por defecto en español", () => {
    render(<ThemeToggle />);
    expect(screen.getByRole("switch")).toHaveAttribute(
      "aria-label",
      "Cambiar entre tema claro y oscuro",
    );
  });

  it("ignora valor inválido en localStorage", () => {
    window.localStorage.setItem("theme", "neon");
    render(<ThemeToggle defaultTheme="light" />);
    // Storage inválido → cae a defaultTheme prop = light.
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("storageKey custom lee y escribe en otra clave", async () => {
    window.localStorage.setItem("ig:theme", "dark");
    const user = userEvent.setup();
    render(<ThemeToggle storageKey="ig:theme" />);
    expect(screen.getByRole("switch")).toBeChecked();
    await user.click(screen.getByRole("switch"));
    expect(window.localStorage.getItem("ig:theme")).toBe("light");
    expect(window.localStorage.getItem("theme")).toBeNull();
  });

  it("primer render sin storage previo arranca en dark (dark-first)", () => {
    render(<ThemeToggle />);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("aria-label se puede sobrescribir vía rest (regression beta.3)", () => {
    render(<ThemeToggle aria-label="Switch tema personalizado" />);
    expect(screen.getByRole("switch")).toHaveAttribute(
      "aria-label",
      "Switch tema personalizado",
    );
  });
});

describe("ThemeToggle — respects pre-set html[data-theme] on mount (B-08)", () => {
  // Bloque self-contained: cleanup propio (no hereda del describe anterior),
  // así pasa estable aunque cambie el orden de ejecución entre suites.
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-mode");
  });

  afterAll(() => {
    // Se limpia UNA vez, con todo desmontado. Hacerlo en afterEach tocaba
    // el atributo con el componente aún montado —el cleanup de RTL corre en
    // su propio hook y no está garantizado que vaya antes—, y ThemeToggle lo
    // observa: recibía una notificación legítima fuera de act().
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-mode");
  });

  it("conserva data-theme='light' pre-puesto cuando no hay storage ni override", () => {
    document.documentElement.setAttribute("data-theme", "light");
    render(<ThemeToggle />);
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("conserva data-theme='dark' pre-puesto cuando no hay storage ni override", () => {
    document.documentElement.setAttribute("data-theme", "dark");
    render(<ThemeToggle />);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("sin attr y sin storage usa defaultTheme='light'", () => {
    render(<ThemeToggle defaultTheme="light" />);
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("attribute={null} ignora data-theme pre-puesto y usa defaultTheme", () => {
    // Anti-regresión: si attribute=null el componente NO debe leer ni escribir
    // el atributo. defaultTheme='dark' debe ganar al data-theme='light' del DOM.
    document.documentElement.setAttribute("data-theme", "light");
    render(<ThemeToggle attribute={null} defaultTheme="dark" />);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("data-theme con valor inválido ('system') cae a defaultTheme", () => {
    // El derive solo acepta 'light' o 'dark'. Cualquier otra cosa
    // (e.g. 'system' inyectado por un anti-flash agresivo, '' vacío,
    // 'auto') debe ignorarse y caer a defaultTheme.
    document.documentElement.setAttribute("data-theme", "system");
    render(<ThemeToggle defaultTheme="light" />);
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  /**
   * Smoke SSR. Valida:
   * - ThemeToggle es importable desde react-dom/server.
   * - renderToString no lanza.
   * - El HTML emitido contiene role="switch".
   * - El HTML emitido NO incluye data-theme= (useEffect no corre en server).
   *
   * NO valida:
   * - El branch `typeof document === "undefined"` del derive (jsdom siempre
   *   tiene document; borrarlo rompe el runner). La defensa de ese branch es
   *   "by construction" en el comentario del código del derive. Pospuesto
   *   en docs/POST_RC1_BACKLOG.md como "ThemeToggle SSR test versión A".
   */
  it("SSR (renderToString) no falla y emite el switch con defaultTheme", () => {
    // eslint-disable-next-line testing-library/render-result-naming-convention -- this is renderToString from react-dom/server, not testing-library's render
    const html = renderToString(<ThemeToggle defaultTheme="light" />);
    expect(html).toContain('role="switch"');
    expect(html).not.toContain("data-theme=");
  });

  /**
   * SSR test versión A — valida explícitamente el branch
   * `typeof document === "undefined"` del derive borrando
   * `globalThis.document` con `vi.stubGlobal`. Resto de tests del
   * archivo no lo necesitan porque jsdom lo expone, pero este test
   * verifica que si un consumer SSR real renderea sin document
   * (Astro+Solid-style server runtime, p.ej.) el derive cae a
   * defaultTheme sin lanzar.
   *
   * Cleanup CRÍTICO con vi.unstubAllGlobals() — sin él, los tests
   * posteriores del archivo (y del archivo siguiente, si vitest
   * reordena) heredarían document=undefined y fallarían en cascada.
   *
   * Si este test no funciona (renderToString interno toca document
   * y falla con error distinto al esperado), la entrada del backlog
   * documenta el fallo y se revierte. Validar que el HTML emitido
   * contiene role="switch" — si está, el render llegó al final.
   */
  it("SSR sin document: derive cae a defaultTheme sin lanzar [B-08-followup]", () => {
    vi.stubGlobal("document", undefined);
    try {
      // eslint-disable-next-line testing-library/render-result-naming-convention -- this is renderToString from react-dom/server, not testing-library's render
      const html = renderToString(<ThemeToggle defaultTheme="light" />);
      // Si renderToString llega al final (no lanza) y el HTML contiene
      // el switch, el derive corrió con document=undefined sin
      // crashear. Esto valida el branch typeof document !== "undefined"
      // del derive (líneas con if (typeof document !== "undefined" &&
      // attribute) en ThemeToggle.tsx).
      expect(html).toContain('role="switch"');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

/**
 * Sincronización con escritores EXTERNOS de `<html data-theme>`.
 *
 * `useTheme` es API pública y escribe el atributo directamente. Sin
 * suscripción al DOM, ThemeToggle no se enteraba: medido, `<html>` pasaba a
 * `light` y el switch se quedaba con `aria-checked="true"`. Un `role="switch"`
 * cuyo estado programático no describe la realidad es fallo WCAG 4.1.2 — la
 * MISMA clase que SSR-01, alcanzable sin SSR y solo con API pública del DS.
 *
 * Este bloque defiende esa decisión: si alguien "simplifica" el subscribe a un
 * no-op, aquí salta.
 */
describe("ThemeToggle — sigue a escritores externos de data-theme", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  afterAll(() => {
    document.documentElement.removeAttribute("data-theme");
  });

  it("se sincroniza cuando otro código cambia html[data-theme]", async () => {
    document.documentElement.setAttribute("data-theme", "dark");
    render(<ThemeToggle storageKey={null} />);
    const sw = screen.getByRole("switch");
    expect(sw).toBeChecked();

    // Lo que hace `useTheme().setTheme("light")` desde cualquier punto de la
    // app: escribir el atributo y confiar en que quien lo observe se entere.
    await act(async () => {
      document.documentElement.setAttribute("data-theme", "light");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(sw).not.toBeChecked();
    expect(screen.getByText("Light")).toBeInTheDocument();
  });

  it("no reescribe el atributo cuando ya tiene el valor resuelto", async () => {
    // `setAttribute` encola un registro de mutación aunque el valor sea el
    // mismo (la spec no compara), así que reescribirlo despertaría a este
    // componente y a cualquier observer del consumer para nada.
    document.documentElement.setAttribute("data-theme", "dark");
    const mutaciones: (string | null)[] = [];
    const obs = new MutationObserver((records) => {
      for (const r of records) mutaciones.push(r.attributeName);
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    try {
      render(<ThemeToggle />);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(mutaciones).toEqual([]);
    } finally {
      obs.disconnect();
    }
  });

  it("sigue sincronizado si un tercero vuelve al último valor que el componente escribió", async () => {
    // Invariante, no mecanismo: pase lo que pase por dentro, el control tiene
    // que acabar describiendo lo que dice `<html>`.
    //
    //   1. montaje sin atributo → el componente escribe "dark"
    //   2. un tercero pone "light"                            → se propaga
    //   3. el tercero VUELVE a "dark"                         → debe propagarse
    //
    // El (3) es el que importa y viene del review de Codex: la marca que
    // ignoraba la escritura propia del componente no se consumía, así que ese
    // paso quedaba descartado por coincidir con ella — dejando el switch en
    // "light" con `<html data-theme="dark">` de forma ESTABLE, no transitoria.
    //
    // Está escrito como invariante y no como mecanismo: pase lo que pase por
    // dentro, el control tiene que acabar describiendo lo que dice `<html>`.
    render(<ThemeToggle storageKey={null} />);
    const sw = screen.getByRole("switch");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    // (1) el componente aplicó su default al DOM
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(sw).toBeChecked();

    // (2) escritor externo → light
    await act(async () => {
      document.documentElement.setAttribute("data-theme", "light");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(sw).not.toBeChecked();

    // (3) el mismo escritor vuelve a dark: es ajena, debe propagarse.
    await act(async () => {
      document.documentElement.setAttribute("data-theme", "dark");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(sw).toBeChecked();
    expect(screen.getByText("Dark")).toBeInTheDocument();
  });

  it("sigue sincronizado si un tercero escribe en el MISMO lote que la escritura propia", async () => {
    // Segunda variante del review de Codex, y la que no cerraba consumir esa
    // marca: `MutationObserver` entrega POR LOTES. Si un effect hermano escribe
    // en la misma tarea que la escritura de montaje, el callback se ejecuta UNA
    // sola vez para las dos mutaciones. Una marca comparada contra el registro
    // del lote se quedaría rancia y el cambio ajeno se perdería.
    //
    // Aquí ambas escrituras ocurren dentro del mismo `act`, sin ceder el hilo
    // entre ellas, que es lo que fuerza el lote único.
    render(<ThemeToggle storageKey={null} />);
    const sw = screen.getByRole("switch");

    await act(async () => {
      // El effect de montaje escribe "dark"; sin esperar a que se entregue esa
      // notificación, un tercero deja el atributo en "light".
      document.documentElement.setAttribute("data-theme", "light");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    // Gana el DOM vivo: el control describe "light".
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(sw).not.toBeChecked();
    expect(screen.getByText("Light")).toBeInTheDocument();
  });
});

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

function limpiarTema(): void {
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-mode");
}

/** El interruptor, la página y, si se guarda, lo guardado dicen `tema`. */
function esperarTema(tema: Theme, guardado: Theme | null = tema): void {
  for (const sw of screen.getAllByRole("switch")) {
    expect(sw).toHaveAttribute("aria-checked", String(tema === "dark"));
  }
  expect(document.documentElement).toHaveAttribute("data-theme", tema);
  expect(window.localStorage.getItem("theme")).toBe(guardado);
}

// El tema guardado decide al arrancar la página; después, el último que
// escriba, sea quien sea.
describe.each([
  { modo: "con storageKey", props: {}, seGuarda: true },
  { modo: "con storageKey={null}", props: { storageKey: null }, seGuarda: false },
])("ThemeToggle — manda el último cambio ($modo)", ({ props, seGuarda }) => {
  beforeEach(limpiarTema);
  afterAll(limpiarTema);

  const esperar = (tema: Theme) => {
    esperarTema(tema, seGuarda ? tema : null);
  };

  it("sigue a useTheme, y no llama a onThemeChange", async () => {
    const onThemeChange = vi.fn();
    render(<ThemeToggle {...props} onThemeChange={onThemeChange} />);
    await cambiarConUseTheme("light");
    esperar("light");
    await cambiarConUseTheme("dark");
    esperar("dark");
    expect(onThemeChange).not.toHaveBeenCalled();
  });

  it("sigue a useTheme también después de un clic, y al clic después de useTheme", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle {...props} />);
    await user.click(screen.getByRole("switch"));
    esperar("light");
    await cambiarConUseTheme("dark");
    esperar("dark");
    await cambiarConUseTheme("light");
    esperar("light");
    await user.click(screen.getByRole("switch"));
    esperar("dark");
  });

  it("un atributo que no es un tema, o borrado, no cambia nada", async () => {
    const html = document.documentElement;
    html.setAttribute("data-theme", "light");
    const { rerender } = render(<ThemeToggle {...props} />);
    const sigueIgual = () => {
      rerender(<ThemeToggle {...props} />);
      expect(screen.getByRole("switch")).not.toBeChecked();
      expect(window.localStorage.getItem("theme")).toBe(seGuarda ? "light" : null);
    };
    await trasUn(() => {
      html.setAttribute("data-theme", "system");
    });
    sigueIgual();
    expect(html).toHaveAttribute("data-theme", "system");
    await trasUn(() => {
      html.removeAttribute("data-theme");
    });
    sigueIgual();
    expect(html).not.toHaveAttribute("data-theme");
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
    esperar("light");
    await user.click(screen.getAllByRole("switch")[1]!);
    esperar("dark");
    await cambiarConUseTheme("light");
    esperar("light");
  });

  // El segundo ejemplo de `useTheme`: un tema forzado en un efecto de montaje.
  function Preferencia({ tema }: { tema: Theme }) {
    const { setTheme } = useTheme();
    useEffect(() => {
      setTheme(tema);
    }, [tema, setTheme]);
    return null;
  }
  const preferencia = <Preferencia key="preferencia" tema="light" />;
  const interruptor = <ThemeToggle key="interruptor" {...props} />;

  it.each<[string, ReactElement[]]>([
    ["antes que él", [preferencia, interruptor]],
    ["después que él", [interruptor, preferencia]],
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
  beforeEach(limpiarTema);
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  afterAll(limpiarTema);

  /** Monta un interruptor y devuelve los temas que ha llegado a pintar. */
  function montar() {
    const pintados: Theme[] = [];
    const { unmount } = render(
      <ThemeToggle
        label={(tema) => {
          pintados.push(tema);
          return tema;
        }}
      />,
    );
    return { pintados, unmount };
  }

  it("sigue a otra pestaña, también después de un clic", async () => {
    const user = userEvent.setup();
    const onThemeChange = vi.fn();
    render(<ThemeToggle onThemeChange={onThemeChange} />);
    await user.click(screen.getByRole("switch"));
    onThemeChange.mockClear();
    await cambiarEnOtraPestana("dark");
    esperarTema("dark");
    await cambiarEnOtraPestana("light");
    esperarTema("light");
    expect(onThemeChange).not.toHaveBeenCalled();
  });

  it("de otra pestaña vale lo que hay guardado, no lo que traiga un aviso atrasado", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem("theme", "dark");
    render(<ThemeToggle />);
    await user.click(screen.getByRole("switch"));
    await trasUn(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "theme", newValue: "dark" }));
    });
    esperarTema("light");
  });

  it("si otra pestaña borra lo guardado, no cambia nada", async () => {
    // Sin atributo, lo guardado era lo único que lo sostenía.
    window.localStorage.setItem("theme", "light");
    const { rerender } = render(<ThemeToggle attribute={null} />);
    await cambiarEnOtraPestana(null);
    rerender(<ThemeToggle attribute={null} />);
    expect(screen.getByRole("switch")).not.toBeChecked();
    // `localStorage.clear()` llega sin clave.
    await trasUn(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    rerender(<ThemeToggle attribute={null} />);
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("al montarse después de un cambio de useTheme, ni voltea la página ni pinta el tema guardado", async () => {
    window.localStorage.setItem("theme", "dark");
    await cambiarConUseTheme("light");
    const { pintados } = montar();
    esperarTema("light");
    expect(new Set(pintados)).toEqual(new Set(["light"]));
  });

  it("al volver a montarse tras un cambio de useTheme, igual", async () => {
    const primero = montar();
    esperarTema("dark");
    primero.unmount();
    await cambiarConUseTheme("light");
    const segundo = montar();
    esperarTema("light");
    expect(new Set(segundo.pintados)).toEqual(new Set(["light"]));
  });

  it("si el último cambio es de otra pestaña, al volver a montarse gana lo guardado", async () => {
    const primero = montar();
    // Guardado por el interruptor: deja de estar pendiente, aunque el tema de
    // `useTheme` sea el que ya había.
    await cambiarConUseTheme("light");
    await cambiarConUseTheme("light");
    primero.unmount();
    await cambiarEnOtraPestana("dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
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
    await user.click(screen.getByRole("switch"));
    await user.click(screen.getByRole("switch"));
    segundo.unmount();
    montar();
    esperarTema("light", "dark");
  });

  it("un cambio de useTheme solo cuenta para data-theme, el atributo que escribe", async () => {
    window.localStorage.setItem("theme", "dark");
    document.documentElement.setAttribute("data-mode", "light");
    await cambiarConUseTheme("light");
    const { unmount } = render(<ThemeToggle attribute="data-mode" />);
    expect(screen.getByRole("switch")).toBeChecked();
    unmount();
    // Y ese otro interruptor no lo da por guardado.
    montar();
    esperarTema("light");
  });

  it("controlado: decide el padre, no useTheme ni otra pestaña", async () => {
    const onThemeChange = vi.fn();
    render(<ThemeToggle theme="dark" onThemeChange={onThemeChange} />);
    await cambiarConUseTheme("light");
    expect(window.localStorage.getItem("theme")).toBe("dark");
    await cambiarEnOtraPestana("light");
    expect(screen.getByRole("switch")).toBeChecked();
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(window.localStorage.getItem("theme")).toBe("light");
    expect(onThemeChange).not.toHaveBeenCalled();
  });

  it("defaultTheme vale mientras nadie haya puesto un tema; después, no", async () => {
    const user = userEvent.setup();
    const props = { attribute: null, storageKey: null };
    const { rerender } = render(<ThemeToggle {...props} defaultTheme="dark" />);
    rerender(<ThemeToggle {...props} defaultTheme="light" />);
    expect(screen.getByRole("switch")).not.toBeChecked();
    await user.click(screen.getByRole("switch"));
    rerender(<ThemeToggle {...props} defaultTheme="dark" />);
    rerender(<ThemeToggle {...props} defaultTheme="light" />);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("al cambiar storageKey gana lo guardado en la clave nueva; si no hay nada, sigue el tema que había", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem("ana", "dark");
    const { rerender } = render(<ThemeToggle attribute={null} />);
    await user.click(screen.getByRole("switch"));
    rerender(<ThemeToggle attribute={null} storageKey="luis" />);
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(window.localStorage.getItem("luis")).toBe("light");
    rerender(<ThemeToggle attribute={null} storageKey="ana" />);
    expect(screen.getByRole("switch")).toBeChecked();
    expect(window.localStorage.getItem("ana")).toBe("dark");
  });
});
