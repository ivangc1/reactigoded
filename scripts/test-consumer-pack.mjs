#!/usr/bin/env node
/**
 * test-consumer-pack.mjs — MEDIUM-1 gate beta.26.
 *
 * Tarball-real-install gate. Hace `npm pack` → instala el tarball en un
 * sandbox temporal → corre `tsc --noEmit` sobre un fixture que importa
 * desde `"reactigoded"` (root + subpaths).
 *
 * Diferencia vs `test:consumer-types(:nodenext)`:
 *   - Aquellos usan `compilerOptions.paths` para apuntar a `dist/`
 *     directamente. NO ejercitan resolución vía `node_modules` ni la
 *     interpretación del `exports` field por npm/node real.
 *   - Este script: pack + install + tsc valida el flow END-TO-END que
 *     un consumer real va a hacer. Caza issues que solo emergen con la
 *     publicación real:
 *       (a) `exports` field map aplicado por node/npm (subpaths
 *           `./server-safe`, `./cn`).
 *       (b) Peer deps resueltos por npm (incluida la cadena
 *           `@floating-ui/react` ^0.27 pre-1.0).
 *       (c) `.d.ts` paths resueltos desde `node_modules/reactigoded/`
 *           bajo NodeNext (sin trampolín de `paths` que enmascare
 *           extensiones relative ESM).
 *       (d) Condición `types` de los 9 subpaths CSS (`styles.ts`: imports de
 *           efecto de todos, wildcard `state/*.css` incluido, SIN
 *           `declare module "*.css"`). Desde TS 6 `noUncheckedSideEffectImports`
 *           vale `true` por defecto: si un export CSS pierde su `types` o el
 *           build deja de escribir el stub `dist/styles/css-side-effect.d.ts`,
 *           las celdas 6.0/7.1 fallan con TS2882 (5.9 no comprueba esos
 *           imports, así que su celda pasa igual).
 *
 * Patrón histórico que justifica el gate: Codex/Claude del cruce beta.25
 * propusieron `test:consumer-pack` precisamente porque `test:consumer-types`
 * pre-existente NO cazaba el bug NodeNext .d.ts (alias `@/` no resueltos
 * en .d.ts publicados — 259 errores TS2834 reproducidos por Codex en su
 * sandbox real con tarball, invisibles con `paths`). El presente gate
 * cubre esa categoría retroactivamente y previene regresiones similares
 * en el refactor Slot DS-wide upcoming.
 *
 * ─── Matriz de TypeScript del consumer (gate 1.0.0) ─────────────────────
 * Hasta RC3 el `typescript` del sandbox salía de `installedVersion()`: el
 * consumer se tipaba SOLO con el TypeScript del repo. Que el DS soporte una
 * versión de TS es una afirmación sobre sus consumers, no sobre su toolchain,
 * así que la lista es explícita: `CONSUMER_TS_VERSIONS` (versiones exactas
 * separadas por comas; default en `consumer-gates-common.mjs`, compartido con
 * `test-next-consumer.mjs`).
 *
 * Una CELDA = un sandbox limpio con UN `typescript` instalado con su nombre
 * real, como lo tendría un consumer, y las tres configs de `CONFIGS`
 * (Bundler, NodeNext y Bundler con la condición `react-server`):
 *   • `ts-<versión>` — una por versión de la lista, con los peers que fija el
 *     lockfile del repo.
 *   • `peers-suelo` — los SUELOS de `peerDependencies` (react/react-dom
 *     19.0.0 = `>=19.0.0`; `@floating-ui/react` 0.27.0; `clsx` 2.1.0) más
 *     `@types/react` / `@types/react-dom` de la línea 19.0. Con la versión de
 *     TS más alta de la lista. Cuesta como otra celda (instalación + un tsc
 *     por config: ~35 s medidos en local con dos configs; la de `react-server`
 *     suma 3-9 s) y es lo único que comprueba que los `.d.ts` publicados no
 *     usan tipos de peers más nuevos que el rango que declaramos.
 *
 * Cada celda imprime el `tsc --version` del propio sandbox y FALLA si no es
 * la versión pedida: el resumen no puede decir «7.1.2» por lo que se pidió,
 * solo por lo que corrió. Las celdas no se cortan en el primer fallo: se
 * corren todas y el resumen final dice cuáles fallaron (exit 1 si alguna).
 *
 * Invocación:
 *   - `npm run test:consumer-pack` (exige `dist/` construido: si falta
 *     `dist/index.d.ts` o `dist/index.js` muere ANTES de empaquetar).
 *   - `CONSUMER_TS_VERSIONS=7.1.2 npm run test:consumer-pack` para iterar
 *     con una sola versión.
 *   - Encadenado en `verify:unit` después de `test:consumer-types:nodenext`.
 *   - Encadenado en CI como step independiente (verify.yml).
 *
 * Flags y comportamiento:
 *   - `--ignore-scripts` en `npm pack`: best-effort. En npm 10 (CI Node
 *     22.12.0) el flag NO se respeta para `pack` y el script `prepare`
 *     (`patch-package`) corre igual. Lo dejamos por si npm lo arregla,
 *     pero NO dependemos de ello.
 *   - `--pack-destination=<tmpdir>`: en lugar de parsear el stdout de
 *     `npm pack --json` (frágil — `prepare` puede meter output pre-JSON
 *     y romper `JSON.parse`), pedimos a npm que escriba el `.tgz` en un
 *     directorio temporal. Luego un `readdirSync` localiza el archivo
 *     único. Inmune a output de scripts.
 *   - `--ignore-scripts` en `npm install` del sandbox: defensive — el
 *     tarball de reactigoded NO declara postinstall ni similar, pero los
 *     transitive deps de @floating-ui/react o @types/* podrían declarar
 *     scripts arbitrarios. Sandbox = no nos importan.
 *   - Copia del `package-lock.json` del repo al sandbox (sin
 *     `--no-package-lock`): codex P2 round 2 cazó que pin direct
 *     versions no es suficiente — transitivos como `scheduler:^0.27.0`,
 *     `tabbable:^6.0.0`, `csstype:^3.2.2` seguían flotando. Copiar el
 *     lockfile principal (que ya está resuelto a SHAs exactos por el
 *     `npm ci` de CI) garantiza que TODOS los nodos del grafo resuelvan
 *     al mismo bit que el repo. `reactigoded` (file:tarball) queda fuera
 *     del lockfile — el reconcile de `npm install` lo añade fresh sin
 *     tocar el resto.
 *   - `tsc` se invoca por RUTA (`node node_modules/typescript/bin/tsc`), no
 *     con `npx tsc`: si `typescript` faltara, `npx` en CI instalaría sin
 *     preguntar el paquete `tsc` del registro, que no es TypeScript.
 *   - Sandbox y pack-destination ambos en `os.tmpdir()` (ext4 nativo en
 *     Linux/WSL, NTFS aislado en Windows) — mismo principio que
 *     `~/reactigoded` migration: evitar el path NTFS via `/mnt/c` que
 *     corrompe binarios. Y crítico: nunca el tarball en `repoRoot`
 *     (`npm pack` por defecto lo deja en cwd, lo cual obligaba a un
 *     cleanup post-hoc frágil).
 *
 * Cleanup garantizado: cada sandbox se borra al acabar su celda y el
 * pack-destination en `finally`. No quedan artifacts en repoRoot.
 */
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  readdirSync,
  cpSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { execSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  assertDistBuilt,
  consumerTsVersions,
  tscBinIn,
  tscVersionIn,
} from "./consumer-gates-common.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const fixtureDir = resolve(repoRoot, "fixtures/consumer-pack");

