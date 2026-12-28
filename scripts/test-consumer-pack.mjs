#!/usr/bin/env node
/**
 * test-consumer-pack.mjs — el paquete, instalado en un proyecto limpio.
 *
 * `npm pack`, `npm install` del `.tgz` en una carpeta temporal y `tsc` sobre
 * `fixtures/consumer-pack/`. Las otras pruebas de tipos leen `dist/` directamente; esta pasa por lo
 * mismo que quien instala la librería:
 *   • el `exports` de `package.json`, como lo leen Node y TypeScript;
 *   • lo que npm trae solo: el proyecto no declara más que React;
 *   • los `.d.ts` desde `node_modules`, con los imports que llevan dentro;
 *   • los imports de las hojas de estilo (`styles.ts`) sin un `declare module "*.css"`: desde
 *     TypeScript 6, dan TS2882 si pierden su `types`.
 *
 * Hay una carpeta por cada versión de TypeScript de `consumerTsVersions()`, y otra, `suelo`, con las
 * versiones más antiguas que admiten `peerDependencies` y `dependencies`: es lo que dice si los tipos
 * publicados usan algo más nuevo. En todas se compila con las tres formas de resolver imports
 * (`CONFIGS`), se carga el paquete con `require()` y se lanza su orden, `reactigoded`. Un fallo no corta
 * las demás: el resumen del final dice cuáles fallan.
 *
 *   npm run test:consumer-pack                              # después de `npm run build`
 *   CONSUMER_TS_VERSIONS=7.1.2 npm run test:consumer-pack   # con una sola versión
 *
 * En `verify:unit` y en `verify.yml`. Las carpetas temporales se borran al acabar. Sale con 1 si algo
 * falla.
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
import { execSync } from "node:child_process";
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
  "plugins.ts",
  "styles.ts",
  // Desde CommonJS: los tipos con NodeNext y con Node16, y el paquete en marcha.
  "commonjs.cts",
  "commonjs-node16.cts",
  "commonjs.cjs",
  "tsconfig.bundler.json",
  "tsconfig.nodenext.json",
  "tsconfig.node16.json",
];

/**
 * Las tres formas de resolver imports de la tabla «TypeScript» del README: `Bundler` (Vite, webpack),
 * `NodeNext` y `Node16`, que no deja hacer `require()` de un paquete ESM.
 */
const CONFIGS = [
  { id: "bundler", tsconfig: "tsconfig.bundler.json" },
  { id: "nodenext", tsconfig: "tsconfig.nodenext.json" },
  { id: "node16", tsconfig: "tsconfig.node16.json" },
];

/**
 * Las versiones más antiguas que admite `package.json`, con los tipos de React 19.0 que tendría quien las
 * usa. Las de `dependencies` salen de allí; si cambia el rango de React, aquí también, en el mismo PR.
 */
const SUELO = Object.freeze({
  ...Object.fromEntries(
    Object.entries(JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8")).dependencies).map(
      ([nombre, rango]) => [nombre, rango.replace(/^\^/, "")],
    ),
  ),
  react: "19.0.0",
  "react-dom": "19.0.0",
  "@types/react": "19.0.14",
  "@types/react-dom": "19.0.6",
});

// Este script corre dentro de `npm publish` (`prepublishOnly`). Con `--dry-run`, npm pasa
// `npm_config_dry_run=true` a todo lo que lanza, y `npm pack` anunciaría el paquete sin escribirlo.
const CHILD_ENV = { ...process.env };
delete CHILD_ENV.npm_config_dry_run;

/** Ejecuta un comando, a la vista. Si falla, lanza. */
function run(cmd, opts = {}) {
  console.log(`$ ${cmd}`);
  execSync(cmd, {
    stdio: "inherit",
    ...opts,
    env: { ...CHILD_ENV, ...opts.env },
  });
}

// La versión exacta instalada en el repo, y no un rango: el resultado depende del repo y no de lo que se
// haya publicado hoy en npm.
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
 * Una carpeta limpia: instala, mira qué `tsc` hay, compila con cada configuración y prueba el `require()`.
 * No lanza: apunta lo que ha pasado en `filas`, también si falla la instalación.
 */
