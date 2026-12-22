/**
 * release-workflow.test.ts — el camino de publicación de `release.yml`.
 *
 * `release.yml` solo se ejecuta de verdad al pushear un tag `v*`, que en este
 * repo es irreversible (ruleset 16867949: los tags `v*` no se pueden borrar ni
 * mover). Lo que se pueda comprobar ANTES de ese momento se comprueba aquí:
 *  - que las lecturas del registro posteriores al publish tienen espera;
 *  - que «Publicar» no deja el job en rojo por una versión que ya estaba, ni
 *    da por buena una que no lo está, y que quien compara su contenido con el
 *    tag —el paso siguiente— corre también por ese camino;
 *  - que la derivación del dist-tag rechaza una prerelease que derivaría
 *    `latest`, sin cambiar ninguna derivación normal;
 *  - que dos releases no corren a la vez.
 * Los pasos se ejecutan con el `run:` REAL del workflow, no con una copia: una
 * copia del script probaría la copia.
 */
import { afterEach, beforeAll, describe, it, expect } from "vitest";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { deriveDistTag } from "../../scripts/verify-provenance.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

interface Paso {
  id?: string;
  name?: string;
  if?: string;
  run?: string;
  env?: Record<string, string>;
  "continue-on-error"?: unknown;
}
interface Workflow {
  concurrency?: unknown;
  jobs: Record<string, { steps: Paso[]; "timeout-minutes"?: number } | undefined>;
}

const release = parse(readFileSync(join(root, ".github/workflows/release.yml"), "utf8")) as Workflow;
const pasos = release.jobs["publish"]?.steps ?? [];

function paso(criterio: (p: Paso) => boolean, que: string): Paso & { run: string } {
  const p = pasos.find(criterio);
  if (!p || typeof p.run !== "string") throw new Error(`release.yml no tiene el paso ${que}`);
  return { ...p, run: p.run };
}
const porNombre = (nombre: string): Paso & { run: string } => paso((p) => p.name === nombre, `«${nombre}»`);

const publicar = porNombre("Publicar");
const verificar = porNombre("Verificar la provenance publicada");
const registrar = porNombre("Registrar la publicación en la GitHub Release");
const durable = porNombre("Verificar el registro durable");

/** Líneas que se ejecutan: sin comentarios de bash ni líneas vacías. */
const ejecutables = (run: string): string[] =>
  run.split("\n").map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("#"));

describe("los releases van de uno en uno", () => {
  it("un solo grupo para todos los tags, y los que esperan no se cancelan entre sí", () => {
    // Exacto a propósito: un `group` con `${{ github.ref }}` deja correr dos
    // tags a la vez, y sin `queue: max` el tercero cancela al segundo.
    expect(release.concurrency).toEqual({ group: "release", queue: "max" });
  });
});