const SANDBOX_PREFIX = "reactigoded-consumer-pack-";

const FIXTURE_FILES = [
  "app.tsx",
  "app-eopt-undefined.tsx",
  "rsc.tsx",
  // Subpaths CSS sin `declare module "*.css"`: cubre la condición `types`
  // de cada export CSS (punto (d) de la cabecera).
  "styles.ts",
  "tsconfig.bundler.json",
  "tsconfig.nodenext.json",
  "tsconfig.rsc.json",
];

/**
 * Bundler — emula consumer vite/webpack típico. Cazas: `.d.ts`
 * autocontradictorios (e.g., destructuring de props @internal que
 * stripInternal borró — Codex BLOCKER 3 beta.25).
 *
 * NodeNext — emula consumer ESM estricto con `type:module`. Cazas:
 * specifiers relative sin extensión en `.d.ts` publicados (TS2834 — Codex
 * catch del cruce beta.25, 259 errores reproducidos pre-fix).
 *
 * react-server — Bundler + `customConditions: ["react-server"]`, como
 * resuelve un bundler un Server Component; tipa solo `rsc.tsx`. Cazas: la
 * rama `react-server` de `exports["."]` borrada, con `types` al barrel de
 * cliente o a un `.d.ts` que no resuelve, con cada TypeScript de la matriz
 * (la fixture afirma que la raíz ES `reactigoded/server-safe` y que no trae
 * `Dialog` ni `useToast`). `test:rsc-fixture` no lo ve: llega al `.d.ts`
 * por `compilerOptions.paths`, sin pasar por `exports`. Cuesta un `tsc` más
 * por celda; la instalación ya está hecha.
 */
