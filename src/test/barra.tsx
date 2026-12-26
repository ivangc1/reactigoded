// Un contenedor que cambia de ancho sin que cambien la ventana ni los atributos de lo que lo envuelve, en los
// tests `*.trusted.test.tsx`.
import type { ReactNode } from "react";
import { screen } from "@testing-library/react";

/** `contenido`, en un contenedor de 60rem con una barra al lado. */
export const conBarra = (contenido: ReactNode): ReactNode => (
  <div className="ig-flex" style={{ width: "60rem" }}>
    <aside className="ig-flex-none" data-testid="barra" />
    <main className="ig-@container ig-flex-1">{contenido}</main>
  </div>
);

/** Al contenedor le quedan 20rem. */
export const ensanchaLaBarra = (): void => {
  screen.getByTestId("barra").style.width = "40rem";
};
