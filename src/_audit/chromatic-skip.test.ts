/**
 * chromatic-skip.test.ts — un PR que no cambia nada que se vea puede no gastar capturas de Chromatic.
 *
 * Con la etiqueta `chromatic-skip` y el motivo escrito en el PR, `scripts/chromatic-skip.mjs` se las salta y los
 * checks quedan en verde; sin motivo, falla. Sin etiqueta, las de lo que cambia, y en el PR de una versión, todas.
 */
import { describe, it, expect } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { ETIQUETA, decidir, leerPr, motivoDeSkip } from "../../scripts/chromatic-skip.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SCRIPT = join(root, "scripts/chromatic-skip.mjs");

describe("el motivo escrito en el cuerpo del PR", () => {
  it.each([
    ["chromatic-skip: solo toca .github/workflows y scripts de release", "solo toca .github/workflows y scripts de release"],
    ["Resumen\n\nChromatic-Skip:   ninguna story cambia  ", "ninguna story cambia"],
    ["- chromatic-skip: docs y CHANGELOG", "docs y CHANGELOG"],
    ["línea 1\r\nchromatic-skip: cuerpo con CRLF\r\n", "cuerpo con CRLF"],
  ])("lee el motivo de %j", (cuerpo, motivo) => {
    expect(motivoDeSkip(cuerpo)).toBe(motivo);
  });

  it.each([
    ["", "cuerpo vacío"],
    ["Sin la línea.", "sin la línea"],
    ["chromatic-skip:", "motivo vacío"],
    ["chromatic-skip: ...", "sin una sola letra"],
    ["chromatic-skip: <motivo>", "la plantilla sin rellenar"],
    ["texto chromatic-skip: a mitad de línea", "no empieza la línea"],
  ])("no hay motivo en %j (%s)", (cuerpo) => {
    expect(motivoDeSkip(cuerpo)).toBeNull();
  });
});

describe("la decisión", () => {
  const pr = (etiquetas: string[], cuerpo = "") => ({ numero: 7, etiquetas, cuerpo });

  it("PR sin la etiqueta: build normal", () => {
    expect(decidir({ evento: "pull_request", pr: pr(["documentation"]) })).toMatchObject({ skip: false });
  });

  it("PR con la etiqueta y el motivo: --skip", () => {
    const d = decidir({ evento: "pull_request", pr: pr([ETIQUETA], "chromatic-skip: solo release.yml") });
    expect(d).toMatchObject({ skip: true });
    expect(d.razon).toMatch(/solo release\.yml/);
  });

  it("PR con la etiqueta y SIN motivo: error, no un skip silencioso", () => {
    const d = decidir({ evento: "pull_request", pr: pr([ETIQUETA], "Cambia cosas.") });
    expect(d.skip).toBe(false);
    expect(d.error).toMatch(/no trae la línea «chromatic-skip: <motivo>»/);
  });

  it("PR de una versión, desde `release/…`: build completo, salvo con la etiqueta y el motivo", () => {
    const deRama = (rama: string, etiquetas: string[] = [], cuerpo = "") =>
      decidir({ evento: "pull_request", pr: pr(etiquetas, cuerpo), rama });
    expect(deRama("release/rc5")).toMatchObject({ skip: false, completo: true });
    expect(deRama("fix/release/rc5").completo).toBeFalsy();
    expect(deRama("release/1.0.0", [ETIQUETA], "chromatic-skip: solo la versión")).toMatchObject({ skip: true });
    expect(deRama("release/1.0.0", [ETIQUETA]).error).toMatch(/no trae la línea/);
    // El del merge compara con el que se acaba de aceptar.
    expect(decidir({ evento: "push", pr: pr([]), rama: "" }).completo).toBeFalsy();
  });

  it("push a main del merge de un PR etiquetado: --skip (el motivo se exigió en el PR)", () => {
    expect(decidir({ evento: "push", pr: pr([ETIQUETA]) })).toMatchObject({ skip: true });
  });

  it("push sin PR etiquetado, o sin PR: build normal", () => {
    expect(decidir({ evento: "push", pr: pr([]) }).skip).toBe(false);
    expect(decidir({ evento: "push", pr: null }).skip).toBe(false);
  });

  it("cualquier otro evento: build normal", () => {
    expect(decidir({ evento: "workflow_dispatch", pr: pr([ETIQUETA], "chromatic-skip: x y") }).skip).toBe(false);
  });
});

describe("lectura del PR en la API (al ejecutar, no del payload)", () => {
  function api(respuestas: Record<string, unknown>, status = 200) {
    const pedidas: string[] = [];
    const buscar = (url: string): Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }> => {
      pedidas.push(url);
      const cuerpo = Object.entries(respuestas).find(([ruta]) => url.endsWith(ruta))?.[1];
      return Promise.resolve({ ok: status === 200, status, json: () => Promise.resolve(cuerpo) });
    };
    return { pedidas, buscar };
  }
  const BASE = { repo: "o/r", sha: "abc", api: "https://api.example", token: "t" };

  it("pull_request: lee el PR por número", async () => {
    const { pedidas, buscar } = api({ "/repos/o/r/pulls/12": { number: 12, labels: [{ name: ETIQUETA }], body: "b" } });
    expect(await leerPr({ ...BASE, evento: "pull_request", numero: "12" }, buscar)).toEqual({
      numero: 12,
      etiquetas: [ETIQUETA],
      cuerpo: "b",
    });
    expect(pedidas).toEqual(["https://api.example/repos/o/r/pulls/12"]);
  });

  it("push: el PR MERGEADO asociado al commit; uno abierto no cuenta", async () => {
    const { buscar } = api({
      "/repos/o/r/commits/abc/pulls": [
        { number: 3, merged_at: null, labels: [{ name: ETIQUETA }] },
        { number: 4, merged_at: "2026-12-21T00:00:00Z", labels: [], body: null },
      ],
    });
    expect(await leerPr({ ...BASE, evento: "push", numero: "" }, buscar)).toEqual({ numero: 4, etiquetas: [], cuerpo: "" });
  });

  it("push sin PR mergeado: null", async () => {
    const { buscar } = api({ "/repos/o/r/commits/abc/pulls": [] });
    expect(await leerPr({ ...BASE, evento: "push", numero: "" }, buscar)).toBeNull();
  });

  it("un error de la API se propaga (y el CLI construye normal)", async () => {
    const { buscar } = api({}, 502);
    await expect(leerPr({ ...BASE, evento: "pull_request", numero: "1" }, buscar)).rejects.toThrow(/HTTP 502/);
  });
});