const CONFIGS = [
  { id: "bundler", tsconfig: "tsconfig.bundler.json" },
  { id: "nodenext", tsconfig: "tsconfig.nodenext.json" },
  { id: "react-server", tsconfig: "tsconfig.rsc.json" },
];

/**
 * Suelos de `peerDependencies` (package.json). `@types/*` no son peers, pero
 * son lo que un consumer con React 19.0 tiene instalado: la última 19.0.x
 * publicada, pineada EXACTA por la misma razón que el resto del sandbox.
 * Si se cambia un rango de `peerDependencies`, este objeto va en el mismo PR.
 */
const PEERS_SUELO = Object.freeze({
  "@floating-ui/react": "0.27.0",
  clsx: "2.1.0",
  react: "19.0.0",
  "react-dom": "19.0.0",
  "@types/react": "19.0.14",
  "@types/react-dom": "19.0.6",
});

// `npm publish --dry-run` exporta `npm_config_dry_run=true` y npm lo PROPAGA a
// todo comando npm anidado. Este gate corre DENTRO de `prepublishOnly`, así que
// bajo un dry-run el `npm pack` de abajo ANUNCIABA el tarball sin escribirlo
// ("npm notice reactigoded-x.y.z.tgz") y el gate moría con "esperaba 1 tarball,
// encontré 0" — siendo todo correcto. El `npm install` del sandbox habría caído
// igual. Este gate mide el ARTEFACTO REAL, así que la herencia se neutraliza:
// sin esto, `npm publish --dry-run` (el ensayo previo a una publicación
// IRREVERSIBLE) es inusable. Misma familia que #21.
const CHILD_ENV = { ...process.env };
delete CHILD_ENV.npm_config_dry_run;

/**
 * Wrapper para `execSync` que imprime el comando + propaga stdio del
 * proceso hijo. Si el comando falla, `execSync` lanza y el catch del
 * caller convierte el error en exit 1 con mensaje claro.
 */
function run(cmd, opts = {}) {
  console.log(`$ ${cmd}`);
  execSync(cmd, {
    stdio: "inherit",
    ...opts,
    env: { ...CHILD_ENV, ...opts.env },
  });
}

// Versiones EXACTAS instaladas en el node_modules del repo (resueltas
// por el lockfile principal). Garantiza que el gate use exactamente
// las mismas versiones de peers que el resto del CI del repo.
//
// Codex P2 round 1 sobre #108: usar rangos (`react: ">=19.0.0"` o incluso
// `^19.2.6`) hacía que el gate resolviera versiones distintas cada
// ejecución según lo que estuviera publicado en npm — releases futuras
// (e.g., React 20, FUI 0.28) podrían romper el gate sin que el repo
// cambiase. El gate debe ser DETERMINISTA respecto al estado del repo;
// las versiones exactas leídas de node_modules cumplen ese contrato.
// (`typescript` ya NO sale de aquí: ver «Matriz de TypeScript» arriba.)
function installedVersion(name) {
  const pkgPath = join(repoRoot, "node_modules", name, "package.json");
  return JSON.parse(readFileSync(pkgPath, "utf8")).version;
}

/** Compara dos versiones exactas `x.y.z[-pre]`; prerelease < release. */
function compararVersiones(a, b) {
  const [na, pa] = a.split("-", 2);
  const [nb, pb] = b.split("-", 2);
  const xa = na.split(".").map(Number);
  const xb = nb.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (xa[i] !== xb[i]) return xa[i] - xb[i];
  if (pa === pb) return 0;
  if (pa === undefined) return 1;
  if (pb === undefined) return -1;
  return pa < pb ? -1 : 1;
}

const seg = (ms) => `${(ms / 1000).toFixed(1)}s`;

