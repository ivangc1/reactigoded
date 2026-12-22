/**
 * server-safe-ts-parity.test.ts — corpus de PARIDAD del gate `@server-safe` entre TypeScript 6.0.3 y 7.1.
 *
 * El gate se portó de la API clásica de TypeScript 6 a `typescript/ast` + `typescript/sync` (7.1). Cada
 * entrada de `fixtures/server-safe-ts-parity/corpus.json` lleva el veredicto MEDIDO con el gate ORIGINAL
 * (8dc07b5) sobre TypeScript 6.0.3 (`node scripts/audit/ts-parity-corpus.mjs --freeze <checkout-de-8dc07b5>`).
 * Aquí cada entrada pasa por el gate PORTADO con la misma normalización (`measureGate`) y se aplica la regla
 * de paridad. Es la prueba que hay que pasar antes de aceptar otra versión de `typescript`: el guard de
 * `scripts/lib/ts-api.mjs` solo admite la major.minor validada (7.1) hasta que este corpus pase con la nueva.
 *
 * REGLA DE PARIDAD, por entrada:
 *   1. `check` (regla@línea de cada violación), refs dinámicas y `extractModuleReferences`: IGUALES.
 *   2. Decisión del CLI sobre el fichero (`cliDecision`): IGUAL, con UNA excepción fail-closed. Lo que
 *      TypeScript 6.0.3 marcaba ("audita") el port puede rechazarlo como near-miss, nunca saltarlo en silencio.
 *      Es el marker en línea propia dentro de un bloque ``` del JSDoc (o tras un ``` sin cerrar): el parser de
 *      7.1 ya no lo emite como tag y el gate lo rechaza.
 *   3. Si las dos versiones rechazan por el marker, el mismo error (sin la ruta); si las dos dan near-miss,
 *      las mismas líneas. Las líneas de near-miss de un fichero que se audita, o cuya detección lanza, no se
 *      comparan: el CLI no las consulta. El near-miss de fences añade líneas ahí (p. ej. a un marker con un
 *      invisible delante, que el gate audita igual por normalización) sin cambiar ninguna decisión.
 *
 * Mutaciones comprobadas al introducirlo: revertir cualquiera de los tres arreglos de AST del port (huecos de
 * array-binding, `<T>x`, fase del import) o el near-miss de fences hace fallar este test.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parseSourceFile } from "../../scripts/lib/ts-api.mjs";
import {
  checkSourceFile,
  extractModuleReferences,
  isContentServerSafeMarked,
  markerNearMissLines,
} from "../../scripts/check-server-safe-markers.mjs";
import {
  CORPUS_PATH,
  ORACLE,
  cliDecision,
  measureGate,
  type ParityCorpus,
  type ParityCorpusEntry,
  type ParityVerdict,
} from "../../scripts/audit/ts-parity-corpus.mjs";

const corpus = JSON.parse(readFileSync(CORPUS_PATH, "utf8")) as ParityCorpus;
const gate = { checkSourceFile, extractModuleReferences, isContentServerSafeMarked, markerNearMissLines };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Cada entrada se mide UNA vez por el port (el `content`; el gemelo solo sirvió al oráculo).
const measured = new Map<string, ParityVerdict>();
function portVerdict(entry: ParityCorpusEntry): ParityVerdict {
  let v = measured.get(entry.name);
  if (!v) {
    v = measureGate({ gate, parse: parseSourceFile }, entry);
    measured.set(entry.name, v);
  }
  return v;
}

/** Incumplimientos de la regla de paridad para UNA entrada (vacío = paridad). */
function parityMismatches(entry: ParityCorpusEntry): string[] {
  const got = portVerdict(entry);
  const want = entry.expect;
  const out: string[] = [];
  const note = (what: string, expected: unknown, actual: unknown) => {
    out.push(`${entry.name} · ${what}: TS ${ORACLE.typescript} ${JSON.stringify(expected)} ≠ port ${JSON.stringify(actual)}`);
  };
  if (!same(got.check, want.check)) note("check", want.check, got.check);
  if (!same(got.dynRefs, want.dynRefs)) note("refs dinámicas", want.dynRefs, got.dynRefs);
  if (!same(got.refs, want.refs)) note("extractModuleReferences", want.refs, got.refs);
  const was = cliDecision(want);
  const now = cliDecision(got);
  if (was !== now && !(was === "audita" && now === "near-miss")) {
    note("decisión del CLI", was, now);
  } else if (was === now && was === "rechaza" && !same(got.marked, want.marked)) {
    note("error del marker", want.marked, got.marked);
  } else if (was === now && was === "near-miss" && !same(got.nearMiss, want.nearMiss)) {
    note("líneas de near-miss", want.nearMiss, got.nearMiss);
  }
  return out;
}

const family = (prefix: string) => corpus.entries.filter((e) => e.name.startsWith(prefix));

// Las familias que el corpus vigila (nombre, mínimo de entradas, prefijo). Si una se vacía por accidente, el
// corpus deja de proteger ese arreglo. Los prefijos `v2`/`p2` solo agrupan entradas (leyenda en `_doc`, en el
// JSON): v2 = casos escritos para romper el port, p2 = las que se usaron para portarlo.
const FAMILIES: [string, number, string][] = [
  ["fences ``` del JSDoc", 12, "v2-fence/"],
  ["huecos de array-binding", 40, "p2-holes/"],
  ["`<T>x`", 8, "p2-type-assertion/"],
  ["fase del import", 4, "import-phase/"],
  ["casos límite escritos para romper el port", 50, "v2/"],
  ["muestra del diferencial 6.0.3 ↔ 7.1 (suite del gate + src/)", 200, "p2/"],
];

describe("server-safe gate — corpus de paridad TypeScript 6.0.3 → 7.1", () => {
  it("el oráculo es el gate de 8dc07b5 sobre TypeScript 6.0.3, y cada entrada es medible", () => {
    expect(corpus.oracle).toEqual({ ...ORACLE });
    const names = corpus.entries.map((e) => e.name);
    expect(new Set(names).size).toBe(names.length);
    for (const e of corpus.entries) {
      expect(e.relPath, e.name).toMatch(/\.tsx?$/);
      expect(Object.keys(e.expect).sort(), e.name).toEqual(["check", "dynRefs", "marked", "nearMiss", "refs"]);
      if (e.twin !== undefined) expect(e.twin.length, e.name).toBe(e.content.length);
    }
    // Las familias de abajo cubren TODAS las entradas (ninguna queda fuera de la comparación).
    expect(FAMILIES.reduce((n, [, , prefix]) => n + family(prefix).length, 0)).toBe(corpus.entries.length);
  });

  it.each(FAMILIES)("familia %s (≥ %i entradas) en paridad", (_n, min, prefix) => {
    const entries = family(prefix);
    expect(entries.length).toBeGreaterThanOrEqual(min);
    expect(entries.flatMap(parityMismatches)).toEqual([]);
  });

  it("la excepción fail-closed solo la usan los fences que 7.1 ya no emite (V01-V03, V05, V07)", () => {
    const relaxed = corpus.entries
      .filter((e) => cliDecision(e.expect) === "audita" && cliDecision(portVerdict(e)) === "near-miss")
      .map((e) => e.name);
    expect(relaxed).toEqual([
      "v2-fence/V01-fence-ts-in-example",
      "v2-fence/V02-fence-plain-in-example",
      "v2-fence/V03-fence-in-description",
      "v2-fence/V05-unclosed-fence",
      "v2-fence/V07-three-backticks-prose",
    ]);
  });
});
