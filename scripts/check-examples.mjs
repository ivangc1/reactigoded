#!/usr/bin/env node
/**
 * check-examples.mjs — los ejemplos de la documentación compilan.
 *
 * Si una prop cambia de nombre, el ejemplo que la usa se queda viejo sin que falle nada, y quien lo copia se
 * encuentra el error. Aquí se sacan los bloques `tsx` y `ts` de `README.md` y `docs/*.mdx`, y los `@example`
 * de lo que exporta la librería, y se pasan por `tsc` contra los tipos de `dist/`.
 *
 * Casi ninguno está entero, así que a cada uno se le pone lo que da por hecho: un fragmento alrededor del
 * JSX, los `import` de la librería y de React, y un `any` para lo demás (`guardar`, `pedidos`…). Al que ya
 * trae sus `import` no se le añade ninguno: si le falta, falla. Y con ellos van unos mal escritos a propósito: si
 * uno de esos compila, el control no está mirando lo que dice.
 *
 *   npm run build && npm run test:examples
 *
 * En `verify:unit` y en `verify.yml`. Sale con 1 si alguno no compila, y dice en qué línea.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as React from "react";
import { assertDistBuilt, tscBinIn } from "./consumer-gates-common.mjs";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const taller = join(raiz, "node_modules/.cache/ejemplos");
const lee = (fichero) => readFileSync(join(raiz, fichero), "utf8").replaceAll("\r\n", "\n");

/** Los bloques de código de un texto, con la línea en la que empieza cada uno. */
const bloques = (texto, fichero, desde = 1) =>
  [...texto.matchAll(/^([ \t]*)```tsx?\n([\s\S]*?)^\1```/gm)].map(({ 1: sangria, 2: codigo, index }) => ({
    donde: `${fichero}:${desde + texto.slice(0, index).split("\n").length}`,
    codigo: codigo.replaceAll(new RegExp(`^${sangria}`, "gm"), ""),
  }));

/** Los de un fichero de código: lo que va detrás de cada `@example`, y los bloques de sus comentarios. */
const delCodigo = (fichero) => {
  const texto = lee(fichero);
  return [...texto.matchAll(/\/\*\*[\s\S]*?\*\//g)].flatMap(({ 0: comentario, index }) => {
    const linea = texto.slice(0, index).split("\n").length;
    const limpio = comentario.replace(/\s*\*\/$/, "\n").replaceAll(/^\s*(?:\/\*)?\*+ ?/gm, "");
    const ejemplos = [...limpio.matchAll(/^@example\b.*\n([\s\S]*?)(?=^@\w|(?![\s\S]))/gm)].map((m) => ({
      donde: `${fichero}:${linea + limpio.slice(0, m.index).split("\n").length}`,
      codigo: m[1],
    }));
    return [...ejemplos, ...bloques(limpio, fichero, linea - 1)];
  });
};

