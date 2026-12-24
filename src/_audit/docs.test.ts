/**
 * La documentación y los comentarios del código nombran solo lo que existe, y la documentación no se
 * deja ninguna clase ni ningún componente.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { toId } from "storybook/internal/csf";
import { describe, expect, it } from "vitest";
import { createGenerator } from "../tools/generator.ts";
import { STATIC_PREFIXES } from "../tools/staticSheets.ts";

const root = resolve(import.meta.dirname, "../..");
const lee = (ruta: string): string => readFileSync(join(root, ruta), "utf8");
const enDocs = (extension: string): string[] =>
  readdirSync(join(root, "docs")).filter((f) => f.endsWith(extension)).map((f) => `docs/${f}`);

const enSrc = readdirSync(join(root, "src"), { recursive: true, encoding: "utf8" }).map((f) => `src/${f.replaceAll("\\", "/")}`);

const paginas = ["README.md", ...enDocs(".mdx")];
const hojas = enSrc.filter((f) => f.startsWith("src/styles/") && f.endsWith(".css"));
/** Lo que se publica, sin las pruebas ni las historias. */
const codigo = enSrc.filter((f) => /^src\/(?:components|hooks|utils)\/.*\.tsx?$/.test(f) && !/\.(?:test|stories)\./.test(f));

const css = hojas
  .map(lee)
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "");

