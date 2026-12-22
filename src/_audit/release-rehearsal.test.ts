/**
 * release-rehearsal.test.ts — el ensayo del release no puede divergir de
 * release.yml, ni dejar un tag `v*` en el repo.
 *
 * `release-rehearsal.yml` ejecuta los pasos previos al publish de release.yml
 * leyendo su `run:` y su `env:` por `id` (scripts/rehearse-release.mjs), así que
 * no hay copia de esos pasos. Lo que SÍ se repite en los dos ficheros (Node,
 * instalación, Playwright, la línea de publish) se compara aquí, y el ensayo
 * tiene que ser inocuo: sin id-token, sin secretos, solo lectura.
 */
import { afterEach, describe, it, expect } from "vitest";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { PASOS, entornoDePaso, extraerPasos } from "../../scripts/rehearse-release.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const leer = (f: string): string => readFileSync(join(root, ".github/workflows", f), "utf8");

interface Paso {
  id?: string;
  name?: string;
  uses?: string;
  if?: string;
  run?: string;
  env?: Record<string, string>;
  with?: Record<string, unknown>;
}
interface Workflow {
  on: Record<string, { inputs?: Record<string, { required?: boolean }> } | null>;
  permissions: Record<string, string>;
  jobs: Record<string, { "runs-on": string; permissions?: unknown; steps: Paso[] } | undefined>;
}

const TEXTO_ENSAYO = leer("release-rehearsal.yml");
const TEXTO_RELEASE = leer("release.yml");
const ensayo = parse(TEXTO_ENSAYO) as Workflow;
const release = parse(TEXTO_RELEASE) as Workflow;
const pasosEnsayo = Object.values(ensayo.jobs)[0]?.steps ?? [];
const pasosRelease = release.jobs["publish"]?.steps ?? [];
const porRun = (pasos: Paso[], re: RegExp): Paso | undefined => pasos.find((p) => re.test(p.run ?? ""));
const nodeDe = (pasos: Paso[]): unknown =>
  pasos.find((p) => p.uses?.startsWith("actions/setup-node@"))?.with?.["node-version"];

/** `texto` con una sustitución que tiene que aplicarse: si no encuentra `de`, el test está roto. */
function cambiar(texto: string, de: string, a: string): string {
  if (!texto.includes(de)) throw new Error(`release.yml ya no contiene ${JSON.stringify(de)}`);
  return texto.replaceAll(de, a);
}