/** Cada trozo de JSX, dentro de un fragmento y en su misma línea; lo demás, tal cual. */
const entero = (codigo) => {
  let dentro = false;
  let trozos = 0;
  const lineas = codigo.trimEnd().split("\n").map((linea) => {
    const abre = !dentro && linea.startsWith("<");
    const cierra = dentro && /^(?:const|export|function|import) /.test(linea);
    if (abre || cierra) dentro = abre;
    const texto = dentro ? linea.replace(/^\s*\/\/ (.*)$/, "{/* $1 */}") : linea;
    return `${cierra ? "</>); " : ""}${abre ? `export const jsx${trozos++} = (<>` : ""}${texto}`;
  });
  return `${lineas.join("\n")}${dentro ? "</>);" : ""}`;
};

const { values, types } = JSON.parse(lee("src/_audit/public-api-names.json")).exports["."];
/** Con qué se declara un nombre que el ejemplo da por hecho. */
const declara = (nombre) => {
  if (values.includes(nombre)) return `import { ${nombre} } from "reactigoded";`;
  if (types.includes(nombre)) return `import type { ${nombre} } from "reactigoded";`;
  if (nombre in React) return `import { ${nombre} } from "react";`;
  return `declare const ${nombre}: any;`;
};
/** El navegador tiene uno con este nombre (`window.open`), y sin declararlo se tomaría por ese. */
const OCULTOS = ["open", "name", "status"];
/** Los componentes de los ejemplos que no son de la librería. Otro que no exista será uno que ha cambiado de nombre. */
const DE_FUERA = ["App", "Cabecera", "IconoClientes", "IconoPersona", "Link", "MoonIcon", "NavLink", "Pago"];

/** Mal a propósito, cada uno por una cosa. */
const MALOS = [
  'import "reactigoded/styles/no-existe.css";',
  '<Button variant="no-existe">Guardar</Button>',
  "<Button noExiste>Guardar</Button>",
  "<NoExiste>Guardar</NoExiste>",
];

const publicados = readdirSync(join(raiz, "src"), { recursive: true, encoding: "utf8" })
  .map((f) => `src/${f.replaceAll("\\", "/")}`)
  .filter((f) => /^src\/(?:components|hooks)\/.*\.tsx?$/.test(f) && !/\.(?:test|stories)\./.test(f))
  .filter((f) => [...lee(f).matchAll(/^export (?:const|function) (\w+)/gm)].some(([, nombre]) => values.includes(nombre)));
const paginas = ["README.md", ...readdirSync(join(raiz, "docs")).filter((f) => f.endsWith(".mdx")).map((f) => `docs/${f}`)];

const buenos = [...paginas.flatMap((f) => bloques(lee(f), f)), ...publicados.flatMap(delCodigo)];
const ejemplos = [...buenos, ...MALOS.map((codigo) => ({ codigo }))].map(({ donde, codigo }, i) => {
  const usa = OCULTOS.filter((n) => new RegExp(`[{(!]${n}\\b`).test(codigo) && !new RegExp(`const \\[?[^=]*\\b${n}\\b`).test(codigo));
  return {
    donde,
    fichero: `e${i}.tsx`,
    codigo: entero(codigo),
    importa: /^import [\s\S]*? from "react(?:igoded)?";/m.test(codigo),
    pone: new Map(usa.map((n) => [n, declara(n)])),
  };
});

/** Compila todos a la vez, y devuelve los errores de cada uno. */
const compila = () => {
  for (const e of ejemplos) writeFileSync(join(taller, e.fichero), `${[...e.pone.values()].join(" ")}\n${e.codigo}\nexport {};\n`);
  const { stdout } = spawnSync(process.execPath, [tscBinIn(raiz), "-p", taller, "--pretty", "false"], { encoding: "utf8" });
  const errores = [...stdout.matchAll(/^.*?(e\d+\.tsx)\((\d+),\d+\): error TS\d+: (.*)$/gm)];
  if (stdout.trim() !== "" && errores.length === 0) throw new Error(stdout);
  return errores.map(([, fichero, linea, texto]) => ({ e: ejemplos.find((x) => x.fichero === fichero), linea: Number(linea) - 2, texto }));
};

assertDistBuilt(raiz);
rmSync(taller, { recursive: true, force: true });
mkdirSync(taller, { recursive: true });
writeFileSync(
  join(taller, "tsconfig.json"),
  JSON.stringify({
    compilerOptions: {
      target: "ES2022", lib: ["ES2023", "DOM", "DOM.Iterable"], module: "ESNext", moduleResolution: "Bundler",
      // Lo que un ejemplo da por hecho es `any`, y también lo que saca de ahí. `reactigoded` no hace falta decir
      // dónde está: como en una app, sale de `exports`, el de este mismo paquete.
      jsx: "react-jsx", strict: true, noImplicitAny: false, noEmit: true, skipLibCheck: true, types: [],
    },
    include: ["*"],
  }),
);

const ajenos = new Set();
let errores = compila();
for (let añadidos = 1; añadidos > 0; errores = compila()) {
  añadidos = 0;
  for (const { e, texto } of errores) {
    const [, nombre] = /^(?:Cannot find name|No value exists in scope for the shorthand property) '(\w+)'/.exec(texto) ?? [];
    const [, modulo] = /^Cannot find module '([^']+)'/.exec(texto) ?? [];
    const linea = nombre === undefined ? "" : declara(nombre);
    const conocido = linea.startsWith("import") ? !e.importa : DE_FUERA.includes(nombre) || !/^(?:[A-Z]|use[A-Z])/.test(nombre);
    if (nombre !== undefined && conocido && !e.pone.has(nombre)) {
      e.pone.set(nombre, linea);
      añadidos++;
    }
    if (modulo !== undefined && !modulo.startsWith("reactigoded") && !ajenos.has(modulo)) {
      ajenos.add(modulo);
      añadidos++;
    }
  }
  writeFileSync(join(taller, "ajenos.d.ts"), [...ajenos].map((m) => `declare module "${m}";\n`).join(""));
}
rmSync(taller, { recursive: true, force: true });

const deVerdad = errores.filter(({ e }) => e.donde !== undefined);
for (const { e, linea, texto } of deVerdad) {
  const [, fichero, desde] = /^(.*):(\d+)$/.exec(e.donde);
  console.error(`✗ ${fichero}:${Number(desde) + linea}  ${texto}`);
}
if (deVerdad.length > 0) console.error(`\n${deVerdad.length} error(es) en los ejemplos de la documentación.`);

const colados = ejemplos.filter((e) => e.donde === undefined && !errores.some((error) => error.e === e));
for (const { codigo } of colados) console.error(`✗ Este está mal a propósito y compila: ${codigo}`);

if (deVerdad.length + colados.length > 0) process.exit(1);
console.log(`✓ Los ${buenos.length} ejemplos de la documentación compilan, y los ${MALOS.length} mal escritos a propósito, no.`);
