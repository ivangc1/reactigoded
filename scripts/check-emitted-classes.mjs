#!/usr/bin/env node
/**
 * check-emitted-classes.mjs — toda clase y toda variable que pintan los componentes está en la
 * lista de nombres públicos.
 *
 * `check-public-api-names.mjs` mira que de esa lista no desaparezca nada. Este mira lo contrario:
 * un nombre que sale en el DOM se acaba usando, y si no está en la lista nadie ha decidido
 * mantenerlo.
 *
 * Se miran las cadenas del JS, no las clases de las hojas: casi todas esas son utilidades, que
 * las escribe quien usa la librería.
 *
 * Una con prefijo (`hover:ig-shadow-lg`) no está nunca en la lista: su estilo no viene en
 * `design.css`, así que un componente se vería a medias. Ese estado va en su clase, en
 * `igoded-components.css`.
 *
 * Una clase compuesta (`` `ig-table-${layout}` ``) se desarrolla con los tipos: si `layout` es una
 * unión de literales, salen todos sus nombres. Si no lo es, falla, porque nadie sabe qué clases
 * salen de ahí. Solo cuenta el hueco que cae dentro del nombre: el de
 * `` `.ig-chip[data-n="${n}"]` `` no cambia ninguna clase. Escrita con un `+` (`"ig-table-" + layout`),
 * falla siempre.
 *
 * `npm run test:emitted-classes`, en `verify:unit` y en `verify.yml`. Lee lo que entra en el build
 * (`tsconfig.build.json`); no necesita `dist/`. Sale con 1 si falta un nombre o si no puede
 * desarrollar alguno.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, relative, join, sep } from "node:path";
import * as ts from "typescript/ast";
import { TypeFlags } from "typescript/sync";
import { getTsApi } from "./lib/ts-api.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Ruta relativa al repo, con `/`. El compilador da `C:/…/src/X.tsx` también en Windows, donde
 * `root` lleva `\`: sin convertirlas no casaría ningún fichero.
 */
const rutaRepo = (fileName) => relative(root, fileName).split(sep).join("/");

/** Lo que pinta el JS y no es público, con su razón. Hoy, nada. */
const EXCLUSIONES = new Map([]);

const cfgPath = join(root, "tsconfig.build.json");
const snapshot = getTsApi().createSnapshot({ openProjects: [cfgPath] });
const project = snapshot.getConfiguredProject(cfgPath);
const erroresConfig = project ? project.program.getConfigFileParsingDiagnostics() : [];
if (!project || erroresConfig.length > 0) {
  console.error(
    `✖ emitted-classes: no se pudo abrir ${cfgPath} como proyecto` +
      (erroresConfig.length > 0 ? ` (${erroresConfig.map((d) => `TS${String(d.code)}: ${d.text}`).join("; ")})` : ""),
  );
  process.exit(1);
}
const program = project.program;
const checker = project.checker;

