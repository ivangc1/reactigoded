#!/usr/bin/env node
/**
 * check-public-api-signatures.mjs — ninguna firma publicada cambia sin que se vea en el PR.
 *
 * `check-public-api-exports.mjs` guarda los NOMBRES que se exportan. Quitar una prop, estrechar un
 * tipo o cambiar un valor de una unión los deja a todos en su sitio y rompe igual a quien usa la
 * librería. Las fixtures tampoco lo ven, salvo que usen justo esa prop.
 *
 * Aquí se guardan los `.d.ts` a los que se llega desde `exports`, sin comentarios ni espacios, en
 * `src/_audit/public-api-signatures.txt`. Y, del `.js` de cada uno, lo que vale cada prop si no se
 * dice: los tipos no lo cuentan, y cambiarlo cambia las páginas de quien no la escribe. Tocar un
 * comentario no molesta; añadir, quitar o cambiar una prop, sí: el gate enseña las líneas, y al
 * guardarlas (`-- --seed`) quedan en el diff del PR, donde se decide si la versión es mayor, menor o
 * de parche.
 *
 * Corre después de `npm run build`: lee `dist/`. Con `--root <dir>`, el de otro paquete: así lo prueba
 * `src/_audit/public-api-signatures.test.ts`.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { SyntaxKind, createScanner, isFunctionDeclaration, isIdentifier, isObjectBindingPattern, isVariableStatement } from "typescript/ast";
import { parseSourceFile } from "./lib/ts-api.mjs";

const { values: opciones } = parseArgs({ options: { root: { type: "string" }, seed: { type: "boolean" } } });
const root = resolve(opciones.root ?? join(import.meta.dirname, ".."));
const GUARDADO = "src/_audit/public-api-signatures.txt";
const SEMBRAR = "npm run test:public-api-signatures -- --seed";

/** Los `.d.ts` que nombra `exports`, a cualquier profundidad. */
function entradas(valor) {
  if (typeof valor === "string") return valor.endsWith(".d.ts") ? [join(root, valor)] : [];
  return Object.values(valor ?? {}).flatMap(entradas);
}

/**
 * Las líneas con código de un `.d.ts`. Lo que va entre comillas no se toca, que un espacio de más es otro valor: solo se
 * pone en una línea, con los saltos escritos `\n`. Qué props desestructura una función es cosa suya: el contrato es el
 * tipo que va detrás.
 */
