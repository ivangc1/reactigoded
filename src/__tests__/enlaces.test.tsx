/** `asChild` con los enlaces de un router en Navbar, Sidebar y Breadcrumb. */
import { createRef, StrictMode, type AnchorHTMLAttributes, type ReactNode, type Ref } from "react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { BreadcrumbItem } from "@/components/Breadcrumb";
import { NavbarLink, NavbarLogo } from "@/components/Navbar";
import { SidebarItem } from "@/components/Sidebar";

interface NavLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children"> {
  to: string;
  className?: string | ((estado: { isActive: boolean }) => string);
  children: ReactNode | ((estado: { isActive: boolean }) => ReactNode);
  ref?: Ref<HTMLAnchorElement>;
}

/** Como el de React Router, en la página «/clientes». */
function NavLink({ to, className, children, "aria-current": ariaCurrent = "page", ...rest }: NavLinkProps) {
  const estado = { isActive: to === "/clientes" };
  return (
    <a
      {...rest}
      href={to}
      aria-current={estado.isActive ? ariaCurrent : undefined}
      className={typeof className === "function" ? className(estado) : className}
    >
      {typeof children === "function" ? children(estado) : children}
    </a>
  );
}

it.each([
  ["NavbarLink", NavbarLink, "ig-navbar-link"],
  ["NavbarLogo", NavbarLogo, "ig-navbar-logo"],
  ["SidebarItem", SidebarItem, "ig-sidebar-item"],
  ["BreadcrumbItem", BreadcrumbItem, "ig-breadcrumb-item"],
])("%s con `asChild` no pinta nada suyo: viste tu enlace", (_nombre, Componente, clase) => {
  const ref = createRef<HTMLAnchorElement>();
  const enlace = (
    <Componente asChild title="Tus clientes" className="mia">
      <NavLink ref={ref} to="/clientes" className={({ isActive }) => (isActive ? "aqui" : "")}>
        {({ isActive }) => (isActive ? "Clientes" : "")}
      </NavLink>
    </Componente>
  );
  const { container } = render(<StrictMode>{enlace}</StrictMode>);
  const a = screen.getByRole("link", { name: "Clientes" });
  expect(container.firstChild).toBe(a);
  expect(ref.current).toBe(a);
  expect(a).toHaveAttribute("href", "/clientes");
  expect(a).toHaveAttribute("title", "Tus clientes");
  expect(a).toHaveAttribute("aria-current", "page");
  expect(a).toHaveClass(clase, "mia", "aqui");
  expect(renderToString(enlace)).toBe(container.innerHTML);
});

it("`active` marca también tu enlace, y SidebarItem mete dentro el icono y el texto", () => {
  render(
    <SidebarItem asChild icon="C" active>
      <a href="/clientes">Clientes</a>
    </SidebarItem>,
  );
  const a = screen.getByRole("link", { name: "Clientes" });
  expect(a).toHaveAttribute("aria-current", "page");
  expect(a).toHaveClass("ig-sidebar-item-active");
  expect(a.innerHTML).toBe(
    '<span class="ig-sidebar-icon" aria-hidden="true">C</span><span class="ig-sidebar-text">Clientes</span>',
  );
});