describe("los pasos que se ensayan salen de release.yml, no de una copia", () => {
  it("release.yml tiene los cinco ids que ejecuta el ensayo, en ese orden, y su run es el de release.yml", () => {
    const pasos = extraerPasos(TEXTO_RELEASE);
    expect(PASOS).toEqual(["npm-minimo", "reltag", "guard", "readme", "disttag"]);
    expect(pasosRelease.map((p) => p.id).filter((id) => PASOS.includes(id ?? ""))).toEqual(PASOS);
    for (const id of PASOS) {
      expect(pasos[id]?.run).toBe(pasosRelease.find((p) => p.id === id)?.run);
    }
  });

  it("no queda ningún paso previo al publish sin ensayar", () => {
    // Uno nuevo en release.yml tiene que entrar en PASOS, o repetirse tal cual
    // en el workflow del ensayo (como la instalación y Playwright).
    const previos = pasosRelease.slice(0, pasosRelease.findIndex((p) => p.name === "Publicar"));
    const sinEnsayar = previos.filter(
      (p) => p.run !== undefined && !PASOS.includes(p.id ?? "") && !pasosEnsayo.some((e) => e.run === p.run),
    );
    expect(previos.length).toBeGreaterThan(PASOS.length);
    expect(sinEnsayar.map((p) => p.name)).toEqual([]);
  });

  it("cada paso de release.yml usa las variables que declara su `env:`", () => {
    // Renombrar una variable en un solo lado no da error: bash la expande a
    // vacío, y `disttag` con PKG vacío deriva `latest` para una rc. GH_TOKEN no
    // aparece en ningún `run:` porque la lee `gh` por su cuenta.
    const sinUsar = pasosRelease.flatMap((p) =>
      Object.keys(p.env ?? {})
        .filter((k) => k !== "GH_TOKEN" && !new RegExp(`(\\$\\{?|process\\.env\\.)${k}\\b`).test(p.run ?? ""))
        .map((k) => `${p.name ?? "?"} › ${k}`),
    );
    expect(sinUsar).toEqual([]);
  });

  // Un ensayo en verde tiene que querer decir que se ejecutó lo mismo: lo que
  // no sabe reproducir es un fallo, no una suposición.
  it.each([
    ["un `id` que desaparece", "        id: guard\n", "", /no tiene un paso con id `guard`/],
    ["otro shell", "        id: guard\n", "        id: guard\n        shell: bash\n", /usa `shell:`/],
    ["otro directorio", "        id: guard\n", "        id: guard\n        working-directory: x\n", /usa `working-directory:`/],
    ["otro `if:`", "        id: guard\n", "        id: guard\n        if: always()\n", /`if:` que el ensayo no sabe evaluar/],
    ["`defaults:`", "jobs:\n", "defaults:\n  run:\n    shell: bash\njobs:\n", /tiene `defaults:`/],
    ["una variable de Actions que no simula", '"$GITHUB_SHA" !=', '"$GITHUB_WORKFLOW_SHA" !=', /usa `\$GITHUB_WORKFLOW_SHA`/],
    ["una que pasa datos al paso siguiente", '>> "$GITHUB_OUTPUT"', '>> "${GITHUB_ENV}"', /usa `\$GITHUB_ENV`/],
  ])("falla diciéndolo ante %s", (_caso, de, a, motivo) => {
    // El guard ya lleva un `if:`; para probar otro hay que quitar antes el suyo.
    const sinIf = TEXTO_RELEASE.replace(/(id: guard\n(?: {8}#.*\n)*) {8}if: .*\n/, "$1");
    expect(() => extraerPasos(cambiar(sinIf, de, a))).toThrow(motivo);
  });
});

describe("el entorno de cada paso es el `env:` de release.yml en un push del tag", () => {
  const RELTAG = { tag: "v1.0.0", tag_commit: "c0ffee", version: "1.0.0", mode: "publish" };
  const ctx = { version: "1.0.0", sha: "c0ffee", salidas: { reltag: RELTAG } };
  const EVENTO = {
    GITHUB_EVENT_NAME: "push",
    GITHUB_REF: "refs/tags/v1.0.0",
    GITHUB_REF_NAME: "v1.0.0",
    GITHUB_REF_TYPE: "tag",
    GITHUB_SHA: "c0ffee",
  };
  const entorno = (texto: string, id: string): Record<string, string> =>
    entornoDePaso(extraerPasos(texto)[id]?.env ?? {}, ctx);

  it("las claves son exactamente las que declara release.yml, paso a paso", () => {
    for (const id of PASOS) {
      const declaradas = Object.keys(pasosRelease.find((p) => p.id === id)?.env ?? {});
      expect(Object.keys(entorno(TEXTO_RELEASE, id)).sort(), id).toEqual([...Object.keys(EVENTO), ...declaradas].sort());
    }
  });

  it("los valores: el input vacío, y las salidas que escribió reltag", () => {
    expect(entorno(TEXTO_RELEASE, "npm-minimo")).toEqual(EVENTO);
    expect(entorno(TEXTO_RELEASE, "reltag")).toEqual({ ...EVENTO, IN_VERSION: "" });
    expect(entorno(TEXTO_RELEASE, "guard")).toEqual({ ...EVENTO, REL_TAG: "v1.0.0", TAG_COMMIT: "c0ffee" });
    expect(entorno(TEXTO_RELEASE, "disttag")).toEqual({ ...EVENTO, PKG: "1.0.0" });
  });

  it("una variable renombrada en release.yml llega al ensayo con su nombre nuevo", () => {
    const renombrada = cambiar(TEXTO_RELEASE, "          PKG: ${{", "          VERSION_TAG: ${{");
    expect(entorno(renombrada, "disttag")).toEqual({ ...EVENTO, VERSION_TAG: "1.0.0" });
  });

  it("también cuentan el `env:` del job y el del workflow, y manda el más cercano", () => {
    const con = cambiar(TEXTO_RELEASE, "jobs:\n  publish:\n", "env:\n  A: wf\n  B: wf\njobs:\n  publish:\n    env:\n      B: job\n");
    expect(entorno(con, "readme")).toEqual({ ...EVENTO, A: "wf", B: "job" });
  });

  it.each([
    ["una expresión que no conoce", "${{ github.actor }}"],
    ["una salida que reltag no escribe", "${{ steps.reltag.outputs.tagcommit }}"],
    ["la salida de un paso que no se ensaya", "${{ steps.otro.outputs.tag }}"],
  ])("falla ante %s, en vez de seguir con un valor vacío", (_caso, expr) => {
    expect(() => entornoDePaso({ X: expr }, ctx)).toThrow(/no sabe qué vale/);
  });
});

// ─── El ensayo de verdad, sobre un repo desechable ──────────────────────

/** El mismo criterio que rehearse-release.mjs: en Windows hace falta Git for Windows. */
const HAY_BASH =
  process.platform !== "win32" ||
  existsSync(join(process.env["ProgramFiles"] ?? "C:\\Program Files", "Git", "bin", "bash.exe"));

const cajas: string[] = [];
afterEach(() => {
  for (const c of cajas.splice(0)) rmSync(c, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const RC = "1.0.0-rc.4";

/** Un repo con lo que leen los pasos ensayados: release.yml, package.json, README y su gate. */
function repo(texto = TEXTO_RELEASE) {
  const dir = mkdtempSync(join(tmpdir(), "ensayo-repo-"));
  cajas.push(dir);
  const git = (...args: string[]): string => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { scripts: Record<string, string> };
  const GATE = "test:readme-version";
  mkdirSync(join(dir, ".github/workflows"), { recursive: true });
  mkdirSync(join(dir, "scripts"));
  writeFileSync(join(dir, ".github/workflows/release.yml"), texto);
  copyFileSync(join(root, "scripts/check-readme-version.mjs"), join(dir, "scripts/check-readme-version.mjs"));
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ name: "ensayo", version: RC, private: true, scripts: { [GATE]: pkg.scripts[GATE] } }),
  );
  writeFileSync(
    join(dir, "README.md"),
    `> **Estado**: pre-1.0\n\n<!-- readme-version: ${RC} -->\n\n> **Release candidate \`${RC}\`**\n`,
  );
  git("init", "--quiet");
  // Identidad y firma del propio repo desechable: el test no depende de la
  // configuración de git de la máquina, ni la toca.
  appendFileSync(
    join(dir, ".git/config"),
    "[user]\n\tname = ensayo\n\temail = ensayo@localhost\n[commit]\n\tgpgsign = false\n" +
      "[tag]\n\tgpgsign = false\n[core]\n\tautocrlf = false\n",
  );
  const commit = (que: string): void => {
    git("add", "-A");
    git("commit", "--quiet", "--allow-empty", "-m", que);
    // Fusionado: el guard solo deja publicar lo que está en main.
    git("update-ref", "refs/remotes/origin/main", "HEAD");
  };
  commit("bump");
  return { dir, git, commit };
}

/** Un release.yml con los cinco pasos y casi nada dentro: para probar CÓMO los lanza el ensayo. */
function minimo(cambios: Record<string, string> = {}): string {
  const pasos = {
    "npm-minimo": "true",
    reltag: 'echo "mode=publish" >> "$GITHUB_OUTPUT"',
    guard: "true",
    readme: "true",
    disttag: 'echo "tag=rc" >> "$GITHUB_OUTPUT"',
    ...cambios,
  };
  // JSON es YAML.
  return JSON.stringify({ jobs: { publish: { steps: Object.entries(pasos).map(([id, run]) => ({ id, run })) } } });
}

function ensayar(dir: string, env: Record<string, string> = {}, version = RC) {
  const salida = join(mkdtempSync(join(tmpdir(), "ensayo-salida-")), "github-output");
  cajas.push(dirname(salida));
  writeFileSync(salida, "");
  const r = spawnSync(process.execPath, [join(root, "scripts/rehearse-release.mjs"), version, "--root", dir], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_OUTPUT: salida, ...env },
  });
  return { status: r.status, log: `${r.stdout}${r.stderr}`, salida: readFileSync(salida, "utf8") };
}

describe.skipIf(!HAY_BASH)("el ensayo, sobre un repo desechable", { timeout: 300_000 }, () => {
  it("los cinco pasos pasan, dice el dist-tag y en el repo no queda ningún tag", () => {
    const { dir, git } = repo();
    const r = ensayar(dir);
    expect(r.status, r.log).toBe(0);
    expect(r.salida).toBe(`tag=rc\nversion=${RC}\n`);
    for (const id of PASOS) expect(r.log).toContain(`── ${id} → exit 0`);
    // Un `v*` olvidado saldría con el siguiente `git push --tags`, y empujar
    // un tag `v*` publica.
    expect(git("tag", "--list")).toBe("");
  });

  it("si no puede crear su directorio temporal, falla y tampoco deja un tag", () => {
    const { dir, git } = repo();
    const falso = join(dir, "no-existe");
    const r = ensayar(dir, { TEMP: falso, TMP: falso, TMPDIR: falso });
    expect(r.status, r.log).toBe(1);
    expect(r.log).toMatch(/ENOENT/);
    expect(git("tag", "--list")).toBe("");
  });

  it("una variable renombrada en un solo lado de `disttag`: el canal sale mal y el ensayo no lo da por bueno", () => {
    const { dir } = repo(cambiar(TEXTO_RELEASE, "          PKG: ${{", "          VERSION_TAG: ${{"));
    const r = ensayar(dir);
    expect(r.status, r.log).toBe(1);
    expect(r.log).toMatch(/deriva 'latest' para 1\.0\.0-rc\.4 y verify-provenance espera 'rc'/);
    expect(r.salida).toBe("");
  });

  it("si el tag ya existe en otro commit, falla el guard, y el tag se queda donde estaba", () => {
    const { dir, git, commit } = repo();
    git("tag", `v${RC}`);
    const antes = git("rev-parse", `v${RC}`);
    commit("otro commit");
    const r = ensayar(dir);
    expect(r.status, r.log).toBe(1);
    expect(r.log).toMatch(/el tag ya existe en el repo/);
    expect(r.log).toMatch(/el paso `guard` de release\.yml falla/);
    expect(git("rev-parse", `v${RC}`)).toBe(antes);
  });

  it("un commit que no está en main no se publica; uno que main ya ha dejado atrás, sí", () => {
    const { dir, git, commit } = repo();
    commit("sin fusionar");
    git("update-ref", "refs/remotes/origin/main", "HEAD~1");
    const fuera = ensayar(dir);
    expect(fuera.status, fuera.log).toBe(1);
    expect(fuera.log).toMatch(/que no está en main/);
    expect(fuera.log).toMatch(/el paso `guard` de release\.yml falla/);
    // main sigue avanzando después del merge que se publica.
    git("update-ref", "refs/remotes/origin/main", git("commit-tree", "HEAD^{tree}", "-p", "HEAD", "-m", "otro PR"));
    const dentro = ensayar(dir);
    expect(dentro.status, dentro.log).toBe(0);
  });

  it("si no se sabe dónde está main, no se publica", () => {
    const { dir, git } = repo();
    git("update-ref", "-d", "refs/remotes/origin/main");
    const r = ensayar(dir);
    expect(r.status, r.log).toBe(1);
    expect(r.log).toMatch(/que no está en main/);
  });

  it("lanza cada paso con `bash -e`, como Actions: corta en el primer fallo, y sin `pipefail`", () => {
    const { dir, commit } = repo(minimo({ guard: "false\necho sigue" }));
    const corta = ensayar(dir);
    expect(corta.status, corta.log).toBe(1);
    expect(corta.log).toMatch(/el paso `guard` de release\.yml falla/);
    expect(corta.log).not.toContain("sigue");
    // Sin `shell:` en release.yml, Actions no pone `pipefail`: ensayar con él
    // daría por roto un paso que en el run del tag pasa.
    writeFileSync(join(dir, ".github/workflows/release.yml"), minimo({ guard: "false | true" }));
    commit("pipe");
    const pipe = ensayar(dir);
    expect(pipe.status, pipe.log).toBe(0);
  });

  it("si reltag no resuelve el modo publish, no da nada por ensayado", () => {
    const r = ensayar(repo(minimo({ reltag: 'echo "mode=reconcile" >> "$GITHUB_OUTPUT"' })).dir);
    expect(r.status, r.log).toBe(1);
    expect(r.log).toMatch(/reltag resolvió modo reconcile, no publish/);
    expect(r.log).not.toContain("── guard");
  });

  it("con cambios sin commitear no ensaya: el tag no los llevaría", () => {
    const { dir } = repo();
    writeFileSync(join(dir, "README.md"), "otra cosa\n");
    const r = ensayar(dir);
    expect(r.status, r.log).toBe(1);
    expect(r.log).toMatch(/cambios sin commitear/);
    expect(r.log).toContain("README.md");
  });

  it("sin una versión SemVer sale 2 con el uso, sin mirar el repo", () => {
    const r = ensayar(join(root, "no-existe"), {}, "v1.0.0-rc.4");
    expect(r.status, r.log).toBe(2);
    expect(r.log).toMatch(/^uso: /);
  });
});

describe("release-rehearsal.yml", () => {
  it("solo se lanza a mano, con la versión como input obligatorio", () => {
    expect(Object.keys(ensayo.on)).toEqual(["workflow_dispatch"]);
    expect(ensayo.on["workflow_dispatch"]?.inputs?.["version"]?.required).toBe(true);
  });

  it("es inocuo: solo lectura, sin id-token y sin secretos", () => {
    // Sobre el YAML que se ejecuta, no sobre los comentarios que lo explican.
    const ejecutable = TEXTO_ENSAYO.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
    expect(ensayo.permissions).toEqual({ contents: "read" });
    // Un `permissions:` en el job mandaría sobre el del workflow.
    for (const job of Object.values(ensayo.jobs)) expect(job?.permissions).toBeUndefined();
    expect(ejecutable).not.toMatch(/id-token/);
    expect(ejecutable).not.toMatch(/\bsecrets\b/);
  });

  it("usa el mismo runner, el MISMO Node, la misma instalación y el mismo Playwright que release.yml", () => {
    expect(Object.values(ensayo.jobs)[0]?.["runs-on"]).toBe(release.jobs["publish"]?.["runs-on"]);
    expect(nodeDe(pasosEnsayo)).toBe(nodeDe(pasosRelease));
    for (const re of [/^npm ci$/, /^npx playwright install --with-deps chromium$/]) {
      const enRelease = porRun(pasosRelease, re)?.run;
      expect(enRelease, String(re)).toBeDefined();
      expect(porRun(pasosEnsayo, re)?.run, String(re)).toBe(enRelease);
    }
  });

  it("su publish es el de release.yml con --dry-run, y el dist-tag sale del ensayo", () => {
    const publicar = porRun(pasosEnsayo, /npm publish/);
    expect(publicar?.run).toBe('npm publish --dry-run --tag "$APPLIED_TAG"');
    expect(publicar?.env?.["APPLIED_TAG"]).toBe("${{ steps.ensayo.outputs.tag }}");
    // Sin --dry-run es la línea exacta que ejecuta release.yml.
    const real = porRun(pasosRelease, /npm publish --tag/)?.run ?? "";
    expect(real).toContain((publicar?.run ?? "").replace("--dry-run ", ""));
  });

  it("la versión del input llega por entorno, nunca interpolada en el script", () => {
    const paso = pasosEnsayo.find((p) => p.id === "ensayo");
    expect(paso?.run).toBe('node scripts/rehearse-release.mjs "$IN_VERSION"');
    expect(paso?.env?.["IN_VERSION"]).toBe("${{ inputs.version }}");
    for (const p of pasosEnsayo) expect(p.run ?? "").not.toMatch(/\$\{\{/);
  });
});
