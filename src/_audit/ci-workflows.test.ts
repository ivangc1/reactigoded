/**
 * ci-workflows.test.ts — lo que los workflows y el repo tienen que decir igual.
 *
 * 1. El Node más antiguo que admite `engines.node` es el que usan los workflows, con su versión exacta. Con un
 *    `"24"` a secas, el job toma el que haya en la caché del runner: la rc.3 se publicó con otro.
 * 2. El `name` de un job es un check obligatorio de `main`. Al cambiarlo, o al cambiar los valores de su matriz, el
 *    check de antes no llega nunca y ningún PR se puede fusionar. Las reglas viven en GitHub, no aquí: `REQUERIDOS`
 *    es la lista que deben tener, y se compara con
 *    `gh api repos/ivangc1/reactigoded/rulesets/16867823 --jq '.rules[] | select(.type=="required_status_checks") |
 *    .parameters.required_status_checks[].context'`.
 * 3. Un job obligatorio que se salta con `if:` cuenta como bueno: no puede llevarlo.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = join(root, ".github/workflows");

interface Paso {
  uses?: string;
  with?: Record<string, unknown>;
}
interface Job {
  name?: string;
  if?: string;
  permissions?: unknown;
  "timeout-minutes"?: unknown;
  strategy?: { matrix?: Record<string, unknown> };
  steps?: Paso[];
}
interface Workflow {
  on?: unknown;
  permissions?: unknown;
  jobs?: Record<string, Job>;
}

const workflows: [string, Workflow][] = readdirSync(DIR)
  .filter((f) => /\.ya?ml$/.test(f))
  .sort()
  .map((f) => [f, parse(readFileSync(join(DIR, f), "utf8")) as Workflow]);

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
  engines?: { node?: string };
  devDependencies?: Record<string, string>;
};
const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as {
  packages: Record<string, { version?: string; engines?: { node?: string } } | undefined>;
};
const SUELO = /^>=(\d+\.\d+\.\d+)$/.exec(pkg.engines?.node ?? "")?.[1];

/** Pasos `actions/setup-node`, con el workflow y el job al que pertenecen. */
const setupNode = workflows.flatMap(([fichero, wf]) =>
  Object.entries(wf.jobs ?? {}).flatMap(([id, job]) =>
    (job.steps ?? [])
      .filter((p) => p.uses?.startsWith("actions/setup-node@"))
      .map((p) => ({ fichero, id, job, version: p.with?.["node-version"], checkLatest: p.with?.["check-latest"] })),
  ),
);

/**
 * Las celdas de una matriz, como las calcula GitHub: un objeto de `include` se añade a las combinaciones cuyos
 * valores no cambia, y si no encaja en ninguna es una celda nueva. (`exclude` no se usa en este repo.)
 */
function combinaciones(matrix: Record<string, unknown>): Record<string, unknown>[] {
  const { include, exclude, ...ejes } = matrix;
  if (exclude !== undefined) throw new Error("matriz con exclude: este test no la sabe expandir");
  let combos: Record<string, unknown>[] = [{}];
  for (const [clave, valores] of Object.entries(ejes)) {
    if (!Array.isArray(valores)) throw new Error(`eje ${clave} no es una lista`);
    combos = combos.flatMap((c) => valores.map((v: unknown) => ({ ...c, [clave]: v })));
  }
  for (const extra of (include ?? []) as Record<string, unknown>[]) {
    const originales = Object.keys(extra).filter((k) => k in ejes);
    const destino = combos.filter((c) => originales.every((k) => c[k] === extra[k]));
    if (destino.length === 0) combos.push({ ...extra });
    for (const c of destino) for (const [k, v] of Object.entries(extra)) if (!(k in ejes)) c[k] = v;
  }
  return combos;
}