function correrCelda(celda, tarballPath, filas) {
  const sandbox = mkdtempSync(join(tmpdir(), SANDBOX_PREFIX));
  console.log(`\n[consumer-pack] celda ${celda.id} — sandbox ${sandbox}`);
  const { "@types/react": tiposReact, "@types/react-dom": tiposReactDom, ...enMarcha } = celda.fijas;
  const t0 = Date.now();
  try {
    const sandboxPkg = {
      name: "reactigoded-consumer-pack-test",
      version: "0.0.0-test",
      private: true,
      type: "module",
      dependencies: {
        reactigoded: `file:${tarballPath}`,
        ...enMarcha,
      },
      devDependencies: {
        typescript: celda.ts,
        "@types/react": tiposReact,
        "@types/react-dom": tiposReactDom,
      },
    };
    writeFileSync(
      join(sandbox, "package.json"),
      JSON.stringify(sandboxPkg, null, 2),
    );
    for (const f of FIXTURE_FILES) cpSync(join(fixtureDir, f), join(sandbox, f));

    // Con el lockfile del repo, para que tampoco cambien solas las dependencias de las dependencias. El
    // paquete, y lo que aquí va en otra versión, lo añade `npm install`.
    cpSync(
      join(repoRoot, "package-lock.json"),
      join(sandbox, "package-lock.json"),
    );

    // Sin `--legacy-peer-deps`: si a quien instala la librería le diera un conflicto, tiene que salir aquí.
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

    /** Lo hace y apunta cómo ha ido. */
    const paso = (config, hacer) => {
      const t = Date.now();
      let detalle = "";
      try {
        hacer();
      } catch (err) {
        detalle = err instanceof Error ? err.message.split("\n")[0] : String(err);
      }
      filas.push({ celda: celda.id, ts: visto, config, ok: !detalle, ms: Date.now() - t, detalle });
    };
    const node = (args) => run(`"${process.execPath}" ${args}`, { cwd: sandbox });
    for (const { id, tsconfig } of CONFIGS) paso(id, () => node(`"${tscBinIn(sandbox)}" -p ${tsconfig} --noEmit`));
    paso("require()", () => node("commonjs.cjs"));
    paso("npx reactigoded", () => {
      run("npx --no-install reactigoded prefixes app.tsx -o clases.css", { cwd: sandbox });
      const css = readFileSync(join(sandbox, "clases.css"), "utf8");
      if (!css.includes(String.raw`.md\:hover\:ig-shadow-lg:hover`)) throw new Error(`Falta la clase de app.tsx: ${css}`);
    });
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
  const versionesTs = consumerTsVersions();
  assertDistBuilt(repoRoot);

  // En una carpeta temporal: por defecto, `npm pack` deja el `.tgz` en el repo.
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

  const delRepo = {
    react: installedVersion("react"),
    "react-dom": installedVersion("react-dom"),
    "@types/react": installedVersion("@types/react"),
    "@types/react-dom": installedVersion("@types/react-dom"),
  };
  const tsMasAlta = [...versionesTs].sort(compararVersiones).at(-1);
  const celdas = [
    ...versionesTs.map((ts) => ({ id: `ts-${ts}`, ts, fijas: delRepo })),
    { id: "suelo", ts: tsMasAlta, fijas: SUELO },
  ];
  console.log(
    `[consumer-pack] TypeScript del consumer: ${versionesTs.join(", ")}` +
      (process.env.CONSUMER_TS_VERSIONS === undefined ? " (default)" : " (CONSUMER_TS_VERSIONS)") +
      `; celdas: ${celdas.map((c) => c.id).join(", ")}`,
  );

  const filas = [];
  for (const celda of celdas) correrCelda(celda, tarballPath, filas);

  console.log("\n[consumer-pack] resumen");
  for (const f of filas) {
    console.log(
      `  ${f.ok ? "✓" : "✗"} ${f.celda.padEnd(14)} tsc ${f.ts.padEnd(8)} ${f.config.padEnd(15)} ${seg(f.ms).padStart(6)}` +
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
    `\n✓ consumer-pack gate passed: tarball install + tsc ${CONFIGS.map((c) => c.id).join(" + ")} + require() + npx × ` +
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
