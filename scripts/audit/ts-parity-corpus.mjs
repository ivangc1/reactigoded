/**
 * ts-parity-corpus.mjs — corpus de PARIDAD del gate `@server-safe` entre TypeScript 6.0.3 y 7.1.
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * El gate (`scripts/check-server-safe-markers.mjs`) se portó de la API clásica de TypeScript 6 a la de 7.1
 * (`typescript/ast` + `typescript/sync`, vía `scripts/lib/ts-api.mjs`). La suite heredada no notó nada de lo
 * que cambió por debajo: tres formas del AST (huecos de array-binding, `<T>x`, fase del import) y el parser
 * JSDoc, que en 7.1 deja de emitir el tag dentro de un bloque ``` del JSDoc. Este corpus congela, por entrada,
 * el veredicto MEDIDO con el gate ORIGINAL (8dc07b5, el último sobre la API clásica) en TypeScript 6.0.3, y
 * `src/_audit/server-safe-ts-parity.test.ts` pasa cada entrada por el gate portado con una regla de paridad
 * explícita. Es la prueba que hay que pasar ANTES de aceptar otra versión de `typescript`: el guard de
 * `scripts/lib/ts-api.mjs` solo admite la major.minor validada.
 *
 * ─── Qué se mide (la MISMA normalización para el oráculo y para el port) ───
 * Por entrada: `checkSourceFile` (regla@línea de cada violación) y las refs dinámicas que recolecta,
 * `isContentServerSafeMarked` (o el error del gate, sin la ruta ni la pedagogía), `extractModuleReferences`
 * y `markerNearMissLines`. El texto `detail` de las violaciones NO entra: el port puede redactarlo distinto
 * sin cambiar el veredicto, y el oráculo ya no se puede re-redactar.
 *
 * ─── Contrato de invocación ─────────────────────────────────────────────
 * • Como módulo: `measureGate({ gate, parse }, entry)` y `cliDecision(verdict)`; los importa el test.
 * • Como CLI, re-congela el campo `expect` de cada entrada contra un checkout de 8dc07b5 con su
 *   node_modules (TypeScript 6.0.3), que solo se LEE:
 *       node scripts/audit/ts-parity-corpus.mjs --freeze <checkout-de-8dc07b5>
 *   (p. ej. `git worktree add ../rg-8dc07b5 8dc07b5` y `npm ci` dentro). Antes de medir comprueba que
 *   `typescript` es 6.0.3 y que el gate es el original (sha256). Para añadir una entrada: añádela al JSON
 *   sin `expect`, re-congela y revisa el diff antes de commitear.
 * • Entrada con `twin`: sintaxis que TypeScript 6.0.3 no parsea (`import source`, TS1005), cuyo veredicto
 *   en 6.0.3 sería un artefacto del error de parseo. Se mide su gemelo (mismo largo, mismas líneas,
 *   parseable en 6.0.3: `source ` se sustituye por un comentario de 7 caracteres) y el test pasa el
 *   `content` original por el port.
 * • Fallback: ERROR (exit 1) si el checkout no es el oráculo esperado o falta el argumento.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Ruta del corpus (fixture de `src/_audit`: fuera del paquete, del typecheck, del lint y del gate CLI). */
export const CORPUS_PATH = join(REPO_ROOT, "src/_audit/fixtures/server-safe-ts-parity/corpus.json");

/** Oráculo: el gate de 8dc07b5 (rc.3 + #149) sobre TypeScript 6.0.3. */
export const ORACLE = Object.freeze({
  commit: "8dc07b507273b582c5d4de1be4018ef73eaee807",
  typescript: "6.0.3",
  gateSha256: "aae341deda812c5a706ed598b6e2de22ef643554d7dcb73afe62cd80a7c30fde",
});

// Error normalizado: clase + mensaje sin la ruta, cortado tras "(línea N)" (lo que sigue es pedagogía, no
// veredicto). Un TypeError del gate (p. ej. un nodo con otra forma) queda con sus primeros 160 caracteres.
function errorText(error, relPath) {
  const name = error instanceof Error ? error.constructor.name : typeof error;
  const message = (error instanceof Error ? error.message : String(error)).split(relPath).join("<file>");
  const head = /^[^]*?\(líneas? [^)]*\)/u.exec(message)?.[0] ?? message.slice(0, 160);
  return `${name}: ${head}`;
}

function attempt(fn, relPath) {
  try {
    return fn();
  } catch (error) {
    return { error: errorText(error, relPath) };
  }
}

const refFields = ({ specifier, kind, modulePos }) => ({ specifier, kind, modulePos });

/**
 * Veredicto normalizado del gate para UNA entrada. `gate` es el módulo del gate (original o portado) y
 * `parse(relPath, text)` el parser de la versión de TypeScript correspondiente.
 */