describe("las lecturas del registro tras publicar tienen espera", () => {
  it("el Registrar lee la versión y los dist-tags con registry-snapshot, no con `npm view` a pelo", () => {
    const lineas = ejecutables(registrar.run);
    expect(lineas.filter((l) => /\bnpm view\b/.test(l))).toEqual([]);
    const llamada = registrar.run.slice(registrar.run.indexOf("node scripts/registry-snapshot.mjs"));
    expect(llamada).toMatch(/^node scripts\/registry-snapshot\.mjs "\$VERSION"/);
    for (const flag of [
      '--dist-tag "$APPLIED_TAG"',
      '--wait-for-publish "$ESPERA_REGISTRO"',
      "--meta-out /tmp/npm-meta.json",
      "--dist-tags-out /tmp/npm-dist-tags.json",
    ]) {
      expect(llamada).toContain(flag);
    }
    // Y el guard que decide sigue leyendo exactamente esos dos ficheros.
    expect(registrar.run).toContain('readFileSync("/tmp/npm-meta.json"');
    expect(registrar.run).toContain('readFileSync("/tmp/npm-dist-tags.json"');
  });

  it("espera 600 s al publicar y 0 en reconcile", () => {
    // Más de los 300 s que la CDN del registro guarda una copia (`max-age=300`).
    expect(registrar.env?.["ESPERA_REGISTRO"]).toBe(
      "${{ steps.reltag.outputs.mode == 'publish' && '600' || '0' }}",
    );
  });

  it("la primera lectura tras publicar espera 1800 s: npm analiza la versión antes de mostrarla", () => {
    // El 2026-07-28 npm empezó a analizar cada versión antes de hacerla visible:
    // «typically around five minutes», 15 o más en horas punta. Con 180 s, un
    // release bien publicado podía acabar en rojo.
    expect(verificar.run).toContain('--wait-for-publish "$ESPERA_ANALISIS"');
    expect(verificar.env?.["ESPERA_ANALISIS"]).toBe(
      "${{ steps.reltag.outputs.mode == 'publish' && '1800' || '180' }}",
    );
  });

  it("las DOS invocaciones de verify-provenance tienen espera", () => {
    // Invocaciones, no menciones: las notas de la Release citan el script.
    const llamadas = pasos.filter((p) => p.run?.includes("node scripts/verify-provenance.mjs"));
    expect(llamadas.map((p) => p.name)).toEqual([
      "Verificar la provenance publicada",
      "Verificar el registro durable",
    ]);
    expect(durable.run).toMatch(/--wait-for-publish 600\b/);
  });

  it("las cuatro esperas, agotadas una detrás de otra, caben en el tope del job", () => {
    // Subir una espera sin subir `timeout-minutes` haría que GitHub cancelara el
    // job a mitad de una, sin el mensaje que dice qué hacer. Los 20 minutos son
    // para instalar y para el `verify` de `prepublishOnly`.
    const segundos = (texto: string | undefined): number =>
      Math.max(...[...(texto ?? "").matchAll(/\b\d{3,}\b/g)].map((m) => Number(m[0])));
    const esperas = [
      segundos(publicar.env?.["ESPERA_YA_PUBLICADA"]),
      segundos(verificar.env?.["ESPERA_ANALISIS"]),
      segundos(registrar.env?.["ESPERA_REGISTRO"]),
      segundos(/--wait-for-publish \d+/.exec(durable.run)?.[0]),
    ];
    expect(esperas).toEqual([1800, 1800, 600, 600]);
    const minutos = esperas.reduce((a, b) => a + b, 0) / 60;
    expect(release.jobs["publish"]?.["timeout-minutes"]).toBeGreaterThanOrEqual(minutos + 20);
  });

  it("todo script de node que invoca release.yml existe en el árbol", () => {
    const scripts = [...new Set(pasos.flatMap((p) => [...(p.run ?? "").matchAll(/node (scripts\/[\w./-]+\.mjs)/g)].map((m) => m[1] ?? "")))];
    expect(scripts.length).toBeGreaterThan(0);
    for (const s of scripts) expect(existsSync(join(root, s)), s).toBe(true);
  });
});

/**
 * bash de verdad. En Linux/macOS, el del PATH. En Windows, el de Git for
 * Windows por ruta absoluta: `bash` a secas puede resolver a otro (WSL) o a
 * nada, según desde dónde se lance vitest. Los runners windows de GitHub y el
 * entorno del repo traen Git for Windows; si no está, el bloque se SALTA y lo
 * dice, en vez de pasar en vacío.
 */
function buscarBash(): string | null {
  if (process.platform !== "win32") return "bash";
  const gitBash = join(process.env["ProgramFiles"] ?? "C:\\Program Files", "Git", "bin", "bash.exe");
  return existsSync(gitBash) ? gitBash : null;
}
const BASH = buscarBash();
/** El bash de Git for Windows entiende `C:/…`; con barras invertidas habría que escapar. */
const ruta = (p: string): string => p.replaceAll("\\", "/");

// ─── «Publicar», con un npm de mentira ──────────────────────────────────

const VERSION = "1.0.0-rc.4";
interface Respuesta {
  exit: number;
  stdout?: string;
  stderr?: string;
}
/** Lo que contesta el npm de mentira a `npm view …` y a `npm publish …`, por orden; la última se repite. */
interface Guion {
  view: Respuesta[];
  publish?: Respuesta[];
}

