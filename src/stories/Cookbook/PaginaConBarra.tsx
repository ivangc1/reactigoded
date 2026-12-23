import { useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  Navbar,
  NavbarLogo,
  Sidebar,
  SidebarFooter,
  SidebarItem,
  SidebarNav,
  SidebarToggle,
} from "@/index";

const PEQUENA = "(width < 48rem)"; // como `max-md:`

function seguirElAncho(avisar: () => void) {
  const media = matchMedia(PEQUENA);
  media.addEventListener("change", avisar);
  return () => {
    media.removeEventListener("change", avisar);
  };
}

export function PaginaConBarra() {
  // En una pantalla pequeña empieza plegada. Si alguien la cambia, manda lo que elija.
  const pequena = useSyncExternalStore(
    seguirElAncho,
    () => matchMedia(PEQUENA).matches,
    () => false, // en el servidor no se sabe
  );
  const [elegida, setElegida] = useState<boolean>();

  return (
    // La barra empieza donde acaba la Navbar.
    <div style={{ "--ig-sidebar-top": "var(--ig-navbar-h)" } as CSSProperties}>
      <Navbar position="sticky">
        <NavbarLogo href="#inicio">Acme</NavbarLogo>
      </Navbar>
      <div style={{ display: "flex" }}>
        <Sidebar collapsed={elegida ?? pequena} onCollapsedChange={setElegida}>
          <SidebarNav>
            <SidebarItem href="#pedidos" icon="📦" active>
              Pedidos
            </SidebarItem>
            <SidebarItem href="#clientes" icon="👥">
              Clientes
            </SidebarItem>
          </SidebarNav>
          <SidebarFooter>
            <SidebarToggle />
          </SidebarFooter>
        </Sidebar>
        <main style={{ padding: "var(--ig-space-6)" }}>
          {Array.from({ length: 30 }, (_, i) => (
            <p key={i}>Pedido {i + 1}</p>
          ))}
        </main>
      </div>
    </div>
  );
}