/** `ig-…`, con sus prefijos si los lleva. Detrás de `--` no es una clase, sino una variable. */
const TOKEN_CLASE = /(?<!-)\b(?:[\w-]+:)*ig-[a-z0-9]+(?:-[a-z0-9]+)*/g;
const TOKEN_PROP = /--ig-[a-z0-9]+(?:-[a-z0-9]+)*/g;
/** El literal previo termina a mitad de un token de clase. */
const CORTADO = /(?:^|[\s"'`.:[])ig-[a-z0-9-]*$/;

/** @type {Map<string, string>} nombre → primer sitio donde se emite */
const clases = new Map();
/** @type {Map<string, string>} */
const props = new Map();
/** @type {string[]} */
const noDerivables = [];

const sitio = (sf, node) =>
  `${rutaRepo(sf.fileName)}:${String(sf.getLineAndCharacterOfPosition(node.getStart()).line + 1)}`;

function cosechar(texto, sf, node) {
  for (const m of texto.matchAll(TOKEN_CLASE)) if (!clases.has(m[0])) clases.set(m[0], sitio(sf, node));
  for (const m of texto.matchAll(TOKEN_PROP)) if (!props.has(m[0])) props.set(m[0], sitio(sf, node));
}

/** Cadenas posibles de una expresión, o `null` si el tipo no es finito. */
function expandir(expr) {
  const salida = [];
  const visitar = (ty) => {
    if (ty.isUnionType()) {
      ty.getTypes().forEach(visitar);
      return;
    }
    if (ty.isStringLiteralType()) {
      salida.push(ty.value);
      return;
    }
    // Sin valor no hay sufijo: queda el nombre base, que también tiene que estar en la lista.
    if (ty.flags & (TypeFlags.Undefined | TypeFlags.Null)) {
      salida.push("");
      return;
    }
    salida.push(null);
  };
  visitar(checker.getTypeAtLocation(expr));
  return salida.includes(null) ? null : salida;
}

let ficherosEscaneados = 0;

// Por el nombre, antes de pedir el árbol: así no se traen los de `lib.*.d.ts` y `@types`.
for (const fileName of program.getSourceFileNames()) {
  if (!rutaRepo(fileName).startsWith("src/")) continue;
  const sf = program.getSourceFile(fileName);
  if (!sf || sf.isDeclarationFile) continue;
  ficherosEscaneados++;

  const visitar = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (node.text.includes("ig-")) cosechar(node.text, sf, node);
      if (ts.isBinaryExpression(node.parent) && node.parent.operatorToken.kind === ts.SyntaxKind.PlusToken && CORTADO.test(node.text)) {
        noDerivables.push(`${sitio(sf, node)}  ${node.parent.getText().replace(/\s+/g, " ").slice(0, 80)}`);
      }
    } else if (ts.isTemplateExpression(node)) {
      let variantes = [node.head.text];
      let previo = node.head.text;
      let ok = true;
      for (const span of node.templateSpans) {
        const valores = expandir(span.expression);
        if (valores === null) {
          if (CORTADO.test(previo)) {
            noDerivables.push(
              `${sitio(sf, node)}  ${node.getText().replace(/\s+/g, " ").slice(0, 80)}`,
            );
            ok = false;
            break;
          }
          // Fuera de un nombre: se cuenta lo que va hasta aquí y se sigue con lo de después.
          cosechar(variantes.join("\n"), sf, node);
          variantes = [span.literal.text];
          previo = span.literal.text;
          continue;
        }
        const nuevas = [];
        for (const base of variantes) for (const v of valores) nuevas.push(base + v + span.literal.text);
        variantes = nuevas;
        previo = span.literal.text;
      }
      if (ok) cosechar(variantes.join("\n"), sf, node);
    }
    node.forEachChild(visitar);
  };
  visitar(sf);
}

if (ficherosEscaneados === 0 || clases.size === 0) {
  console.error(
    `✖ emitted-classes: ${String(ficherosEscaneados)} fichero(s) de src/ y ${String(clases.size)} ` +
      `clase(s): no ha encontrado nada que mirar. ¿Ha cambiado tsconfig.build.json?`,
  );
  process.exit(1);
}

const freeze = JSON.parse(readFileSync(join(root, "src/_audit/public-api-names.json"), "utf8"));
const congeladas = new Set(freeze.classes);
const congeladasProps = new Set(freeze.componentCustomProperties ?? []);

const clasesFuera = [...clases.keys()].filter((n) => !congeladas.has(n) && !EXCLUSIONES.has(n)).sort();
const propsFuera = [...props.keys()].filter((n) => !congeladasProps.has(n) && !EXCLUSIONES.has(n)).sort();

const problemas = clasesFuera.length + propsFuera.length + noDerivables.length;

if (problemas === 0) {
  console.log(
    `✓ emitted-classes: ${String(clases.size)} clases + ${String(props.size)} custom-props emitidas ` +
      `por JS en ${String(ficherosEscaneados)} ficheros de src/, todas cubiertas por el freeze` +
      (EXCLUSIONES.size > 0 ? ` (+${String(EXCLUSIONES.size)} exclusión(es) declarada(s))` : "") +
      `. 0 ensamblajes no derivables.`,
  );
  process.exit(0);
}

console.error(`\n✖ emitted-classes: ${String(problemas)} problema(s).\n`);

if (clasesFuera.length > 0) {
  console.error(`  ${String(clasesFuera.length)} clase(s) que el DS EMITE y el freeze no cubre:\n`);
  for (const n of clasesFuera) console.error(`    − .${n}    ← ${clases.get(n) ?? "?"}`);
  console.error("");
}
if (propsFuera.length > 0) {
  console.error(`  ${String(propsFuera.length)} custom propert(y|ies) emitida(s) sin congelar:\n`);
  for (const n of propsFuera) console.error(`    − ${n}    ← ${props.get(n) ?? "?"}`);
  console.error("");
}
if (noDerivables.length > 0) {
  console.error(`  ${String(noDerivables.length)} ensamblaje(s) de clase NO derivable(s):\n`);
  for (const s of noDerivables) console.error(`    − ${s}`);
  console.error("");
}

console.error(
  `Un nombre que sale en el DOM se acaba usando. Tres salidas:\n` +
    `  (a) es público: añádelo a src/_audit/public-api-names.json;\n` +
    `  (b) no lo es: ponlo en EXCLUSIONES de este fichero, con su razón;\n` +
    `  (c) deja de pintarlo.\n\n` +
    `Si lo que falla es una clase compuesta, acota el tipo de la expresión a una unión de\n` +
    `literales, o escribe el nombre entero.`,
);
process.exit(1);
