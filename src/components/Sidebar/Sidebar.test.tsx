import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { NavbarNav } from "@/components/Navbar";
import { Sidebar } from "./Sidebar";
import { SidebarHeader } from "./SidebarHeader";
import { SidebarNav } from "./SidebarNav";
import { SidebarItem } from "./SidebarItem";
import { SidebarFooter } from "./SidebarFooter";
import { SidebarToggle } from "./SidebarToggle";
import { SidebarDivider } from "./SidebarDivider";
import { SidebarSection } from "./SidebarSection";

describe("Sidebar — root", () => {
  it("renderiza un <aside> con ig-sidebar y aria-label por defecto", () => {
    render(
      <Sidebar>
        <SidebarNav />
      </Sidebar>,
    );
    const aside = screen.getByRole("complementary", {
      name: /navegación lateral/i,
    });
    expect(aside).toHaveClass("ig-sidebar");
    expect(aside).not.toHaveClass("ig-sidebar-collapsed");
  });

  it("aplica ig-sidebar-collapsed cuando defaultCollapsed", () => {
    render(
      <Sidebar defaultCollapsed>
        <SidebarNav />
      </Sidebar>,
    );
    expect(
      screen.getByRole("complementary", { name: /navegación lateral/i }),
    ).toHaveClass("ig-sidebar-collapsed");
  });

  it("aria-label custom", () => {
    render(
      <Sidebar aria-label="Menú admin">
        <SidebarNav />
      </Sidebar>,
    );
    expect(
      screen.getByRole("complementary", { name: /menú admin/i }),
    ).toBeInTheDocument();
  });
});

