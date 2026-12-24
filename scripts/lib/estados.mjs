/**
 * Las utilidades con estado (`hover:ig-bg-brand`, `peer-checked:ig-flex`…): cada
 * clase de `igoded-utilities.css`, una vez por cada prefijo de `ESTADOS`.
 *
 * No están en `src`. `vite.lib.config.ts` las escribe en `dist/styles/state/`, un
 * fichero por prefijo, y el plugin `estados()` las sirve en Storybook y en los tests
 * con la misma ruta: `@/styles/state/hover.css`.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import postcss from "postcss";

const UTILIDADES = resolve(import.meta.dirname, "../../src/styles/igoded-utilities.css");

const grupo = (estado) => `:where(.ig-group):${estado} &`;
const vecino = (estado) => `:where(.ig-peer):${estado} ~ &`;

/**
 * Prefijo → cuándo vale; `&` es la clase. Todos pesan lo mismo, (0,2,0), así que con
 * dos estados a la vez gana el de más abajo.
 */
export const ESTADOS = {
  "group-focus-within": grupo("focus-within"),
  "group-hover": grupo("hover"),
  "group-focus": grupo("focus"),
  "group-active": grupo("active"),
  "peer-checked": vecino("checked"),
  "peer-required": vecino("required"),
  "peer-valid": vecino("valid"),
  "peer-invalid": vecino("invalid"),
  "peer-hover": vecino("hover"),
  "peer-focus": vecino("focus"),
  "peer-disabled": vecino("disabled"),
  first: "&:first-child",
  last: "&:last-child",
  only: "&:only-child",
  odd: "&:nth-child(odd)",
  even: "&:nth-child(even)",
  "first-of-type": "&:first-of-type",
  "last-of-type": "&:last-of-type",
  "only-of-type": "&:only-of-type",
  target: "&:target",
  open: "&[open]",
  default: "&:default",
  checked: "&:checked",
  indeterminate: "&:indeterminate",
  "placeholder-shown": "&:placeholder-shown",
  autofill: "&:autofill",
  optional: "&:optional",
  required: "&:required",
  valid: "&:valid",
  invalid: "&:invalid",
  "in-range": "&:in-range",
  "out-of-range": "&:out-of-range",
  "read-only": "&:read-only",
  "read-write": "&:read-write",
  empty: "&:empty",
  "focus-within": "&:focus-within",
  hover: "&:hover",
  focus: "&:focus",
  "focus-visible": "&:focus-visible",
  active: "&:active",
  disabled: "&:disabled",
};

/** La clase de un selector y lo que lleva alrededor: `:where(`, `ig-border-t`, `)`. */
const partes = (selector) => /^(:where\()?\.((?:[\w-]|\\.)+)([^]*)$/.exec(selector)?.slice(1) ?? ["", "", ""];

/** @returns {Map<string, string>} prefijo → su hoja, en el orden de `ESTADOS`. */
export function hojasDeEstado(css = readFileSync(UTILIDADES, "utf8")) {
  const reglas = [];
  // Las que ya dependen del medio (`ig-container`, `ig-print-only`) o de un estado
  // (`ig-focus-ring`) no se repiten: a medias harían otra cosa.
  const fuera = new Set();
  postcss.parse(css).walkRules((regla) => {
    if (regla.parent.type === "atrule" && regla.parent.name === "keyframes") return;
    for (const selector of regla.selectors) {
      const [, clase, resto] = partes(selector);
      if (regla.parent.type !== "root" || resto.startsWith(":focus")) fuera.add(clase);
    }
    const cuerpo = regla.nodes.filter((nodo) => nodo.type === "decl").join("; ");
    reglas.push({ selectores: regla.selectors.map(partes), cuerpo });
  });
  return new Map(
    Object.entries(ESTADOS).map(([prefijo, cuando]) => {
      const hoja = [];
      for (const { selectores, cuerpo } of reglas) {
        const con = selectores
          .filter(([, clase]) => !fuera.has(clase))
          .map(([abre = "", clase, resto]) => abre + cuando.replace("&", `.${prefijo}\\:${clase}`) + resto);
        if (con.length > 0) hoja.push(`${con.join(", ")} { ${cuerpo} }`);
      }
      const texto = hoja.join("\n");
      // En una pantalla táctil, `:hover` se queda en lo último que se tocó.
      return [prefijo, cuando.includes(":hover") ? `@media (hover: hover) {\n${texto}\n}` : texto];
    }),
  );
}

/** Plugin de Vite que sirve `src/styles/state/<prefijo>.css`, que no existe en el disco. */
export function estados() {
  const RUTA = /[\\/]src[\\/]styles[\\/]state[\\/]([\w-]+)\.css(?:\?.*)?$/;
  let hojas;
  return {
    name: "reactigoded-estados",
    enforce: "pre",
    resolveId: (id) => (RUTA.test(id) ? id.replaceAll("\\", "/") : null),
    load(id) {
      const [, prefijo] = RUTA.exec(id) ?? [];
      if (!prefijo) return null;
      hojas ??= hojasDeEstado();
      return hojas.get(prefijo) ?? null;
    },
  };
}