function lineas(codigo) {
  const scanner = createScanner(true);
  scanner.setText(codigo);
  /** Por cada llave abierta, si es la de un `${`: detrás de la que la cierra sigue el texto. */
  const llaves = [];
  let texto = "";
  for (let trozo = scanner.scan(); trozo !== SyntaxKind.EndOfFile; trozo = scanner.scan()) {
    if (trozo === SyntaxKind.CloseBraceToken && llaves.pop()) trozo = scanner.reScanTemplateToken(false);
    if (trozo === SyntaxKind.OpenBraceToken) llaves.push(false);
    if (trozo === SyntaxKind.TemplateHead || trozo === SyntaxKind.TemplateMiddle) llaves.push(true);
    const delante = codigo.slice(scanner.getTokenFullStart(), scanner.getTokenStart()).replace(/\/\*[^]*?\*\/|\/\/.*/g, "");
    if (delante) texto += delante.includes("\n") ? "\n" : " ";
    texto += scanner.getTokenText().replace(/\r?\n/g, "\\n");
  }
  return texto
    .trim()
    .split("\n")
    .map((linea) => linea.replace(/^(export declare function [^(]+\()\{.*?\}(?=: )/, "$1{…}"));
}

/**
 * Lo que vale cada prop si no se dice, en los componentes de un `.js`: `Button: size = "md"`. Es lo que se desestructura con
 * un valor, en los parámetros o de ellos; lo que se decide más adentro (`type ?? "button"`) no sale. Cuentan también los
 * componentes que no se exportan, que son los que hay detrás de uno que sí. En orden alfabético: el suyo da igual.
 */
function valores(ruta) {
  const suyos = [];
  for (const funcion of parseSourceFile(ruta, readFileSync(ruta, "utf8")).statements) {
    if (!isFunctionDeclaration(funcion) || !/^[A-Z]/.test(funcion.name?.text ?? "")) continue;
    const recibe = funcion.parameters.map(({ name }) => name);
    const enteros = recibe.filter(isIdentifier).map(({ text }) => text);
    const sacados = funcion.body.statements
      .filter(isVariableStatement)
      .flatMap(({ declarationList }) => declarationList.declarations)
      .filter(({ initializer }) => initializer && isIdentifier(initializer) && enteros.includes(initializer.text))
      .map(({ name }) => name);
    for (const { elements } of [...recibe, ...sacados].filter(isObjectBindingPattern)) {
      for (const { propertyName, name, initializer } of elements) {
        if (initializer) suyos.push(`${funcion.name.text}: ${(propertyName ?? name).text} = ${lineas(initializer.getText()).join(" ")}`);
      }
    }
  }
  return suyos.sort();
}

/** @type {Map<string, string[]>} */
const ficheros = new Map();
const cola = entradas(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).exports);
while (cola.length > 0) {
  const ruta = cola.pop();
  const nombre = relative(root, ruta).replaceAll("\\", "/");
  if (ficheros.has(nombre)) continue;
  if (!existsSync(ruta)) {
    console.error(`✖ public-api-signatures: no existe ${nombre}. ¿Falta \`npm run build\`?`);
    process.exit(1);
  }
  const suyas = lineas(readFileSync(ruta, "utf8"));
  ficheros.set(nombre, suyas);
  const js = ruta.replace(/\.d\.ts$/, ".js");
  const porDefecto = existsSync(js) ? valores(js) : [];
  if (porDefecto.length > 0) ficheros.set(nombre.replace(/\.d\.ts$/, ".js"), porDefecto);
  for (const [, , otro] of suyas.join("\n").matchAll(/(?:from|import\(|^import) ?(["'])(\.[^"']+)\1/gm)) {
    cola.push(join(dirname(ruta), otro.replace(/\.js$/, ".d.ts")));
  }
}

const hoy = [...ficheros]
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .flatMap(([nombre, suyas]) => [`// ${nombre}`, ...suyas, ""])
  .join("\n");

if (opciones.seed) {
  writeFileSync(join(root, GUARDADO), hoy);
  console.log(`✓ public-api-signatures: guardadas las firmas de ${String(ficheros.size)} ficheros.`);
  process.exit(0);
}

if (!existsSync(join(root, GUARDADO))) {
  console.error(`✖ public-api-signatures: falta ${GUARDADO}. Se escribe con \`${SEMBRAR}\`.`);
  process.exit(1);
}
const guardado = readFileSync(join(root, GUARDADO), "utf8").replaceAll("\r\n", "\n");
if (guardado === hoy) {
  console.log(`✓ public-api-signatures: sin cambios en ${String(ficheros.size)} ficheros.`);
  process.exit(0);
}

const antes = new Map(
  guardado.split("\n\n").filter(Boolean).map((trozo) => {
    const [nombre = "", ...suyas] = trozo.trim().split("\n");
    return [nombre.slice(3), suyas];
  }),
);
console.error("✖ public-api-signatures: ha cambiado lo que se publica.\n");
for (const nombre of [...new Set([...antes.keys(), ...ficheros.keys()])].sort()) {
  const quitadas = [...(antes.get(nombre) ?? [])];
  const ahora = ficheros.get(nombre) ?? [];
  if (quitadas.join("\n") === ahora.join("\n")) continue;
  const nuevas = ahora.filter((linea) => {
    const i = quitadas.indexOf(linea);
    if (i >= 0) quitadas.splice(i, 1);
    return i < 0;
  });
  console.error(`  ${nombre}`);
  for (const linea of quitadas) console.error(`    − ${linea}`);
  for (const linea of nuevas) console.error(`    + ${linea}`);
  if (quitadas.length + nuevas.length === 0) console.error("    (las mismas líneas, en otro orden)");
}
console.error(
  `\nSi es lo que quieres, guárdalas con \`${SEMBRAR}\` y cuéntalo en el CHANGELOG.\n` +
    "Quitar o cambiar algo pide una versión mayor; añadir algo opcional, una menor.",
);
process.exit(1);