const VISIBLE: Respuesta = { exit: 0, stdout: JSON.stringify({ version: VERSION, gitHead: "c0ffee", dist: {} }) };
const E404: Respuesta = {
  exit: 1,
  stderr: `npm error code E404\nnpm error 404 No match found for version ${VERSION}\n`,
};
const PUBLICA: Respuesta = { exit: 0, stdout: `+ reactigoded@${VERSION}\n` };
/** npm 11 comprueba la versión ANTES del PUT y lo dice sin código: ni `E403` ni `code`. */
const YA_EXISTE: Respuesta = {
  exit: 1,
  stderr: `npm error You cannot publish over the previously published versions: ${VERSION}.\n`,
};
/** Un fallo de verdad (aquí, prepublishOnly). El 7 permite ver que se propaga ESE código. */
const FALLA: Respuesta = { exit: 7, stderr: "npm error command failed: npm run verify\n" };

/** El npm de mentira: anota cómo lo llaman y contesta lo que toca del guion. */
const NPM_FALSO = `const fs = require("node:fs");
const path = require("node:path");
const args = process.argv.slice(2);
const registro = path.join(__dirname, "llamadas.jsonl");
const previas = fs.existsSync(registro) ? fs.readFileSync(registro, "utf8").split("\\n").filter(Boolean) : [];
fs.appendFileSync(registro, JSON.stringify(args) + "\\n");
const lista = JSON.parse(fs.readFileSync(path.join(__dirname, "guion.json"), "utf8"))[args[0]] ?? [];
const n = previas.filter((l) => JSON.parse(l)[0] === args[0]).length;
const r = lista[Math.min(n, lista.length - 1)] ?? { exit: 99, stderr: "npm de mentira: llamada sin guion\\n" };
process.stdout.write(r.stdout ?? "");
process.stderr.write(r.stderr ?? "");
process.exitCode = r.exit;
`;

const cajas: string[] = [];
afterEach(() => {
  for (const c of cajas.splice(0)) rmSync(c, { recursive: true, force: true });
});

/**
 * Un directorio con lo que los dos pasos necesitan del checkout: package.json,
 * los dos scripts de verdad y el npm de mentira.
 *
 * El paso ejecuta `npm publish`. Que lo reciba el npm de mentira depende del
 * PATH, así que hay tres redes por si eso fallara: el paquete es `private` (npm
 * se niega a publicarlo), el registro configurado es un puerto cerrado, y
 * `ejecutar` no arranca el paso si `npm` no resuelve al de mentira.
 */
function montarCaja(guion: Guion): string {
  const dir = mkdtempSync(join(tmpdir(), "release-publicar-"));
  cajas.push(dir);
  mkdirSync(join(dir, "bin"));
  mkdirSync(join(dir, "scripts"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "reactigoded", version: VERSION, private: true }));
  for (const s of ["registry-snapshot.mjs", "verify-provenance.mjs"]) {
    copyFileSync(join(root, "scripts", s), join(dir, "scripts", s));
  }
  const falso = join(dir, "bin", "npm-falso.cjs");
  writeFileSync(falso, NPM_FALSO);
  writeFileSync(join(dir, "bin", "guion.json"), JSON.stringify(guion));
  // Para bash. Con la ruta absoluta escrita: con `$0` o un shebang de node,
  // Git Bash tendría que traducir `/c/…`, y no lo hace si el entorno trae
  // MSYS_NO_PATHCONV.
  writeFileSync(join(dir, "bin", "npm"), `#!/bin/sh\nexec node "${ruta(falso)}" "$@"\n`);
  chmodSync(join(dir, "bin", "npm"), 0o755);
  // Para node en Windows, que lanza npm vía cmd.exe, y cmd.exe busca `npm.cmd`.
  writeFileSync(join(dir, "bin", "npm.cmd"), '@node "%~dp0npm-falso.cjs" %*\r\n');
  return dir;
}

interface Resultado {
  status: number | null;
  log: string;
  /** Los argumentos de cada llamada a npm, en orden. */
  llamadas: string[][];
}

