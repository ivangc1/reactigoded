import { afterEach, describe, it, expect, vi } from "vitest";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { createRef, type ReactElement } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";

const VARIANTS = ["brand", "secondary", "success", "warning", "danger", "info"] as const;
const SIZES = ["sm", "lg"] as const;

describe("Button", () => {
  it("renderiza con clase base + default variant=brand y type=button", () => {
    render(<Button>Aceptar</Button>);
    const btn = screen.getByRole("button", { name: "Aceptar" });
    expect(btn).toHaveClass("ig-btn", "ig-tone-brand");
    expect(btn).toHaveAttribute("type", "button");
  });

  describe.each(VARIANTS)("variant=%s", (v) => {
    it(`appearance default (solid) → ig-tone-${v}`, () => {
      render(<Button variant={v}>x</Button>);
      expect(screen.getByRole("button")).toHaveClass(`ig-tone-${v}`);
    });

    it(`appearance=outline → ig-btn-outline e ig-tone-${v}`, () => {
      render(
        <Button variant={v} appearance="outline">
          x
        </Button>,
      );
      expect(screen.getByRole("button")).toHaveClass("ig-btn-outline", `ig-tone-${v}`);
    });

    it(`appearance=ghost → ig-btn-ghost e ig-tone-${v}`, () => {
      render(
        <Button variant={v} appearance="ghost">
          x
        </Button>,
      );
      expect(screen.getByRole("button")).toHaveClass("ig-btn-ghost", `ig-tone-${v}`);
    });

    it(`appearance=link → ig-btn-link e ig-tone-${v}`, () => {
      render(
        <Button variant={v} appearance="link">
          x
        </Button>,
      );
      expect(screen.getByRole("button")).toHaveClass("ig-btn-link", `ig-tone-${v}`);
    });
  });

  it("un enlace, sin `variant`, es del color de los enlaces", () => {
    render(<Button appearance="link">Ver más</Button>);
    expect(screen.getByRole("button")).toHaveClass("ig-btn ig-btn-link ig-tone-secondary", { exact: true });
  });

  it.each([
    ["solid", "ig-btn"],
    ["outline", "ig-btn ig-btn-outline"],
    ["ghost", "ig-btn ig-btn-ghost"],
    ["link", "ig-btn ig-btn-link"],
  ] as const)("neutral %s: sin clase de color", (appearance, className) => {
    render(
      <Button variant="neutral" appearance={appearance}>
        x
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveClass(className, { exact: true });
  });

  describe.each(SIZES)("size=%s", (s) => {
    it(`aplica clase ig-btn-${s}`, () => {
      render(<Button size={s}>x</Button>);
      expect(screen.getByRole("button")).toHaveClass(`ig-btn-${s}`);
    });
  });

  it("loading: se anuncia ocupado y deshabilitado, y el clic no llega a nadie", () => {
    const onClick = vi.fn();
    render(
      <Button loading disabled={false} onClick={onClick}>
        Guardar
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "Guardar" });
    expect(btn).toHaveAttribute("aria-busy", "true");
    expect(btn).toHaveAttribute("aria-disabled", "true");
    // `false`: el navegador no hace lo suyo, que sería enviar el formulario.
    expect(fireEvent.click(btn)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("conserva tu `aria-busy`", () => {
    render(<Button aria-busy>Guardar</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
  });

  it("disabled bloquea onClick", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        x
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("loading + disabled (combo): sigue bloqueando onClick una sola vez", async () => {
    const onClick = vi.fn();
    render(
      <Button loading disabled onClick={onClick}>
        x
      </Button>,
    );
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("permite override de type a submit", () => {
    render(<Button type="submit">x</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("block y className extra se mergean sin pisar las del componente", () => {
    render(
      <Button block className="extra otra">
        x
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveClass("ig-btn", "ig-btn-block", "extra", "otra");
  });

  it("forwarda ref al button", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>X</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});

describe("Button asChild", () => {
  it("pone el aspecto en tu elemento, sin `<button>` ni `type`", () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Button asChild variant="danger" size="lg" className="mia">
        <a ref={ref} href="/alta" className="suya">
          Crear cuenta
        </a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Crear cuenta" });
    expect(link).toHaveClass("ig-btn", "ig-tone-danger", "ig-btn-lg", "mia", "suya");
    expect(link).not.toHaveAttribute("type");
    expect(ref.current).toBe(link);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it.each([
    ["disabled", { disabled: true }, { role: "link", "aria-disabled": "true", tabindex: "-1" }],
    // Sin su destino perdería el foco.
    ["loading", { loading: true }, { href: "#pago", "aria-disabled": "true", "aria-busy": "true" }],
  ])("%s: se anuncia deshabilitado, y ni se sigue ni avisa a nadie", (_caso, props, expected) => {
    const onClick = vi.fn();
    render(
      <Button asChild onClick={onClick} {...props}>
        <a href="#pago" onClickCapture={onClick} onClick={onClick}>
          Pagar
        </a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Pagar" });
    const { class: _clases, ...attributes } = Object.fromEntries(
      [...link.attributes].map(({ name, value }) => [name, value]),
    );
    expect(attributes).toEqual(expected);
    // `false`: el navegador no hace lo suyo, que sería seguir el enlace.
    expect(fireEvent.click(link)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Button en un Server Component", () => {
  afterEach(() => {
    vi.doUnmock("react");
    vi.resetModules();
  });

  /** Como el de Next.js, que el servidor no puede llamar. */
  const Link: (props: { href: string; prefetch: boolean; id: string; children: string }) => never = () => {
    throw new Error("es del navegador");
  };

  it.each([
    [
      "un enlace deshabilitado",
      { asChild: true, disabled: true, children: <a href="/pago">Pagar</a> },
      { role: "link", "aria-disabled": true, tabIndex: -1 },
    ],
    [
      "un enlace cargando",
      { asChild: true, loading: true, children: <a href="/pago">Pagar</a> },
      { role: "link", "aria-disabled": true, "aria-busy": true },
    ],
    [
      "el `Link` de un router",
      { asChild: true, disabled: true, children: <Link href="/pago" prefetch={false} id="pagar">Pagar</Link> },
      { role: "link", "aria-disabled": true, tabIndex: -1, id: "pagar" },
    ],
    [
      "un `<button>` puesto dentro",
      { asChild: true, loading: true, children: <button type="submit">Pagar</button> },
      { type: "submit", "aria-disabled": true, "aria-busy": true, disabled: true },
    ],
    ["un botón cargando", { loading: true, children: "Pagar" }, { type: "button", "aria-busy": true, disabled: true }],
  ])("%s no lleva a ningún sitio, ni funciones, que allí no se pueden pasar", async (_caso, props, expected) => {
    const react = dirname(createRequire(import.meta.url).resolve("react"));
    vi.resetModules();
    vi.doMock("react", () => import(/* @vite-ignore */ resolve(react, "cjs/react.react-server.development.js")));
    const { Button: ServerButton } = await import("./Button");
    let element: ReactElement<Record<string, unknown>> = <ServerButton {...props} />;
    while (typeof element.type === "function") {
      element = (element.type as (props: unknown) => typeof element)(element.props);
    }
    const { className, children: _texto, ...attributes } = element.props;
    expect(className).toContain("ig-btn");
    expect(attributes).toEqual(expected);
  });
});

describe("Button — AllStates regression", () => {
  it("AllStates renderiza variants, outline y ghost", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Button.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    for (const v of VARIANTS) {
      expect(container.querySelector(`.ig-btn.ig-tone-${v}`)).not.toBeNull();
      expect(container.querySelector(`.ig-btn-outline.ig-tone-${v}`)).not.toBeNull();
      expect(container.querySelector(`.ig-btn-ghost.ig-tone-${v}`)).not.toBeNull();
    }
  });
});