/**
 * Una celda: sandbox limpio → install → `tsc --version` → Bundler + NodeNext.
 * Nunca lanza: registra filas (también la del fallo de instalación) y borra
 * su sandbox, para que una celda rota no impida medir las demás.
 */
function correrCelda(celda, tarballPath, filas) {
  const sandbox = mkdtempSync(join(tmpdir(), SANDBOX_PREFIX));
  console.log(`\n[consumer-pack] celda ${celda.id} — sandbox ${sandbox}`);
  const t0 = Date.now();
  try {
    const sandboxPkg = {
      name: "reactigoded-consumer-pack-test",
      version: "0.0.0-test",
      private: true,
      type: "module",
      dependencies: {
        reactigoded: `file:${tarballPath}`,
        "@floating-ui/react": celda.peers["@floating-ui/react"],
        clsx: celda.peers.clsx,
        react: celda.peers.react,
        "react-dom": celda.peers["react-dom"],
      },
      devDependencies: {
        typescript: celda.ts,
        "@types/react": celda.peers["@types/react"],
        "@types/react-dom": celda.peers["@types/react-dom"],
      },
    };
    writeFileSync(
      join(sandbox, "package.json"),
      JSON.stringify(sandboxPkg, null, 2),
    );
    for (const f of FIXTURE_FILES) cpSync(join(fixtureDir, f), join(sandbox, f));

    // Codex P2 round 2: copiar el lockfile del repo al sandbox para que
    // los TRANSITIVOS también queden pinned (sin esto, `scheduler:^0.27.0`,
    // `tabbable:^6.0.0`, `csstype:^3.2.2`, etc. resuelven a versiones
    // futuras que el repo no ha visto). El lockfile principal está
    // resuelto a SHAs exactos por `npm ci` del CI principal — el sandbox
    // hereda esa resolución íntegra. `reactigoded` (file:tarball) y lo que
    // la celda fija distinto del repo (otro `typescript`, los peers suelo)
    // no están en el lockfile principal; npm install lo añade fresh sin
    // tocar el resto del grafo.
    cpSync(
      join(repoRoot, "package-lock.json"),
      join(sandbox, "package-lock.json"),
    );

    // npm install PLANO — sin --legacy-peer-deps: el sandbox instala solo
    // el tarball + peers de runtime; el conflicto devDep del repo no viaja,
    // así que replica fielmente lo que hace un consumer real.
    // NO usamos --no-package-lock: queremos que npm reconcile el lockfile
    // copiado del repo + el package.json del sandbox.
    run("npm install --ignore-scripts --no-audit --no-fund", { cwd: sandbox });
    const tInstall = Date.now() - t0;

    const visto = tscVersionIn(sandbox, CHILD_ENV);
    console.log(
      `[consumer-pack] ${celda.id}: tsc --version (sandbox) → ${visto}; install ${seg(tInstall)}`,
    );
    if (visto !== celda.ts) {
      filas.push({
        celda: celda.id,
        ts: visto,
        config: "(versión)",
        ok: false,
        ms: tInstall,
        detalle: `se pidió typescript ${celda.ts} y el sandbox ejecuta ${visto}`,
      });
      return;
    }

    for (const cfg of CONFIGS) {
      console.log(`$ tsc -p ${cfg.tsconfig} --noEmit   (TypeScript ${visto})`);
      const t = Date.now();
      const r = spawnSync(
        process.execPath,
        [tscBinIn(sandbox), "-p", cfg.tsconfig, "--noEmit"],
        { cwd: sandbox, stdio: "inherit", env: CHILD_ENV },
      );
      const ok = r.status === 0;
      filas.push({
        celda: celda.id,
        ts: visto,
        config: cfg.id,
        ok,
        ms: Date.now() - t,
        detalle: ok ? "" : r.error ? r.error.message : `exit ${String(r.status)}`,
      });
    }
  } catch (err) {
    filas.push({
      celda: celda.id,
      ts: "?",
      config: "(instalación)",
      ok: false,
      ms: Date.now() - t0,
      detalle: err instanceof Error ? err.message.split("\n")[0] : String(err),
    });
  } finally {
    try {
      rmSync(sandbox, { recursive: true, force: true });
    } catch (e) {
      console.warn(`Sandbox cleanup failed: ${e.message}`);
    }
  }
}

let packDest;
let exitCode = 0;
const inicio = Date.now();