const congelados = JSON.parse(lee("src/_audit/public-api-names.json")) as {
  classes: string[];
  tokensTier2: string[];
  componentCustomProperties: string[];
  exports: Record<".", { values: string[] }>;
};
/** Con las animaciones, que también empiezan por `ig-`, y las dos marcas de `group-` y `peer-`, que no tienen estilo. */
const clases = new Set([
  ...[...css.matchAll(/(?:\.|@keyframes )((?:\\.|[\w-])+)/g)].map(([, c = ""]) => c.replaceAll("\\", "")),
  "ig-group",
  "ig-peer",
]);
const variables = new Set([
  ...[...css.matchAll(/(--ig-[\w-]+)(?=\s*[:{])/g)].map(([, v = ""]) => v),
  // Las de un componente no se declaran: se leen con un valor por defecto.
  ...[...css.matchAll(/var\(\s*(--ig-[\w-]+)\s*,/g)].map(([, v = ""]) => v),
]);

/**
 * Lo que nombra un texto, con cada `{a,b}` o `{a|b}` abierto en uno por valor. Un hueco sin valores
 * (`{color}`, `{1…12}`, un `*` o un guion al final) pasa a ser un comodín.
 */
function nombra(texto: string, patron: RegExp): string[] {
  const abre = (nombre: string): string[] => {
    const hueco = /\{([^}]*)\}/.exec(nombre);
    if (!hueco) return [nombre];
    const [todo, dentro = ""] = hueco;
    const valores = /[,|]/.test(dentro) && !dentro.includes("…") ? dentro.split(/\\?[,|]/).map((v) => v.trim()) : ["*"];
    return valores.flatMap((valor) => abre(nombre.replace(todo, valor)));
  };
  return [...new Set([...texto.matchAll(patron)].flatMap(([nombre]) => abre(nombre)))];
}

const existe = (nombre: string, nombres: Set<string>): boolean => {
  const limpio = nombre.replace(/[.:]+$/, "").replace(/-$/, "-*");
  if (!limpio.includes("*")) return nombres.has(limpio);
  // Pegado a una palabra, el comodín puede no poner nada: `--ig-shadow*` es también `--ig-shadow`.
  const comodin = new RegExp(`^${limpio.replace(/[.\\/+]/g, "\\$&").replace(/(?<=\w)\*/g, ".*").replace(/(?<!\.)\*/g, ".+")}$`);
  return [...nombres].some((otro) => comodin.test(otro));
};

/** El generador, con las opciones de los ejemplos. */
const { generate, prefixes } = createGenerator(
  { utilities: lee("src/styles/igoded-utilities.css"), tokens: lee("src/styles/igoded-tokens.css") },
  { screens: { tablet: "56rem" }, colors: ["acme"] },
);
/** `ig-p-13` no está en la hoja, pero sale con el plugin. */
const seHace = (clase: string): boolean => generate([clase]).unknown.size === 0;

const comentarios = (texto: string): string => [...texto.matchAll(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/ .*/g)].join("\n");

describe.each([...paginas, ...hojas, ...codigo])("%s", (fichero) => {
  const texto = paginas.includes(fichero) ? lee(fichero) : comentarios(lee(fichero));

  it("solo nombra clases que existen", () => {
    const nombradas = nombra(texto, /(?<![\w-])ig-(?:[\w./*-]|\{[^}\n]*\})*/g)
      // Las marcas admiten un nombre tuyo: `ig-group/menu`.
      .map((c) => c.replace(/^(ig-(?:group|peer))\/.+$/, "$1"));
    expect(nombradas.filter((c) => c !== "ig-*" && c !== "ig-" && !existe(c, clases) && !seHace(c))).toEqual([]);
  });

  it("solo nombra variables que existen", () => {
    const nombradas = nombra(texto, /--ig-(?:[\w*-]|\{[^}\n]*\})*/g);
    // `--ig-acme` es, en los ejemplos, un color de quien usa la librería, y la otra, la de su texto.
    const deEjemplo = ["--ig-*", "--ig-", "--ig-acme", "--ig-text-on-acme"];
    expect(nombradas.filter((v) => !deEjemplo.includes(v) && !existe(v, variables))).toEqual([]);
  });
});

it("lo que se importa de `reactigoded` en la documentación, el paquete lo exporta", () => {
  const { exports } = JSON.parse(lee("package.json")) as { exports: Record<string, unknown> };
  const exportado = Object.keys(exports)
    .flatMap((ruta) => (ruta.includes("*") ? STATIC_PREFIXES.map((hoja) => ruta.replace("*", hoja)) : [ruta]))
    .map((ruta) => ruta.replace(".", "reactigoded"));
  const importado = [...paginas, ...hojas, ...codigo].flatMap((fichero) =>
    [...lee(fichero).matchAll(/["'](reactigoded(?:\/[\w./-]+)?)(?:\?\w+)?["']/g)].map(([, ruta = ""]) => ruta),
  );
  expect(importado.length).toBeGreaterThan(20);
  expect(importado.filter((ruta) => !exportado.includes(ruta))).toEqual([]);
});

describe("DesignTokens.mdx nombra, por su nombre o por su familia,", () => {
  const nombradas = nombra(lee("docs/DesignTokens.mdx"), /--ig-(?:[\w*-]|\{[^}\n]*\})*/g)
    // `--ig-*` y `--ig-{cardinal}` valdrían para cualquiera.
    .filter((v) => !["--ig-*", "--ig-"].includes(v));
  const calla = (variable: string): boolean => !nombradas.some((nombre) => existe(nombre, new Set([variable])));

  it("todas las variables estables", () => {
    expect([...congelados.tokensTier2, ...congelados.componentCustomProperties].filter(calla)).toEqual([]);
  });

  it("todas las de `tokens.css`, menos tres que son de dentro", () => {
    const hoja = lee("src/styles/igoded-tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const declaradas = new Set([...hoja.matchAll(/(--ig-[\w-]+):/g)].map(([, nombre = ""]) => nombre));
    expect([...declaradas].filter(calla).sort()).toEqual(["--ig-input-min-text-size", "--ig-line-end", "--ig-toned"]);
  });
});

it("CSSAPI.mdx nombra todas las clases de los componentes", () => {
  // Las que explican el convenio (`ig-{componente}-{parte}`) valen para cualquiera: no cuentan.
  const nombradas = nombra(lee("docs/CSSAPI.mdx"), /(?<![\w-])ig-(?:[\w./*-]|\{[^}\n]*\})*/g).filter((c) => /^ig-[a-z]/.test(c));
  const comodines = nombradas.filter((c) => c.includes("*") || c.endsWith("-"));
  const dicha = (clase: string): boolean => nombradas.includes(clase) || comodines.some((c) => existe(c, new Set([clase])));
  expect(congelados.classes.filter((clase) => !dicha(clase))).toEqual([]);
});

describe("los prefijos de CSSAPI.mdx", () => {
  const seccion = lee("docs/CSSAPI.mdx").split(/^## /m).find((s) => s.startsWith("Clases con prefijo")) ?? "";
  const nombrados = [...seccion.matchAll(/`([^`\s]+):`/g)].map(([, prefijo = ""]) => prefijo);

  it("existen", () => {
    expect(nombrados.length).toBeGreaterThan(100);
    expect([...generate(nombrados.map((prefijo) => `${prefijo}:ig-flex`)).unknown.keys()]).toEqual([]);
  });

  it("son todos", () => {
    // `max-` vale con todos los anchos: se dice una vez.
    expect(prefixes.filter((prefijo) => !/^@?max-/.test(prefijo) && !nombrados.includes(prefijo))).toEqual([]);
  });

  it("y las hojas ya hechas, en el orden en que se cargan", () => {
    const parrafo = /^Son estas[^]*?\n\n/m.exec(seccion)?.[0] ?? "";
    expect([...parrafo.matchAll(/`([\w-]+)\.css`/g)].map(([, hoja]) => hoja)).toEqual(STATIC_PREFIXES);
  });
});

/** El título de cada página del catálogo, y su dirección en igoded.es. */
const titulos = [
  ...enDocs(".mdx").map((f) => /<Meta title="([^"]+)"/.exec(lee(f))?.[1]),
  ...enSrc.filter((f) => f.endsWith(".stories.tsx")).map((f) => /^ {2}title: "([^"]+)"/m.exec(lee(f))?.[1]),
].filter((titulo) => titulo !== undefined);
const direccion = (titulo: string): string => `https://igoded.es/?path=/docs/${toId(titulo, "Docs")}`;

const decisiones = readdirSync(join(root, "docs/decisions")).map((f) => `docs/decisions/${f}`);

describe.each(["README.md", "CONTRIBUTING.md", "SECURITY.md", ...enDocs(".mdx"), ...enDocs(".md"), ...decisiones])("los enlaces de %s", (pagina) => {
  const sinCodigo = lee(pagina).replace(/```[\s\S]*?```|``.*?``|`[^`\n]*`/g, "");
  const destinos = [...sinCodigo.matchAll(/\]\(([^)\s]+)\)/g)].map(([, destino = ""]) => destino);

  it("llevan a páginas del catálogo que existen", () => {
    const direcciones = new Set(titulos.map(direccion));
    const enlazadas = destinos.map((d) => d.replace(/^\?path=/, "https://igoded.es/$&")).filter((d) => d.includes("?path="));
    expect(enlazadas.filter((d) => !direcciones.has(d))).toEqual([]);
  });

  it("llevan a ficheros del repo que existen", () => {
    const rutas = destinos
      .map((d) => d.replace("https://github.com/ivangc1/reactigoded/blob/main/", "/").replace(/#.*$/, ""))
      .filter((d) => d !== "" && !/^(?:[a-z]+:|\?path=)/.test(d));
    // En la web, un enlace relativo no lleva al repo.
    if (pagina.endsWith(".mdx")) expect(rutas.filter((ruta) => !ruta.startsWith("/"))).toEqual([]);
    const enDisco = (ruta: string): string => (ruta.startsWith("/") ? join(root, ruta) : join(root, dirname(pagina), ruta));
    expect(rutas.filter((ruta) => !existsSync(enDisco(ruta)))).toEqual([]);
  });
});

it("el README enlaza la página de cada componente, con su nombre", () => {
  const readme = lee("README.md");
  const componentes = titulos.map((t) => /^Componentes\/(\w+)$/.exec(t)?.[1]).filter((nombre) => nombre !== undefined);
  const falta = componentes.filter((nombre) => !readme.includes(`[${nombre}](${direccion(`Componentes/${nombre}`)})`));
  expect(falta).toEqual([]);
  expect(componentes.length).toBeGreaterThan(30);
});

it("la página de cada componente enseña sus props y las de sus partes", () => {
  const metas = enSrc
    .filter((f) => f.endsWith(".stories.tsx"))
    .map((f) => /^const meta = \{[\s\S]*?^\}/m.exec(lee(f))?.[0] ?? "")
    .join("\n");
  const enseñados = [...metas.matchAll(/^ {2}(?:component: (\w+)|subcomponents: \{([^}]*)\})/gm)].flatMap(([, uno, partes]) =>
    uno === undefined ? (partes ?? "").split(",").map((p) => p.trim()) : [uno],
  );
  const componentes = congelados.exports["."].values.filter((nombre) => /^[A-Z]/.test(nombre));
  expect(componentes.length).toBeGreaterThan(80);
  expect(componentes.filter((nombre) => !enseñados.includes(nombre))).toEqual([]);
});

it("una historia con varias palabras dice cómo se llama", () => {
  // Sin `name`, Storybook separa las del código: «Solo Lo Cierra El Boton».
  const historias = enSrc
    .filter((f) => f.endsWith(".stories.tsx"))
    .flatMap((f) => [...lee(f).matchAll(/^export const ([A-Z]\w+): Story(?:Obj)? = \{\s*(name: ")?/gm)]);
  expect(historias.length).toBeGreaterThan(200);
  expect(historias.filter(([, nombre, name]) => /[a-z][A-Z]/.test(nombre ?? "") && !name).map(([, nombre]) => nombre)).toEqual([]);
});

it("Spacing.mdx enseña todos los pasos, y ninguno más", () => {
  const pasos = [...lee("src/styles/igoded-tokens.css").matchAll(/^\s+--ig-space-(\d[\d-]*):/gm)].map(([, paso]) => paso);
  const [, lista = ""] = /\{\[([\s\S]*?)\]\.map\(\(paso\)/.exec(lee("docs/Spacing.mdx")) ?? [];
  expect([...lista.matchAll(/"([\d-]+)"/g)].map(([, paso]) => paso)).toEqual(pasos);
});