/** Nombres de check que publica un job (uno por combinación de matriz). */
function nombresDeCheck(id: string, job: Job): string[] {
  const nombre = job.name ?? id;
  const matrix = job.strategy?.matrix;
  if (!matrix) return [nombre];
  if (!/\$\{\{\s*matrix\./.test(nombre)) {
    throw new Error(`el job ${id} tiene matriz y su name no la usa: GitHub añadiría los valores al nombre`);
  }
  return combinaciones(matrix).map((c) =>
    nombre.replace(/\$\{\{\s*matrix\.([\w-]+)\s*\}\}/g, (_m: string, k: string) => String(c[k])),
  );
}

const disparaEnPR = (wf: Workflow): boolean =>
  typeof wf.on === "object" && wf.on !== null && "pull_request" in wf.on;

/** Todos los checks que se publican en un PR. */
const checksDePR = new Set(
  workflows
    .filter(([, wf]) => disparaEnPR(wf))
    .flatMap(([, wf]) => Object.entries(wf.jobs ?? {}).flatMap(([id, job]) => nombresDeCheck(id, job))),
);

describe("el suelo de Node: engines.node manda", () => {
  it("engines.node es `>=` una versión exacta, y es 24.24.0", () => {
    expect(SUELO).toBe("24.24.0");
  });

  it("el lockfile declara el mismo engines que package.json", () => {
    expect(lock.packages[""]?.engines?.node).toBe(pkg.engines?.node);
  });

  it("@types/node sigue la línea del suelo: la misma major que engines.node", () => {
    // Con los tipos de una major posterior, una API que solo existe en ella
    // pasa el typecheck y falla en la celda del suelo de la matriz. Por eso
    // @types/node no va en su latest (excepción escrita en
    // `_comment_dependencies`): sube de línea cuando sube el suelo.
    const major = SUELO?.split(".")[0] ?? "(sin suelo)";
    expect(pkg.devDependencies?.["@types/node"]).toMatch(new RegExp(`^\\^${major}\\.\\d+\\.\\d+$`));
    expect(lock.packages["node_modules/@types/node"]?.version?.split(".")[0]).toBe(major);
  });

  it("todo job fuera de la matriz usa EXACTAMENTE el suelo", () => {
    const fuera = setupNode.filter((s) => !(s.fichero === "verify.yml" && s.id === "unit"));
    expect(fuera.length).toBeGreaterThanOrEqual(4);
    for (const s of fuera) expect(s.version, `${s.fichero} › ${s.id}`).toBe(SUELO);
  });

  it("release.yml publica con el suelo exacto", () => {
    const release = setupNode.filter((s) => s.fichero === "release.yml");
    expect(release.map((s) => s.version)).toEqual([SUELO]);
  });

  it("la matriz unit: `24` es el suelo exacto sin check-latest; `26` flota con check-latest", () => {
    const unit = setupNode.find((s) => s.fichero === "verify.yml" && s.id === "unit");
    expect(unit?.version).toBe("${{ matrix.node-version }}");
    expect(unit?.checkLatest).toBe("${{ matrix.check-latest }}");
    const celdas = combinaciones(unit?.job.strategy?.matrix ?? {});
    expect(celdas.map((c) => [c["os"], c["node"], c["node-version"], c["check-latest"]])).toEqual([
      ["ubuntu-latest", "24", SUELO, false],
      ["ubuntu-latest", "26", "26", true],
      ["windows-latest", "24", SUELO, false],
      ["windows-latest", "26", "26", true],
    ]);
  });

  it("ningún workflow ejecuta Node 22", () => {
    const valores = setupNode.flatMap((s) =>
      s.version === "${{ matrix.node-version }}"
        ? combinaciones(s.job.strategy?.matrix ?? {}).map((c) => c["node-version"])
        : [s.version],
    );
    expect(valores.filter((v) => /^22(\.|$)/.test(String(v)))).toEqual([]);
  });
});

describe("checks requeridos (ruleset 16867823)", () => {
  // `UI Tests` también es requerido, pero lo publica la integración de
  // Chromatic, no un job: no aparece en los workflows.
  const REQUERIDOS = [
    "Storybook + axe (browser tests)",
    "Run Chromatic",
    "unit (ubuntu-latest, Node 24)",
    "unit (ubuntu-latest, Node 26)",
    "unit (windows-latest, Node 24)",
    "unit (windows-latest, Node 26)",
    "Consumer Next App Router (RSC boundary)",
  ];

  it("cada contexto requerido lo publica algún job de un workflow de PR", () => {
    expect(REQUERIDOS.filter((c) => !checksDePR.has(c))).toEqual([]);
  });

  it("ningún job de PR publica un check que no esté en la lista (la lista no se queda corta)", () => {
    expect([...checksDePR].filter((c) => !REQUERIDOS.includes(c)).sort()).toEqual([]);
  });

  it("ningún job que publica un check requerido se puede saltar con `if:`", () => {
    // GitHub cuenta un job saltado como bueno. Si tiene que elegir camino, que lo haga en un paso, como
    // `chromatic.yml`.
    const saltables = workflows
      .filter(([, wf]) => disparaEnPR(wf))
      .flatMap(([fichero, wf]) =>
        Object.entries(wf.jobs ?? {})
          .filter(([id, job]) => job.if !== undefined && nombresDeCheck(id, job).some((c) => REQUERIDOS.includes(c)))
          .map(([id]) => `${fichero} › ${id}`),
      );
    expect(saltables).toEqual([]);
  });
});

describe("permisos", () => {
  it("lo que corre en un PR solo lee", () => {
    // Un PR ejecuta código sin revisar. A los de un fork GitHub ya les da un
    // token de solo lectura; esto cubre las ramas del propio repo.
    const soloLee = (p: unknown): boolean =>
      typeof p === "object" && p !== null && Object.values(p).every((v) => v === "read" || v === "none");
    const escriben = workflows
      .filter(([, wf]) => disparaEnPR(wf))
      .flatMap(([fichero, wf]) => [
        ...(soloLee(wf.permissions) ? [] : [fichero]),
        ...Object.entries(wf.jobs ?? {})
          .filter(([, job]) => job.permissions !== undefined && !soloLee(job.permissions))
          .map(([id]) => `${fichero} › ${id}`),
      ]);
    expect(escriben).toEqual([]);
  });
});

describe("tope de tiempo", () => {
  // El release espera a que npm analice la versión publicada, hasta 30 minutos
  // por lectura. Que sus esperas caben lo comprueba `release-workflow.test.ts`.
  const TOPE_PROPIO: Record<string, number> = { "release.yml › publish": 100 };

  it("todo job lo tiene, y no pasa de una hora (el release, de 100 minutos)", () => {
    // Sin `timeout-minutes` valen las 6 horas de GitHub: un job colgado deja su
    // check requerido «en marcha» y el PR bloqueado, y en release.yml retiene la
    // cola. Visto el 2026-12-22: el mirror de Ubuntu, a 97 kB/s, alargó de 20
    // segundos a 4 minutos la instalación de Chromium.
    const sinTope = workflows.flatMap(([fichero, wf]) =>
      Object.entries(wf.jobs ?? {})
        .filter(([id, job]) => {
          const tope = job["timeout-minutes"];
          const maximo = TOPE_PROPIO[`${fichero} › ${id}`] ?? 60;
          return !(typeof tope === "number" && tope > 0 && tope <= maximo);
        })
        .map(([id]) => `${fichero} › ${id}`),
    );
    expect(sinTope).toEqual([]);
  });
});
