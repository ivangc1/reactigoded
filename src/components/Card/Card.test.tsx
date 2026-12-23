import { describe, it, expect, vi } from "vitest";
import { createRef, type ComponentProps } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  CardImage,
  CardDivider,
} from "./index";

describe("Card", () => {
  it("renderiza con clase base ig-card", () => {
    render(<Card data-testid="c">Hola</Card>);
    expect(screen.getByTestId("c")).toHaveClass("ig-card");
  });

  describe.each([
    ["brand"],
    ["secondary"],
    ["success"],
    ["warning"],
    ["danger"],
    ["info"],
  ] as const)("variant=%s", (v) => {
    it(`appearance default (outline) → ig-card-${v}`, () => {
      render(
        <Card variant={v} data-testid="c">
          x
        </Card>,
      );
      expect(screen.getByTestId("c")).toHaveClass(`ig-card-${v}`);
    });

    it(`appearance=filled → ig-card-filled-${v}`, () => {
      render(
        <Card variant={v} appearance="filled" data-testid="c">
          x
        </Card>,
      );
      expect(screen.getByTestId("c")).toHaveClass(`ig-card-filled-${v}`);
    });
  });

  it("appearance se ignora si no hay variant (card plana queda con solo ig-card)", () => {
    render(
      <Card appearance="filled" data-testid="c">
        x
      </Card>,
    );
    const el = screen.getByTestId("c");
    expect(el).toHaveClass("ig-card");
    expect(el.className).not.toMatch(/ig-card-(brand|secondary|success|warning|danger|info)/);
  });

  it("acumula modificadores bordered/elevated/glass/interactive", () => {
    render(
      <Card bordered elevated glass interactive data-testid="c">
        x
      </Card>,
    );
    const el = screen.getByTestId("c");
    expect(el).toHaveClass(
      "ig-card-bordered",
      "ig-card-elevated",
      "ig-card-glass",
      "ig-card-interactive",
    );
  });

  it("forwarda ref al div", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Card ref={ref}>x</Card>);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });
});

describe("Card asChild", () => {
  it("pone el aspecto en tu elemento, sin `<div>`", () => {
    const ref = createRef<HTMLAnchorElement>();
    const { container } = render(
      <Card asChild variant="brand" elevated interactive className="mia">
        <a ref={ref} href="/curso" className="suya">
          Curso de React
        </a>
      </Card>,
    );
    const link = screen.getByRole("link", { name: "Curso de React" });
    expect(container.firstElementChild).toBe(link);
    expect(ref.current).toBe(link);
    expect(link).toHaveAttribute("href", "/curso");
    expect(link).toHaveClass("ig-card", "ig-card-brand", "ig-card-elevated", "ig-card-interactive", "mia", "suya");
  });

  it("vale el enlace de un router", () => {
    const Link = ({ to, children, ...rest }: { to: string } & ComponentProps<"a">) => (
      <a href={to} {...rest}>
        {children}
      </a>
    );
    render(
      <Card asChild data-tipo="curso">
        <Link to="/curso">Curso de React</Link>
      </Card>,
    );
    const link = screen.getByRole("link", { name: "Curso de React" });
    expect(link).toHaveClass("ig-card");
    expect(link).toHaveAttribute("href", "/curso");
    expect(link).toHaveAttribute("data-tipo", "curso");
  });
});

describe("Card interactive", () => {
  it("es solo aspecto: ni entra en el tabulador ni se queda con las teclas de lo que lleva dentro", async () => {
    const onClick = vi.fn();
    render(
      <Card interactive role="button" aria-label="Ficha" onClick={onClick}>
        <input aria-label="Nota" />
      </Card>,
    );
    expect(screen.getByRole("button", { name: "Ficha" })).not.toHaveAttribute("tabindex");
    const input = screen.getByRole("textbox", { name: "Nota" });
    input.focus();
    await userEvent.keyboard("a b{Enter}");
    expect(input).toHaveValue("a b");
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Card subcomponentes", () => {
  it("renderiza header/body/footer/divider con clases correctas", () => {
    render(
      <Card data-testid="c">
        <CardHeader data-testid="h">Title</CardHeader>
        <CardBody data-testid="b">Body</CardBody>
        <CardDivider data-testid="d" />
        <CardFooter data-testid="f">Footer</CardFooter>
      </Card>,
    );
    expect(screen.getByTestId("h")).toHaveClass("ig-card-header");
    expect(screen.getByTestId("b")).toHaveClass("ig-card-body");
    expect(screen.getByTestId("d")).toHaveClass("ig-card-divider");
    expect(screen.getByTestId("f")).toHaveClass("ig-card-footer");
    expect(screen.getByTestId("d").tagName).toBe("HR");
  });

  it("CardImage con `top` ocupa el ancho como las demás y redondea las esquinas de arriba", () => {
    render(<CardImage src="/x.png" alt="X" top data-testid="i" />);
    const img = screen.getByTestId("i");
    expect(img).toHaveClass("ig-card-image", "ig-card-image-top");
    expect(img).toHaveAttribute("alt", "X");
  });

  it("CardImage usa ig-card-image por defecto", () => {
    render(<CardImage src="/y.png" alt="Y" data-testid="i" />);
    expect(screen.getByTestId("i")).toHaveClass("ig-card-image");
  });
});

describe("Card — className merge", () => {
  it("mergea className del consumer sin pisar las clases del componente", () => {
    render(
      <Card
        variant="brand"
        bordered
        elevated
        className="my-card extra"
        data-testid="c"
      >
        x
      </Card>,
    );
    const el = screen.getByTestId("c");
    expect(el).toHaveClass("ig-card");
    expect(el).toHaveClass("ig-card-brand");
    expect(el).toHaveClass("ig-card-bordered");
    expect(el).toHaveClass("ig-card-elevated");
    expect(el).toHaveClass("my-card");
    expect(el).toHaveClass("extra");
  });
});

describe("Card — AllStates regression", () => {
  const VARIANTS = [
    "brand",
    "secondary",
    "success",
    "warning",
    "danger",
    "info",
  ] as const;

  it("AllStates renderiza variants outline + filled", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Card.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    for (const v of VARIANTS) {
      expect(container.querySelector(`.ig-card-${v}`)).not.toBeNull();
      expect(container.querySelector(`.ig-card-filled-${v}`)).not.toBeNull();
    }
    expect(container.querySelector(".ig-card-glass")).not.toBeNull();
    expect(container.querySelector(".ig-card-interactive")).not.toBeNull();
  });
});
