import { Badge } from "@/index";

const SALAS = [
  { nombre: "Norte", personas: 8, libre: true },
  { nombre: "Sur", personas: 4, libre: false },
  { nombre: "Terraza", personas: 20, libre: true },
];

export function ListaDeSalas() {
  return (
    // Una columna; dos desde 40rem de ancho de pantalla (640 px) y tres desde 64rem.
    <ul className="ig-m-0 ig-p-0 ig-list-none ig-grid ig-gap-4 sm:ig-grid-cols-2 lg:ig-grid-cols-3">
      {SALAS.map(({ nombre, personas, libre }) => (
        // Cada tarjeta mira su propio ancho: desde 24rem (384 px), todo en una línea.
        <li key={nombre} className="ig-@container">
          <a
            href={`#${nombre}`}
            className="ig-group ig-card ig-flex ig-flex-col @sm:ig-flex-row @sm:ig-items-center ig-gap-3 ig-p-4 ig-text-body ig-no-underline"
          >
            <strong className="group-hover:ig-underline">{nombre}</strong>
            <span className="ig-text-muted">Para {personas} personas</span>
            <span className="@sm:ig-ms-auto">
              <Badge color={libre ? "success" : "danger"}>{libre ? "Libre" : "Ocupada"}</Badge>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
