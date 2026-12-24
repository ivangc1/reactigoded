import { describe, it, expect } from "vitest";
import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { Breadcrumb } from "./Breadcrumb";
import { BreadcrumbItem } from "./BreadcrumbItem";

describe("Breadcrumb", () => {
  it("renderiza nav con aria-label por defecto", () => {
    render(
      <Breadcrumb>
        <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
      </Breadcrumb>,
    );
    const nav = screen.getByRole("navigation", { name: "Migas de pan" });
    expect(nav).toHaveClass("ig-breadcrumb");
  });

  it("aria-label custom", () => {
    render(
      <Breadcrumb aria-label="Ruta">
        <BreadcrumbItem href="/">x</BreadcrumbItem>
      </Breadcrumb>,
    );
    expect(screen.getByRole("navigation", { name: "Ruta" })).toBeInTheDocument();
  });

  it("intercala separator entre items pero no después del último", () => {
    render(
      <Breadcrumb separator=">">
        <BreadcrumbItem href="/">A</BreadcrumbItem>
        <BreadcrumbItem href="/b">B</BreadcrumbItem>
        <BreadcrumbItem active>C</BreadcrumbItem>
      </Breadcrumb>,
    );
    const seps = screen.getAllByText(">");
    expect(seps).toHaveLength(2);
    seps.forEach((s) => {
      expect(s).toHaveClass("ig-breadcrumb-separator");
      expect(s).toHaveAttribute("aria-hidden", "true");
    });
  });

  it("los niveles de un Fragment son niveles como los demás", () => {
    render(
      <Breadcrumb>
        <BreadcrumbItem href="/">Inicio</BreadcrumbItem>
        <>
          <BreadcrumbItem href="/ventas">Ventas</BreadcrumbItem>
          <BreadcrumbItem active>Factura 12</BreadcrumbItem>
        </>
        {false}
      </Breadcrumb>,
    );
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Inicio/",
      "Ventas/",
      "Factura 12",
    ]);
  });

  it("BreadcrumbItem: `href` decide si es un enlace, y `active` cuál es la página en la que estás", () => {
    // Los dos salen de los datos: nada obliga a escribir dos ramas.
    const migas: { texto: string; href?: string | undefined }[] = [
      { texto: "Inicio", href: "/" },
      { texto: "Ventas" },
      { texto: "Factura 12", href: "/ventas/12" },
    ];
    render(
      <>
        {migas.map(({ texto, href }, i) => (
          <BreadcrumbItem key={texto} href={href} active={i === migas.length - 1}>
            {texto}
          </BreadcrumbItem>
        ))}
        <BreadcrumbItem active>Nueva factura</BreadcrumbItem>
      </>,
    );
    const items = migas.map(({ texto }) => screen.getByText(texto));
    expect(items.map((el) => [el.tagName, el.getAttribute("href")])).toEqual([
      ["A", "/"],
      ["SPAN", null],
      ["A", "/ventas/12"],
    ]);
    expect(items.map((el) => el.getAttribute("aria-current"))).toEqual([null, null, "page"]);
    expect(items.map((el) => el.className)).toEqual([
      "ig-breadcrumb-item",
      "ig-breadcrumb-item",
      "ig-breadcrumb-item ig-breadcrumb-item-active",
    ]);
    const sinEnlace = screen.getByText("Nueva factura");
    expect(sinEnlace.tagName).toBe("SPAN");
    expect(sinEnlace).toHaveAttribute("aria-current", "page");
    expect(sinEnlace).toHaveClass("ig-breadcrumb-item", "ig-breadcrumb-item-active");
  });

  it("forwarda ref al nav", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Breadcrumb ref={ref}>
        <BreadcrumbItem active>x</BreadcrumbItem>
      </Breadcrumb>,
    );
    expect(ref.current?.tagName).toBe("NAV");
  });
});

describe("Breadcrumb — AllStates regression", () => {
  it("AllStates renderiza 3 navs con jerarquías distintas", async () => {
    const { composeStory } = await import("@storybook/react");
    const stories = await import("./Breadcrumb.stories");
    const Story = composeStory(stories.AllStates, stories.default);
    const { container } = render(<Story />);
    expect(container.querySelectorAll("nav").length).toBe(3);
    expect(container.querySelectorAll(".ig-breadcrumb").length).toBe(3);
  });
});