/** Ejecuta el `run:` de un paso en la caja como Actions: `bash -e <fichero>`. */
function ejecutar(p: { run: string }, caja: string, env: Record<string, string>): Resultado {
  const bin = join(caja, "bin");
  writeFileSync(join(caja, "paso.sh"), p.run);
  writeFileSync(
    join(caja, "lanzar.sh"),
    [
      'if [ "$(command -v npm)" -ef "$1/npm" ]; then exec bash -e "$2"; fi',
      'echo "npm no resuelve al de mentira: $(command -v npm)" >&2',
      "exit 97",
      "",
    ].join("\n"),
  );
  // En Windows la variable puede llamarse `Path`: con las dos formas a la vez
  // no está claro cuál gana, así que se quitan todas y se pone una.
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== "PATH"));
  const r = spawnSync(BASH ?? "bash", [ruta(join(caja, "lanzar.sh")), ruta(bin), ruta(join(caja, "paso.sh"))], {
    cwd: caja,
    encoding: "utf8",
    env: {
      ...base,
      PATH: [bin, dirname(process.execPath), process.env["PATH"] ?? ""].join(delimiter),
      npm_config_registry: "http://127.0.0.1:9/",
      ...env,
    },
  });
  const anotadas = join(bin, "llamadas.jsonl");
  return {
    status: r.status,
    log: `${r.stdout}${r.stderr}`,
    llamadas: existsSync(anotadas)
      ? readFileSync(anotadas, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as string[])
      : [],
  };
}

const LECTURA_PREVIA = ["view", `reactigoded@${VERSION}`, "version"];
const CONFIRMACION = ["view", `reactigoded@${VERSION}`, "--json"];
const PUBLISH = ["publish", "--tag", "rc"];

describe.skipIf(BASH === null)("«Publicar»: una versión que ya existe no tumba el job", { timeout: 300_000 }, () => {
  const lanzar = (guion: Guion, espera: string): Resultado =>
    ejecutar(publicar, montarCaja(guion), { APPLIED_TAG: "rc", ESPERA_YA_PUBLICADA: espera });

  it("primer publish: una lectura, `npm publish` y nada más — sin espera", () => {
    const r = lanzar({ view: [E404], publish: [PUBLICA] }, "5");
    expect(r.status, r.log).toBe(0);
    expect(r.llamadas).toEqual([LECTURA_PREVIA, PUBLISH]);
  });

  it("la versión ya es visible: no se publica y se dice", () => {
    const r = lanzar({ view: [VISIBLE] }, "5");
    expect(r.status, r.log).toBe(0);
    expect(r.llamadas).toEqual([LECTURA_PREVIA]);
    expect(r.log).toMatch(/::notice::reactigoded@1\.0\.0-rc\.4 ya existe en el registro/);
  });

  it("re-run con una réplica atrasada: npm no deja publicar encima, se confirma y se sigue", () => {
    // La lectura previa y la primera confirmación dicen «no existe»; la
    // segunda, 2 s después, ya la ve. Antes el job moría en el publish.
    const r = lanzar({ view: [E404, E404, VISIBLE], publish: [YA_EXISTE] }, "60");
    expect(r.status, r.log).toBe(0);
    expect(r.llamadas).toEqual([LECTURA_PREVIA, PUBLISH, CONFIRMACION, CONFIRMACION]);
    expect(r.log).toMatch(/::notice::npm publish salió con 1, pero reactigoded@1\.0\.0-rc\.4 está en el registro/);
    expect(r.log).not.toMatch(/::error::/);
  });

  it("un publish que falla de verdad sigue fallando, con el código de npm", () => {
    const r = lanzar({ view: [E404], publish: [FALLA] }, "0");
    expect(r.status, r.log).toBe(7);
    expect(r.llamadas).toEqual([LECTURA_PREVIA, PUBLISH, CONFIRMACION]);
    expect(r.log).toMatch(/::error::npm publish falló \(exit 7\)/);
    expect(r.log).not.toMatch(/::notice::/);
  });

  it("si el registro no contesta, no se da por publicada", () => {
    const sinPermiso: Respuesta = { exit: 1, stderr: "npm error code E401\nnpm error 401 Unauthorized\n" };
    const r = lanzar({ view: [E404, sinPermiso, VISIBLE], publish: [FALLA] }, "60");
    expect(r.status, r.log).toBe(7);
    expect(r.llamadas).toEqual([LECTURA_PREVIA, PUBLISH, CONFIRMACION]);
  });

  it("el workflow espera 180 s para confirmarlo, y 1800 en un re-run", () => {
    // En un re-run la versión puede seguir en el análisis de npm: la publicó el
    // intento anterior. En el primero, el fallo suele ser de verdad.
    expect(publicar.env?.["ESPERA_YA_PUBLICADA"]).toBe("${{ github.run_attempt == '1' && '180' || '1800' }}");
    expect(publicar.if).toBe("steps.reltag.outputs.mode == 'publish'");
  });
});