export function measureGate({ gate, parse }, { relPath, content }) {
  const dynamicRefs = [];
  const check = attempt(
    () =>
      gate
        .checkSourceFile(content, relPath, undefined, dynamicRefs)
        .map((v) => `${v.rule}@${v.line === undefined ? "-" : String(v.line)}`),
    relPath,
  );
  const marked = attempt(() => gate.isContentServerSafeMarked(content, relPath), relPath);
  let sourceFile;
  let parseError;
  try {
    sourceFile = parse(relPath, content);
  } catch (error) {
    parseError = { error: errorText(error, relPath) };
  }
  const refs = parseError ?? attempt(() => gate.extractModuleReferences(sourceFile).map(refFields), relPath);
  const nearMiss = parseError ?? attempt(() => gate.markerNearMissLines(sourceFile), relPath);
  return { check, dynRefs: dynamicRefs.map(refFields), marked, refs, nearMiss };
}

/**
 * Lo que haría el CLI (`npm run test:server-safe-markers`) con ESTE fichero, sin el grafo de imports:
 *   "rechaza"   — la detección del marker (o el near-miss) lanza → exit 1;
 *   "audita"    — marcado: se audita su contenido (`check`);
 *   "near-miss" — no marcado y con near-miss → exit 1 (fail-closed);
 *   "salta"     — no marcado y sin near-miss → no se audita.
 * El CLI solo consulta el near-miss en ficheros NO marcados: las líneas de near-miss de un fichero marcado
 * (o cuya detección lanza) no deciden nada.
 */
export function cliDecision(verdict) {
  if (typeof verdict.marked !== "boolean") return "rechaza";
  if (verdict.marked) return "audita";
  if (!Array.isArray(verdict.nearMiss)) return "rechaza";
  return verdict.nearMiss.length > 0 ? "near-miss" : "salta";
}

// Una entrada por línea: los diffs del corpus se leen entrada a entrada.
function formatCorpus(corpus) {
  const { entries, ...head } = corpus;
  const headJson = JSON.stringify(head, null, 2).replace(/\n\}$/u, "");
  return `${headJson},\n  "entries": [\n${entries.map((e) => `    ${JSON.stringify(e)}`).join(",\n")}\n  ]\n}\n`;
}

function freeze(checkoutArg) {
  const root = resolve(checkoutArg);
  const gatePath = join(root, "scripts/check-server-safe-markers.mjs");
  const tsVersion = JSON.parse(readFileSync(join(root, "node_modules/typescript/package.json"), "utf8")).version;
  const gateSha = createHash("sha256").update(readFileSync(gatePath)).digest("hex");
  if (tsVersion !== ORACLE.typescript || gateSha !== ORACLE.gateSha256) {
    throw new Error(
      `[ts-parity] ${root} no es el oráculo: typescript ${tsVersion} (se espera ${ORACLE.typescript}), gate ` +
        `sha256 ${gateSha.slice(0, 12)}… (se espera ${ORACLE.gateSha256.slice(0, 12)}…, el de ${ORACLE.commit.slice(0, 7)}).`,
    );
  }
  const ts = createRequire(join(root, "package.json"))("typescript");
  const scriptKind = (p) =>
    p.endsWith(".tsx") ? ts.ScriptKind.TSX : p.endsWith(".jsx") ? ts.ScriptKind.JSX : /\.[mc]?js$/u.test(p) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const parse = (relPath, text) => ts.createSourceFile(relPath, text, ts.ScriptTarget.Latest, true, scriptKind(relPath));
  return import(pathToFileURL(gatePath).href).then((gate) => {
    const corpus = JSON.parse(readFileSync(CORPUS_PATH, "utf8"));
    for (const entry of corpus.entries) {
      if (entry.twin !== undefined && entry.twin.length !== entry.content.length) {
        throw new Error(`[ts-parity] ${entry.name}: el gemelo debe tener el mismo largo que el contenido.`);
      }
      entry.expect = measureGate({ gate, parse }, { relPath: entry.relPath, content: entry.twin ?? entry.content });
    }
    corpus.oracle = { ...ORACLE };
    writeFileSync(CORPUS_PATH, formatCorpus(corpus));
    return corpus.entries.length;
  });
}

// Mismo criterio que el gate: `pathToFileURL` normaliza argv[1] relativo o absoluto al file URL del módulo.
const isCliEntry = process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isCliEntry) {
  const i = process.argv.indexOf("--freeze");
  const checkout = i >= 0 ? process.argv[i + 1] : undefined;
  if (checkout === undefined) {
    console.error("uso: node scripts/audit/ts-parity-corpus.mjs --freeze <checkout-de-8dc07b5>");
    process.exit(1);
  }
  try {
    const n = await freeze(checkout);
    console.log(`✓ ts-parity: ${String(n)} entradas congeladas con el gate de ${ORACLE.commit.slice(0, 7)} sobre TypeScript ${ORACLE.typescript}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