describe("CLI", () => {
  /** Sin lo que pone GitHub: si no, en el CI de un PR el script vería la rama y el número de ese PR. */
  const deAqui = Object.fromEntries(Object.entries(process.env).filter(([nombre]) => !/^(?:GH_|GITHUB_|PR_NUMBER$)/i.test(nombre)));

  function correr(env: Record<string, string>) {
    const dir = mkdtempSync(join(tmpdir(), "chromatic-skip-"));
    const salida = join(dir, "github-output");
    writeFileSync(salida, "");
    try {
      const r = spawnSync(process.execPath, [SCRIPT], {
        env: { ...deAqui, GITHUB_OUTPUT: salida, GITHUB_REPOSITORY: "o/r", GITHUB_SHA: "abc", GH_TOKEN: "t", ...env },
        encoding: "utf8",
        timeout: 60_000,
      });
      return { ...r, output: readFileSync(salida, "utf8") };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  it("si la API no responde, construye normal: nunca se salta por accidente", () => {
    // Puerto cerrado en local: conexión rechazada al instante, sin red real.
    const r = correr({ GITHUB_EVENT_NAME: "pull_request", PR_NUMBER: "1", GITHUB_API_URL: "http://127.0.0.1:9" });
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/::warning::chromatic-skip: no se pudo leer el PR/);
    expect(r.output).toBe("skip=false\ncompleto=false\n");
  });

  it("el de una versión es completo aunque la API no responda", () => {
    const r = correr({ GITHUB_EVENT_NAME: "pull_request", GITHUB_HEAD_REF: "release/rc5", PR_NUMBER: "1", GITHUB_API_URL: "http://127.0.0.1:9" });
    expect(r.status).toBe(0);
    expect(r.output).toBe("skip=false\ncompleto=true\n");
  });

  it("un evento sin PR no consulta nada y construye normal", () => {
    const r = correr({ GITHUB_EVENT_NAME: "workflow_dispatch", PR_NUMBER: "" });
    expect(r.status).toBe(0);
    expect(r.output).toBe("skip=false\ncompleto=false\n");
  });
});

describe("cableado en chromatic.yml", () => {
  interface Paso {
    id?: string;
    name?: string;
    if?: string;
    run?: string;
    env?: Record<string, string>;
  }
  const wf = parse(readFileSync(join(root, ".github/workflows/chromatic.yml"), "utf8")) as {
    on: { pull_request: { types: string[] } };
    jobs: Record<string, { name: string; if?: string; steps: Paso[] } | undefined>;
  };
  const job = wf.jobs["chromatic"];
  const pasos = job?.steps ?? [];
  const indice = (criterio: (p: Paso) => boolean): number => pasos.findIndex(criterio);
  const decision = pasos[indice((p) => p.id === "camino")];
  const construye = (p: Paso) => p.run?.startsWith("npx chromatic --exit-once-uploaded ") === true;
  const normal = pasos[indice(construye)];
  const salto = pasos[indice((p) => p.run === "npx chromatic --skip")];

  it("el job sigue llamándose `Run Chromatic` (check requerido)", () => {
    expect(job?.name).toBe("Run Chromatic");
  });

  it("ningún evento de etiqueta lanza el job, y el job no se salta con `if:`", () => {
    // Un job saltado por `if:` cuenta como ÉXITO para un check requerido: con
    // `labeled`/`unlabeled` como disparadores y un `if:` que filtrara la
    // etiqueta, poner cualquier otra tras un build fallido dejaba `Run
    // Chromatic` en verde sobre el mismo commit. La etiqueta se lee al
    // ejecutar (`leerPr`), así que basta relanzar el job o empujar.
    expect(wf.on.pull_request.types).toEqual(["opened", "synchronize", "reopened"]);
    expect(job?.if).toBeUndefined();
  });

  it("fotografía lo que cambia, o todo si lo dice la decisión, y solo con ella se salta", () => {
    expect(normal?.run).toBe(
      "npx chromatic --exit-once-uploaded ${{ steps.camino.outputs.completo == 'true' && '--no-only-changed' || '--only-changed' }}",
    );
    expect(normal?.if).toBe("steps.camino.outputs.skip != 'true'");
    expect(salto?.if).toBe("steps.camino.outputs.skip == 'true'");
  });

  it("se decide ANTES de cualquier llamada a Chromatic, y sin el token de Chromatic", () => {
    const i = indice((p) => p.id === "camino");
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(indice((p) => p.run === "npx chromatic --skip"));
    expect(i).toBeLessThan(indice(construye));
    expect(decision?.run).toBe("node scripts/chromatic-skip.mjs");
    expect(Object.keys(decision?.env ?? {})).not.toContain("CHROMATIC_PROJECT_TOKEN");
  });

  it("el skip se registra para el MISMO commit y rama que el build normal", () => {
    expect(salto?.env).toEqual(normal?.env);
  });
});