describe("SidebarToggle", () => {
  it("pliega y despliega, lo dice con `aria-expanded` y avisa", () => {
    const onChange = vi.fn();
    render(
      <Sidebar onCollapsedChange={onChange}>
        <SidebarToggle />
      </Sidebar>,
    );
    const aside = screen.getByRole("complementary");
    const toggle = screen.getByRole("button", { name: "Barra lateral" });
    expect(aside).not.toHaveClass("ig-sidebar-collapsed");
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(toggle);
    expect(aside).toHaveClass("ig-sidebar-collapsed");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAccessibleName("Barra lateral");
    expect(onChange).toHaveBeenLastCalledWith(true);

    fireEvent.click(toggle);
    expect(aside).not.toHaveClass("ig-sidebar-collapsed");
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("tu `aria-label` llega, y si cancelas el clic no hace nada", () => {
    render(
      <Sidebar>
        <SidebarToggle aria-label="Menú de ventas" onClick={(e) => { e.preventDefault(); }} />
      </Sidebar>,
    );
    const toggle = screen.getByRole("button", { name: "Menú de ventas" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("`aria-controls` apunta a la barra, con el id que le des o con el suyo", () => {
    render(
      <>
        <Sidebar id="tuya"><SidebarToggle /></Sidebar>
        <Sidebar aria-label="Otra"><SidebarToggle /></Sidebar>
      </>,
    );
    const ids = screen.getAllByRole("complementary").map((aside) => aside.id);
    expect(ids).toEqual(["tuya", expect.stringMatching(/./)]);
    expect(
      screen.getAllByRole("button").map((toggle) => toggle.getAttribute("aria-controls")),
    ).toEqual(ids);
  });

  it("fuera de `Sidebar` lanza un error que lo dice", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<SidebarToggle />)).toThrow(/SidebarToggle debe usarse dentro de <Sidebar>/);
    spy.mockRestore();
  });
});

describe("Sidebar — controlled", () => {
  it("respeta la prop collapsed y no muta solo", () => {
    function Harness() {
      const [collapsed, setCollapsed] = useState(true);
      return (
        <>
          <button onClick={() => { setCollapsed(false); }}>externo</button>
          <Sidebar collapsed={collapsed} onCollapsedChange={setCollapsed}>
            <SidebarFooter>
              <SidebarToggle />
            </SidebarFooter>
          </Sidebar>
        </>
      );
    }
    render(<Harness />);
    const aside = screen.getByRole("complementary");
    expect(aside).toHaveClass("ig-sidebar-collapsed");
    fireEvent.click(screen.getByRole("button", { name: /externo/i }));
    expect(aside).not.toHaveClass("ig-sidebar-collapsed");
  });
});

describe("SidebarItem", () => {
  it("renderiza <a> cuando recibe href con aria-current si active", () => {
    render(
      <Sidebar>
        <SidebarNav>
          <SidebarItem href="/" icon="🏠" active>
            Inicio
          </SidebarItem>
        </SidebarNav>
      </Sidebar>,
    );
    const link = screen.getByRole("link", { name: /inicio/i });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveClass("ig-sidebar-item-active");
    // Icono y texto separados con sus clases.
    expect(link.querySelector(".ig-sidebar-icon")).toHaveTextContent("🏠");
    expect(link.querySelector(".ig-sidebar-text")).toHaveTextContent("Inicio");
  });

  it("renderiza <button> cuando NO recibe href, sin aria-current si !active", () => {
    const onClick = vi.fn();
    render(
      <Sidebar>
        <SidebarNav>
          <SidebarItem onClick={onClick}>Acción</SidebarItem>
        </SidebarNav>
      </Sidebar>,
    );
    const btn = screen.getByRole("button", { name: /acción/i });
    expect(btn.tagName).toBe("BUTTON");
    expect(btn).not.toHaveAttribute("aria-current");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("tu `aria-current` llega, y gana al de `active`", () => {
    render(
      <Sidebar>
        <SidebarItem href="/a" aria-current="location">A</SidebarItem>
        <SidebarItem aria-current="true" active>B</SidebarItem>
      </Sidebar>,
    );
    expect(screen.getByRole("link")).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("button")).toHaveAttribute("aria-current", "true");
  });

  it("`icon={false}` no deja el hueco del icono", () => {
    const { container } = render(<SidebarItem icon={false}>Salir</SidebarItem>);
    expect(container.querySelector(".ig-sidebar-icon")).toBeNull();
  });
});

describe("SidebarHeader / Divider / Section / Nav / Footer", () => {
  it("Header pone el icono fuera del texto", () => {
    const { container } = render(
      <SidebarHeader icon={<i data-testid="logo" />}>Mi App</SidebarHeader>,
    );
    expect(container.firstChild).toHaveClass("ig-sidebar-header");
    expect(screen.getByTestId("logo").parentElement).toBe(container.firstChild);
    expect(screen.getByText("Mi App")).toHaveClass("ig-sidebar-text");
  });

  it("Divider es un separador, salvo que digas otra cosa", () => {
    const { container } = render(
      <>
        <SidebarDivider />
        <SidebarDivider role="presentation" />
      </>,
    );
    const lineas = [...container.querySelectorAll(".ig-sidebar-divider")];
    expect(lineas.map((el) => el.getAttribute("role"))).toEqual(["separator", "presentation"]);
  });

  it("Section aplica ig-sidebar-section", () => {
    render(<SidebarSection data-testid="s">Principal</SidebarSection>);
    expect(screen.getByTestId("s")).toHaveClass("ig-sidebar-section");
  });

  it("Nav se llama «Menú lateral», y no como el NavbarNav de la misma página", () => {
    render(
      <>
        <NavbarNav />
        <SidebarNav />
        <SidebarNav aria-label="Ventas" />
      </>,
    );
    const nombres = screen.getAllByRole("navigation").map((nav) => nav.getAttribute("aria-label"));
    expect(nombres).toEqual(["Principal", "Menú lateral", "Ventas"]);
    expect(screen.getByRole("navigation", { name: "Ventas" })).toHaveClass("ig-sidebar-nav");
  });

  it("Footer aplica ig-sidebar-footer", () => {
    render(<SidebarFooter data-testid="f">x</SidebarFooter>);
    expect(screen.getByTestId("f")).toHaveClass("ig-sidebar-footer");
  });
});