try {
  // ─── 0. Precondiciones (antes de gastar un pack) ──────────────────
  const versionesTs = consumerTsVersions();
  assertDistBuilt(repoRoot);

  // ─── 1. npm pack ────────────────────────────────────────────────
  // `--ignore-scripts` skipea `prepublishOnly` (verify) que llamaría a
  // este script en bucle infinito. NOTA: en npm 10 (CI Node 22.12.0)
  // el flag NO se respeta para `pack`, y el script `prepare`
  // (`patch-package`) corre igual. Eso es OK funcionalmente
  // (patch-package es idempotente) pero rompe `npm pack --json` porque
  // mete output pre-JSON al stdout.
  //
  // Solución: `--pack-destination=<tmpdir>` escribe el `.tgz` a un
  // directorio temporal. Luego `readdirSync` lo localiza. Sin parsear
  // stdout. Inmune a output de scripts. Bonus: no dejamos tarball en
  // repoRoot.
  packDest = mkdtempSync(join(tmpdir(), "reactigoded-pack-dest-"));
  console.log(
    `\n[consumer-pack] npm pack --ignore-scripts --pack-destination ${packDest}`,
  );
  run(`npm pack --ignore-scripts --pack-destination "${packDest}"`, {
    cwd: repoRoot,
  });
  const tarballs = readdirSync(packDest).filter(
    (f) => f.startsWith("reactigoded-") && f.endsWith(".tgz"),
  );
  if (tarballs.length !== 1) {
    throw new Error(
      `Esperaba 1 tarball en ${packDest}, encontré ${tarballs.length}: ${tarballs.join(", ") || "(ninguno)"}`,
    );
  }
  const tarballPath = join(packDest, tarballs[0]);
  console.log(`Tarball: ${tarballs[0]}`);

  // ─── 2. Celdas ─────────────────────────────────────────────────
  const peersRepo = {
    "@floating-ui/react": installedVersion("@floating-ui/react"),
    clsx: installedVersion("clsx"),
    react: installedVersion("react"),
    "react-dom": installedVersion("react-dom"),
    "@types/react": installedVersion("@types/react"),
    "@types/react-dom": installedVersion("@types/react-dom"),
  };
  const tsMasAlta = [...versionesTs].sort(compararVersiones).at(-1);
  const celdas = [
    ...versionesTs.map((ts) => ({ id: `ts-${ts}`, ts, peers: peersRepo })),
    { id: "peers-suelo", ts: tsMasAlta, peers: PEERS_SUELO },
  ];
  console.log(
    `[consumer-pack] TypeScript del consumer: ${versionesTs.join(", ")}` +
      (process.env.CONSUMER_TS_VERSIONS === undefined ? " (default)" : " (CONSUMER_TS_VERSIONS)") +
      `; celdas: ${celdas.map((c) => c.id).join(", ")}`,
  );

  const filas = [];
  for (const celda of celdas) correrCelda(celda, tarballPath, filas);

  // ─── 3. Resumen ────────────────────────────────────────────────
  console.log("\n[consumer-pack] resumen");
  for (const f of filas) {
    console.log(
      `  ${f.ok ? "✓" : "✗"} ${f.celda.padEnd(14)} tsc ${f.ts.padEnd(8)} ${f.config.padEnd(14)} ${seg(f.ms).padStart(6)}` +
        (f.detalle ? `  ${f.detalle}` : ""),
    );
  }
  const fallidas = filas.filter((f) => !f.ok);
  if (fallidas.length > 0) {
    throw new Error(
      `${String(fallidas.length)} paso(s) de ${String(filas.length)} fallaron (ver resumen y salida de tsc arriba)`,
    );
  }
  console.log(
    `\n✓ consumer-pack gate passed: tarball install + tsc ${CONFIGS.map((c) => c.id).join(" + ")} × ` +
      `${celdas.map((c) => c.id).join(", ")} (${seg(Date.now() - inicio)})`,
  );
} catch (err) {
  console.error("\n✗ consumer-pack gate FAILED");
  if (err instanceof Error && err.message) {
    console.error(err.message);
  } else {
    console.error(String(err));
  }
  exitCode = 1;
} finally {
  if (packDest) {
    try {
      rmSync(packDest, { recursive: true, force: true });
    } catch (e) {
      console.warn(`Pack-destination cleanup failed: ${e.message}`);
    }
  }
}

process.exit(exitCode);
