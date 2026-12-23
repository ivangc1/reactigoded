/**
 * Las utilidades con estado que genera `scripts/lib/estados.mjs`, y la página de
 * ejemplo que las usa.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ESTADOS, hojasDeEstado } from "../../scripts/lib/estados.mjs";

const lee = (ruta: string) => readFileSync(resolve(import.meta.dirname, ruta), "utf8");

describe("hojasDeEstado", () => {
  const hojas = hojasDeEstado(`
    .ig-uno, .ig-dos { color: red; }
    .ig-hijos > * + * { margin: 0; }
    :where(.ig-suave) { margin: 0; }
    .ig-ancho { width: 100%; }
    @media print { .ig-ancho { width: auto; } }
    .ig-foco:focus-visible { outline: none; }
    @keyframes ig-giro { to { rotate: 1turn; } }
  `);

  it("repite cada clase con el prefijo, y lo que la sigue se queda detrás del estado", () => {
    expect(hojas.get("focus")?.split("\n")).toEqual([
      ".focus\\:ig-uno:focus, .focus\\:ig-dos:focus { color: red }",
      ".focus\\:ig-hijos:focus > * + * { margin: 0 }",
      ":where(.focus\\:ig-suave:focus) { margin: 0 }",
    ]);
  });

  it("las de `hover` solo valen con un puntero que pueda estar encima", () => {
    const conPuntero = [...hojas].filter(([, hoja]) => /^@media \(hover: hover\) \{\n[^]+\n\}$/.test(hoja));
    expect(conPuntero.map(([prefijo]) => prefijo)).toEqual(["group-hover", "peer-hover", "hover"]);
  });

  it("deja fuera las que ya dependen de la pantalla o de un estado", () => {
    for (const hoja of hojas.values()) expect(hoja).not.toMatch(/ig-ancho|foco|giro/);
  });

  it("`group-` mira a un antepasado, `peer-` a un hermano anterior y `open` al atributo", () => {
    expect(hojas.get("group-hover")).toContain(":where(.ig-group):hover .group-hover\\:ig-uno,");
    expect(hojas.get("peer-checked")).toContain(":where(.ig-peer):checked ~ .peer-checked\\:ig-uno,");
    expect(hojas.get("open")).toContain(".open\\:ig-uno[open],");
  });

  it("todos los estados pesan lo mismo: el orden decide", () => {
    const pesos = Object.values(ESTADOS).map((cuando) => cuando.replaceAll(/:where\([^)]*\)/g, "").match(/:|\[/g)?.length);
    expect(new Set(pesos)).toEqual(new Set([1]));
  });
});

describe("la página de ejemplo `solo-css.html`", () => {
  it("solo usa clases que existen y carga justo los estados que usa", () => {
    const pagina = lee("../stories/Cookbook/solo-css.html");
    const clases = [...pagina.matchAll(/class="([^"]+)"/g)].flatMap(([, valor = ""]) => valor.split(" "));
    const cargados = [...pagina.matchAll(/\/state\/([\w-]+)\.css/g)].map(([, prefijo = ""]) => prefijo);
    const usados = new Set<string>();
    const normales = lee("igoded-components.css") + lee("igoded-utilities.css");
    const estados = hojasDeEstado();
    const existe = (clase: string): boolean => {
      const [nombre = "", prefijo] = clase.split(":").reverse();
      // Las dos marcas no tienen estilo propio.
      if (nombre === "ig-group" || nombre === "ig-peer") return true;
      if (!prefijo) return new RegExp(`\\.${nombre}(?![\\w-])`).test(normales);
      usados.add(prefijo);
      return estados.get(prefijo)?.includes(`.${prefijo}\\:${nombre}`) ?? false;
    };
    expect(clases.length).toBeGreaterThan(30);
    expect(clases.filter((clase) => !existe(clase))).toEqual([]);
    expect(cargados.toSorted()).toEqual([...usados].toSorted());
  });
});
