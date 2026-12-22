#!/usr/bin/env node
/**
 * rehearse-release.mjs — ensaya, SIN publicar, los pasos previos al publish de
 * `release.yml` para la versión que se va a taguear.
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * Un tag `v*` no se puede borrar ni mover (ruleset 16867949), así que un fallo
 * DETERMINISTA del run del tag quema el número de versión: rc.1 murió en el
 * paso de publicar. Lo que se pueda ejecutar antes de crear el tag se ejecuta
 * aquí, en el workflow `release-rehearsal.yml` (manual) o en local.
 *
 * ─── Sin copia que pueda divergir ───────────────────────────────────────
 * No hay una segunda versión de esos pasos: este script lee `release.yml` DEL
 * MISMO COMMIT y ejecuta el `run:` de cada `id` de `PASOS` con su propio
 * `env:`, y con `bash -e`, que es como lo lanza Actions. Las expresiones de
 * `env:` se resuelven como en un push del tag: `inputs.version` llega vacía y
 * `steps.X.outputs.Y` es lo que escribió el paso X.
 *
 * Lo que no sabe reproducir es un FALLO, no una suposición: un `id` que
 * desaparece, otra expresión, otro `if:`, una clave como `shell:`, un valor por
 * defecto del workflow, otra variable `GITHUB_*`. Un ensayo en verde tiene que
 * querer decir que se ejecutó lo mismo. Lo fija
 * `src/_audit/release-rehearsal.test.ts`.
 *
 * ─── Qué simula ─────────────────────────────────────────────────────────
 * El entorno de un push del tag `v<versión>` sobre el commit actual:
 * GITHUB_EVENT_NAME=push, GITHUB_REF=refs/tags/v<versión>, GITHUB_SHA=HEAD.
 *
 * El tag simulado NO se crea en el repo. Un `v*` olvidado ahí —una excepción,
 * un Ctrl+C— saldría con el siguiente `git push --tags`, y empujar un tag `v*`
 * PUBLICA. Se crea en un clon bare temporal que comparte los objetos, y los
 * pasos lo ven con `GIT_DIR`. Si el tag ya existe en el repo, el clon lo trae,
 * y el guard fallará si no apunta a HEAD: es lo que pasaría al publicar.
 *
 * El guard también exige que el commit esté en `main`. Aquí `main` es el
 * `origin/main` del repo donde se lanza, tal como esté: en local, haz antes
 * `git fetch origin`.
 *
 * ─── Contrato ───────────────────────────────────────────────────────────
 *   node scripts/rehearse-release.mjs <versión> [--root <dir>]
 * • Exit 0: los cinco pasos pasan; escribe `tag=<dist-tag>` y
 *   `version=<versión>` en GITHUB_OUTPUT si existe.
 * • Exit 1: falla un paso (su salida se imprime), el árbol tiene cambios sin
 *   commitear o no se puede ensayar. Exit 2: uso.
 */
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";
import { deriveDistTag } from "./verify-provenance.mjs";

/** Los pasos de release.yml que se ensayan, en orden. */
export const PASOS = ["npm-minimo", "reltag", "guard", "readme", "disttag"];

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/** Las claves de un paso que el ensayo reproduce. Las demás cambian cómo corre (`shell:`, `working-directory:`…). */
const CLAVES = new Set(["id", "name", "if", "env", "run"]);
/** La única condición que reproduce: la comprueba con la salida de `reltag`. */
const SOLO_PUBLISH = "steps.reltag.outputs.mode == 'publish'";
/**
 * Las variables de Actions que un paso ensayado puede usar: las que el ensayo
 * pone. Otra traería el valor del run del ensayo (`GITHUB_WORKFLOW_REF`) o
 * pasaría datos al paso siguiente por un camino que aquí no existe
 * (`GITHUB_ENV`).
 */
const VARIABLES = new Set([
  "GITHUB_EVENT_NAME",
  "GITHUB_REF",
  "GITHUB_REF_NAME",
  "GITHUB_REF_TYPE",
  "GITHUB_SHA",
  "GITHUB_OUTPUT",
]);

/**
 * El `run:` y el `env:` de cada paso de `PASOS`, leídos de release.yml. Lanza
 * si falta alguno o si usa algo que el ensayo no reproduce.
 */