describe("«ya existe» no es «es la de este tag»: la compara el paso siguiente", () => {
  it("la provenance se verifica justo después de Publicar, siempre, y contra el commit del tag", () => {
    const nombres = pasos.map((p) => p.name);
    expect(nombres.indexOf(verificar.name)).toBe(nombres.indexOf("Publicar") + 1);
    // Sin `if:` corre en los tres caminos de Publicar y en reconcile. Y un paso
    // con `continue-on-error` dejaría seguir al job tras un rojo.
    expect(verificar.if).toBeUndefined();
    expect(pasos.filter((p) => p["continue-on-error"] !== undefined)).toEqual([]);
    expect(verificar.env?.["TAG_COMMIT"]).toBe("${{ steps.reltag.outputs.tag_commit }}");
    expect(verificar.run).toMatch(/node scripts\/verify-provenance\.mjs "\$VERSION"/);
    expect(verificar.run).toMatch(/--commit "\$TAG_COMMIT"/);
  });

  // El otro caso, la versión publicada desde OTRO commit, está en
  // `verify-provenance.test.ts` (necesita un bundle de attestations).
  it.skipIf(BASH === null)(
    "una versión publicada a mano pasa por «Publicar» y muere en la provenance",
    { timeout: 300_000 },
    () => {
      const caja = montarCaja({ view: [VISIBLE] });
      const previo = ejecutar(publicar, caja, { APPLIED_TAG: "rc", ESPERA_YA_PUBLICADA: "5" });
      expect(previo.status, previo.log).toBe(0);
      const r = ejecutar(verificar, caja, {
        VERSION,
        REL_TAG: `v${VERSION}`,
        TAG_COMMIT: "c0ffee",
        GITHUB_REPOSITORY: "ivangc1/reactigoded",
        ESPERA_ANALISIS: "60",
      });
      expect(r.status, r.log).toBe(1);
      expect(r.log).toMatch(/no tiene attestations/);
    },
  );

  it.skipIf(BASH === null)(
    "mientras npm no la muestra, pregunta otra vez y lo dice en el log",
    { timeout: 300_000 },
    () => {
      const caja = montarCaja({ view: [E404, VISIBLE] });
      const r = ejecutar(verificar, caja, {
        VERSION,
        REL_TAG: `v${VERSION}`,
        TAG_COMMIT: "c0ffee",
        GITHUB_REPOSITORY: "ivangc1/reactigoded",
        ESPERA_ANALISIS: "60",
      });
      expect(r.llamadas).toEqual([CONFIRMACION, CONFIRMACION]);
      expect(r.log).toMatch(/reactigoded@1\.0\.0-rc\.4 todavía no visible \(404\)/);
      // Ya la ve, y pasa a juzgarla: la de este guion no trae attestations.
      expect(r.log).toMatch(/no tiene attestations/);
    },
  );
});

// ─── La derivación del dist-tag ─────────────────────────────────────────

interface ResultadoPaso {
  status: number;
  log: string;
  outputs: Map<string, string>;
}

/**
 * Ejecuta el `run:` de un paso una vez por versión, con `PKG=<versión>` y su
 * propio `GITHUB_OUTPUT`, con `-e` como Actions. Cada versión corre en una
 * SUBSHELL del mismo proceso bash: arrancar un bash por versión costaba de 2 a
 * 43 s por arranque en Windows con la máquina cargada (medido), y el bloque
 * entero no cabía en ningún timeout razonable.
 */