export function extraerPasos(textoWorkflow) {
  const wf = parse(textoWorkflow);
  const job = wf?.jobs?.publish;
  if (wf?.defaults !== undefined || job?.defaults !== undefined) {
    throw new Error("release.yml tiene `defaults:`, que el ensayo no sabe reproducir.");
  }
  return Object.fromEntries(
    PASOS.map((id) => {
      const p = (job?.steps ?? []).find((s) => s?.id === id);
      if (!p || typeof p.run !== "string") {
        throw new Error(`release.yml no tiene un paso con id \`${id}\` y run: el ensayo no puede ejecutarlo.`);
      }
      const ajena = Object.keys(p).find((k) => !CLAVES.has(k));
      if (ajena !== undefined) {
        throw new Error(`el paso \`${id}\` de release.yml usa \`${ajena}:\`, que el ensayo no sabe reproducir.`);
      }
      if (p.if !== undefined && p.if !== SOLO_PUBLISH) {
        throw new Error(`el paso \`${id}\` de release.yml tiene un \`if:\` que el ensayo no sabe evaluar: ${String(p.if)}`);
      }
      const variable = [...p.run.matchAll(/\$\{?(GITHUB_\w+)/g)].map((m) => m[1]).find((v) => !VARIABLES.has(v));
      if (variable !== undefined) {
        throw new Error(`el paso \`${id}\` de release.yml usa \`$${variable}\`, que el ensayo no simula.`);
      }
      return [id, { run: p.run, env: { ...wf.env, ...job.env, ...p.env } }];
    }),
  );
}

/** El valor de `${{ expr }}` en un push del tag. Lanza si el ensayo no lo sabe. */
function resolver(expr, salidas) {
  // En un push, los inputs del dispatch llegan vacíos.
  if (expr === "inputs.version") return "";
  const m = /^steps\.([\w-]+)\.outputs\.([\w-]+)$/.exec(expr);
  const valor = m ? salidas[m[1]]?.[m[2]] : undefined;
  if (valor === undefined) {
    throw new Error(
      `el ensayo no sabe qué vale \`\${{ ${expr} }}\`: solo resuelve \`inputs.version\` y las salidas que ya han ` +
        "escrito los pasos anteriores (una que nadie escribe llegaría vacía en el run del tag).",
    );
  }
  return valor;
}

/** El entorno de un paso en un push del tag `v<versión>` sobre `sha`: el del evento y el `env:` del paso. */
export function entornoDePaso(env, { version, sha, salidas }) {
  const tag = `v${version}`;
  return {
    GITHUB_EVENT_NAME: "push",
    GITHUB_REF: `refs/tags/${tag}`,
    GITHUB_REF_NAME: tag,
    GITHUB_REF_TYPE: "tag",
    GITHUB_SHA: sha,
    ...Object.fromEntries(
      Object.entries(env).map(([clave, valor]) => [
        clave,
        String(valor).replace(/\$\{\{\s*(.*?)\s*\}\}/g, (_todo, expr) => resolver(expr, salidas)),
      ]),
    ),
  };
}

function buscarBash() {
  if (process.platform !== "win32") return "bash";
  const gitBash = join(process.env.ProgramFiles ?? "C:\\Program Files", "Git", "bin", "bash.exe");
  if (!existsSync(gitBash)) throw new Error("no se encuentra bash (Git for Windows) para ejecutar los pasos.");
  return gitBash;
}

/** bash de Git for Windows entiende `C:/…`. */
const ruta = (p) => p.replaceAll("\\", "/");

const leerSalida = (fichero) =>
  Object.fromEntries(
    readFileSync(fichero, "utf8")
      .split("\n")
      .filter((l) => l.includes("="))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );

/** Ejecuta los pasos en orden. Devuelve sus salidas, o `null` si alguno falla (ya impreso). */
function ejecutarPasos(pasos, { bash, dir, root, gitDir, version, sha }) {
  const salidas = {};
  for (const id of PASOS) {
    const fichero = join(dir, `${id}.sh`);
    const salida = join(dir, `${id}.out`);
    writeFileSync(fichero, pasos[id].run);
    writeFileSync(salida, "");
    const r = spawnSync(bash, ["-e", ruta(fichero)], {
      cwd: root,
      env: {
        ...process.env,
        ...entornoDePaso(pasos[id].env, { version, sha, salidas }),
        GITHUB_OUTPUT: ruta(salida),
        GIT_DIR: ruta(gitDir),
      },
      encoding: "utf8",
    });
    const log = `${r.stdout ?? ""}${r.stderr ?? ""}${r.error?.message ?? ""}`.trim();
    salidas[id] = leerSalida(salida);
    console.log(`\n── ${id} → exit ${String(r.status)}`);
    if (log) console.log(log.replace(/^/gm, "   "));
    if (r.status !== 0) {
      console.error(`::error::ensayo: el paso \`${id}\` de release.yml falla para v${version}. El run del tag fallaría igual.`);
      return null;
    }
    // Los demás pasos van condicionados a `mode == 'publish'`: es lo que tiene
    // que resolver reltag en un push del tag.
    if (id === "reltag" && salidas.reltag.mode !== "publish") {
      console.error(`::error::ensayo: reltag resolvió modo ${String(salidas.reltag.mode)}, no publish.`);
      return null;
    }
  }
  return salidas;
}

function main(argv) {
  const iRoot = argv.indexOf("--root");
  const root = resolve(iRoot >= 0 ? (argv[iRoot + 1] ?? ".") : ".");
  const version = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--root");
  if (!version || !SEMVER.test(version)) {
    console.error("uso: node scripts/rehearse-release.mjs <versión SemVer> [--root <dir>]");
    return 2;
  }
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  // Los pasos leen el árbol de trabajo y el tag apuntará a un commit: con
  // cambios sin commitear se ensayaría algo distinto de lo que se publica.
  const sucio = git("status", "--porcelain", "--untracked-files=no");
  if (sucio) {
    console.error(`::error::ensayo: hay cambios sin commitear, y el tag no los llevaría:\n${sucio}`);
    return 1;
  }
  const pasos = extraerPasos(readFileSync(join(root, ".github/workflows/release.yml"), "utf8"));
  const bash = buscarBash();
  const sha = git("rev-parse", "HEAD");
  const tag = `v${version}`;

  const dir = mkdtempSync(join(tmpdir(), "ensayo-release-"));
  let salidas;
  try {
    const gitDir = join(dir, "tag.git");
    git("clone", "--quiet", "--bare", "--shared", root, gitDir);
    const existe = git("--git-dir", gitDir, "tag", "--list", tag) !== "";
    // `update-ref` y no `git tag`: no depende de la configuración del usuario
    // (`tag.gpgsign` pediría una clave o abriría un editor).
    if (!existe) git("--git-dir", gitDir, "update-ref", `refs/tags/${tag}`, sha);
    // Un clon --bare no trae las ramas remotas, y el guard compara con
    // `origin/main`. Si el repo no la tiene, el clon tampoco: el guard falla.
    const main = git("for-each-ref", "--format=%(objectname)", "refs/remotes/origin/main");
    if (main) git("--git-dir", gitDir, "update-ref", "refs/remotes/origin/main", main);
    console.log(
      `ensayo de release.yml: ${tag} sobre ${sha.slice(0, 12)} ` +
        `(${existe ? "el tag ya existe en el repo" : "tag simulado: en el repo no se crea nada"})`,
    );
    salidas = ejecutarPasos(pasos, { bash, dir, root, gitDir, version, sha });
  } finally {
    // Con reintentos: en Windows un fichero recién usado puede tardar en
    // soltarse, y ese error taparía el resultado del ensayo.
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  if (salidas === null) return 1;

  // `verify-provenance` deriva el canal por su cuenta y lo compara con el
  // registro durable, pero DESPUÉS de publicar. Aquí todavía se puede evitar.
  const distTag = salidas.disttag.tag;
  const esperado = deriveDistTag(version);
  if (distTag !== esperado) {
    console.error(
      `::error::ensayo: \`disttag\` deriva '${String(distTag)}' para ${version} y verify-provenance espera ` +
        `'${esperado}': se publicaría en otro canal y el registro durable fallaría después.`,
    );
    return 1;
  }
  console.log(`\n✓ ensayo: los ${String(PASOS.length)} pasos previos al publish pasan; ${tag} se publicaría con --tag ${distTag}.`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `tag=${distTag}\nversion=${version}\n`);
  return 0;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  let codigo;
  try {
    codigo = main(process.argv.slice(2));
  } catch (err) {
    console.error(`::error::ensayo: ${err instanceof Error ? err.message : String(err)}`);
    codigo = 1;
  }
  process.exit(codigo);
}