function ejecutarPasoEnLote(run: string, versiones: string[]): Map<string, ResultadoPaso> {
  const dir = mkdtempSync(join(tmpdir(), "release-paso-"));
  try {
    writeFileSync(join(dir, "paso.sh"), run);
    writeFileSync(
      join(dir, "lote.sh"),
      [
        'paso="$1"; dir="$2"; shift 2; i=0',
        'for v in "$@"; do',
        "  i=$((i + 1))",
        '  : > "$dir/out-$i"',
        '  ( set -e; PKG="$v"; GITHUB_OUTPUT="$dir/out-$i"; . "$paso" ) > "$dir/log-$i" 2>&1',
        '  echo "$?" > "$dir/status-$i"',
        "done",
        "",
      ].join("\n"),
    );
    const r = spawnSync(
      BASH ?? "bash",
      ["--noprofile", "--norc", ruta(join(dir, "lote.sh")), ruta(join(dir, "paso.sh")), ruta(dir), ...versiones],
      { encoding: "utf8" },
    );
    if (r.status !== 0) throw new Error(`el lote de bash falló (${String(r.status)}): ${r.stderr}`);
    return new Map(
      versiones.map((v, n) => {
        const leer = (que: string): string => readFileSync(join(dir, `${que}-${String(n + 1)}`), "utf8");
        const outputs = new Map(
          leer("out")
            .split("\n")
            .filter((l) => l.includes("="))
            .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)] as const),
        );
        return [v, { status: Number(leer("status").trim()), log: leer("log"), outputs }] as const;
      }),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe.skipIf(BASH === null)("derivación del dist-tag: el `run:` real del paso disttag", () => {
  const disttag = paso((p) => p.id === "disttag", "disttag");

  // Medido sobre el paso de 8dc07b5 y repetido sobre este: ninguna fila normal
  // cambia.
  const DERIVA: [string, string][] = [
    ["1.0.0", "latest"],
    ["1.0.1", "latest"],
    ["2.0.0", "latest"],
    ["1.0.0+build.5", "latest"],
    // Metadata de build con guion: sigue siendo estable, sigue yendo a latest.
    ["1.0.0+build-latest", "latest"],
    ["1.0.0-rc.4", "rc"],
    ["1.0.0-rc", "rc"],
    ["1.0.0-rc.1+build.5", "rc"],
    ["1.0.0-beta.27", "beta"],
    ["1.0.0-alpha.1", "alpha"],
    ["2.0.0-next.0", "next"],
    ["1.0.0-x-y.1", "x-y"],
    ["1.0.0-RC.1", "RC"],
  ];
  const RECHAZA: [string, RegExp][] = [
    // Prereleases cuyo identificador se llama como el canal estable.
    ["1.0.0-latest.1", /es una prerelease y deriva el dist-tag 'latest'/],
    ["1.0.0-latest", /es una prerelease y deriva el dist-tag 'latest'/],
    // Ya rechazadas antes, por tag inválido: siguen igual.
    ["1.0.0-0", /dist-tag derivado inválido: '0'/],
    ["1.0.0-2026.1", /dist-tag derivado inválido: '2026'/],
    ["1.0.0-1rc", /dist-tag derivado inválido: '1rc'/],
    ["1.0.0+build-5", /dist-tag derivado inválido: '5'/],
  ];

  let lote = new Map<string, ResultadoPaso>();
  beforeAll(() => {
    lote = ejecutarPasoEnLote(disttag.run, [...DERIVA, ...RECHAZA].map(([v]) => v));
  }, 300_000);
  const resultado = (version: string): ResultadoPaso => {
    const r = lote.get(version);
    if (!r) throw new Error(`el lote no ejecutó ${version}`);
    return r;
  };

  it.each(DERIVA)("%s → %s, igual que deriveDistTag de verify-provenance", (version, tag) => {
    const r = resultado(version);
    expect(r.status, r.log).toBe(0);
    expect(r.outputs.get("tag")).toBe(tag);
    // La réplica independiente del verificador tiene que estar de acuerdo:
    // si divergen, el registro durable fallaría su propia comprobación.
    expect(deriveDistTag(version)).toBe(tag);
  });

  it.each(RECHAZA)("%s se rechaza antes de instalar nada", (version, motivo) => {
    const r = resultado(version);
    expect(r.status).toBe(1);
    expect(r.log).toMatch(motivo);
    expect(r.outputs.has("tag")).toBe(false);
  });
});
