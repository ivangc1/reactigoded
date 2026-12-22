#!/usr/bin/env node
/**
 * test-next-consumer.mjs — consumer Next.js App Router REAL (gate 1.0.0, CI4).
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * `A-RSC-01`: el `tsc` de Next acepta un import client-only desde un Server
 * Component y el BUILD falla después. El mecanismo, medido:
 *
 *   • `tsc` resuelve los tipos por `dist/index.d.ts` (condición `default`),
 *     donde están los 97 exports.
 *   • El grafo RSC del build resuelve runtime por la condición `react-server`
 *     → `dist/server-safe.js`, que solo tiene 44.
 *
 * Los 53 que faltan no dan error de tipos, dan error de build. Verde en el
 * editor y en `npm run typecheck`, rojo tarde — y en un consumer, "tarde"
 * significa en su CI, no en el nuestro.
 *
 * ─── Por qué NO lo cubría ninguna fixture ───────────────────────────────
 * `fixtures/rsc/` es ciego a esto POR CONSTRUCCIÓN, no por cobertura: fuerza
 * `customConditions: ["react-server"]` **y** `paths: { reactigoded:
 * dist/server-safe.d.ts }`, o sea resuelve los tipos al subset server-safe.
 * Eso es exactamente la mitad OPUESTA del fallo. Ninguna fixture de tipos
 * puede cazarlo: hace falta el resolver de Next de verdad.
 *
 * ─── Las celdas (por cada versión de TypeScript) ────────────────────────
 *   (1) Server Component + exports server-safe   → build PASA
 *   (2) "use client" + exports client-only       → build PASA
 *   (3) Server Component + export client-only    → build FALLA   ← el control
 *   (4) lo anterior, con Webpack Y con Turbopack → los dos resuelven igual
 *   (5) "use client" + `<Accordion type="nope">` → build FALLA con TS2322
 *
 * (3) es lo que convierte esto en un gate y no en teatro: sin el control
 * negativo, el job quedaría verde aunque `server-safe` dejara de excluir nada.
 * (5) es lo mismo para el typecheck: (1)–(4) pasarían igual con el typecheck
 * de Next apagado o sin poder cargar TypeScript, y el gate diría «TS 7.1 OK»
 * sin haber tipado nada. Además del TS2322, el gate exige que la versión que
 * ESCRIBE `.next/cache/.tsbuildinfo` (la del compilador que de verdad corrió)
 * sea la pedida.
 *
 * ─── Matriz de TypeScript del consumer ──────────────────────────────────
 * `CONSUMER_TS_VERSIONS` (versiones exactas separadas por comas; default
 * compartido con `test-consumer-pack.mjs` en `consumer-gates-common.mjs`).
 * Antes el `typescript` del sandbox salía de `installedVersion()`, o sea se
 * medía solo el TS del repo. Un sandbox, una instalación de Next: entre
 * versiones solo se cambia `typescript` (`npm install --save-exact`) y se
 * borra `.next/cache/.tsbuildinfo`, para que el que se lee después lo haya
 * escrito ESA versión (la caché del bundler se conserva: no depende de TS).
 *
 * ─── Convenciones heredadas de `test-consumer-pack.mjs` ─────────────────
 * • Se instala el TARBALL, no `file:../..` ni `npm link`: `scripts.prepare`
 *   viaja en el manifest publicado y hace fallar ambos en el npm del floor
 *   (`SYM-1`), y `--ignore-scripts` no lo evita ahí.
 * • Sandbox en `os.tmpdir()`, nunca en el repo ni en `/mnt/c` (WSL).
 * • Versiones EXACTAS, no rangos: el gate debe ser determinista respecto al
 *   estado del repo, no respecto a lo que npm tenga publicado hoy.
 * • `dist/` construido es precondición: sin `dist/index.d.ts` el gate muere
 *   ANTES de `npm pack`, en vez de medir un tarball de 4 ficheros.
 * • `next` va PINEADO en este fichero. Es una dependencia externa de release
 *   rápido y breaking: un rango la metería en el camino crítico de CI sin
 *   control. Subirla es un cambio deliberado, con su PR.
 *
 * ─── Por qué Next 16.5.3 y `nextConfig = {}` ────────────────────────────
 * Desde 16.3.0 `next build` tipa ejecutando el `tsc` del PROYECTO
 * (`experimental.useTypeScriptCli`, default `true`). 16.2.x usa por defecto la
 * Compiler API JS, que TypeScript 7.x ya no publica (`lib/typescript.js`): con
 * 16.2.12 y TS 7.1.2 los dos builds positivos morían con «TypeScript 7.1.2
 * does not provide the compiler API required by Next.js». 16.5.3 + `{}` pasa
 * con 5.9.3, 6.0.3 y 7.1.2 sin opt-ins experimentales.
 *
 * ─── Contrato de invocación ─────────────────────────────────────────────
 * • Invoker: `npm run test:next-consumer`, y el job `next-consumer` de
 *   `verify.yml`. NO se encadena en `verify:unit`: instala Next y corre cinco
 *   builds por versión de TypeScript, coste que no tiene sentido en cada
 *   verify local. Para iterar: `CONSUMER_TS_VERSIONS=7.1.2`.
 * • Fallback: ERROR (exit 1). Si una celda no se puede evaluar, es fallo —
 *   un gate que no puede medir no está pasando.
 */
import { execSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import {
  assertDistBuilt,
  consumerTsVersions,
  tscVersionIn,
} from "./consumer-gates-common.mjs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Pineado a propósito. Ver cabecera. */
const NEXT_VERSION = "16.5.3";

/** Export que SÍ está en `dist/server-safe.js` (44 exports). */
const SERVER_SAFE_EXPORT = "Button";
/** Export que NO está en `dist/server-safe.js` — solo en el root (53 exports). */
const CLIENT_ONLY_EXPORT = "Accordion";

// `CI: "true"` SIEMPRE, también en local. Next cambia de comportamiento según
// esa variable: fuera de CI auto-instala en silencio lo que le falte (typescript,
// @types/*), y dentro de CI se niega y aborta. Sin fijarla, este gate pasaba en
// local por una auto-instalación que en CI no ocurre — verde prestado, y la
// divergencia solo se veía después de pushear. Fijarla hace que correrlo en
// local mida lo mismo que mide en CI, que es la única razón por la que un gate
// local sirve de algo.
const CHILD_ENV = { ...process.env, npm_config_yes: "true", CI: "true" };

function run(cmd, opts = {}) {
  return execSync(cmd, {
    stdio: opts.capture ? "pipe" : "inherit",
    encoding: "utf8",
    cwd: opts.cwd ?? repoRoot,
    env: { ...CHILD_ENV, ...opts.env },
    maxBuffer: 64 * 1024 * 1024,
  });
}

/**
 * Corre un build y devuelve `{ ok, salida }` sin lanzar: el fallo puede ser lo
 * esperado.
 *
 * Los DOS flags son explícitos a propósito. En Next 16 el default es Turbopack,
 * así que un `next build` pelado NO es la celda Webpack — es Turbopack otra vez.
 * La primera versión de este gate hacía justo eso: corría Turbopack dos veces y
 * etiquetaba una de ellas como Webpack, de modo que una regresión de resolución
 * RSC específica de Webpack habría pasado en verde. Lo cazó el review de Codex;
 * medido después: `next build` imprime «(Turbopack)» y `next build --webpack`
 * imprime «(webpack)».
 */
function bundlerDeclarado(salida) {
  // Lo que el propio Next dice haber usado. Confiar en el flag es lo que
  // permitió el falso «Webpack» de la primera versión.
  //
  // El escape ANSI se construye con String.fromCharCode en vez de escribirlo
  // literal: un carácter de control dentro de un regex literal dispara
  // no-control-regex, y silenciarlo con un disable sería ruido por algo que se
  // expresa igual de bien sin él.
  const ansi = new RegExp(String.fromCharCode(27) + "\\[[0-9;]*m", "g");
  const m = /Next\.js [\d.]+ \(([^)]+)\)/.exec(salida.replace(ansi, ""));
  return m ? m[1].toLowerCase() : null;
}

function build(cwd, { turbopack }) {
  const cmd = turbopack ? "npx next build --turbopack" : "npx next build --webpack";
  const t0 = Date.now();
  try {
    const salida = run(cmd, { cwd, capture: true });
    return { ok: true, salida, ms: Date.now() - t0 };
  } catch (err) {
    const e = /** @type {{stdout?: string, stderr?: string}} */ (err);
    return { ok: false, salida: `${e.stdout ?? ""}\n${e.stderr ?? ""}`, ms: Date.now() - t0 };
  }
}

function installedVersion(name) {
  return JSON.parse(
    readFileSync(join(repoRoot, "node_modules", name, "package.json"), "utf8"),
  ).version;
}

/**
 * La versión que dejó escrita el compilador que tipó el build. Es la prueba de
 * QUIÉN tipó: el `package.json` dice qué se instaló, esto dice qué corrió.
 */
function versionTsBuildInfo(sandbox) {
  const f = join(sandbox, ".next", "cache", ".tsbuildinfo");
  if (!existsSync(f)) return null;
  try {
    const v = JSON.parse(readFileSync(f, "utf8")).version;
    return typeof v === "string" ? v : null;
  } catch {
    return null;
  }
}

/** Escribe una página, corre `fn` y la borra pase lo que pase. */
function conPagina(app, carpeta, contenido, fn) {
  const dir = join(app, carpeta);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "page.tsx"), contenido);
  try {
    return fn();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const seg = (ms) => `${(ms / 1000).toFixed(1)}s`;

let sandbox;
let packDest;
let exitCode = 0;
const fallos = [];
/** @type {{ts: string, celda: string, ms: number, ok: boolean}[]} */
const filas = [];
const inicio = Date.now();

try {
  // ─── 0. Precondiciones (antes de gastar un pack) ──────────────────
  const versionesTs = consumerTsVersions();
  assertDistBuilt(repoRoot);

  // ─── 1. Tarball ─────────────────────────────────────────────────
  packDest = mkdtempSync(join(tmpdir(), "reactigoded-next-pack-"));
  console.log(`\n[next-consumer 1/6] npm pack → ${packDest}`);
  run(`npm pack --ignore-scripts --pack-destination "${packDest}"`);
  const tarballs = readdirSync(packDest).filter(
    (f) => f.startsWith("reactigoded-") && f.endsWith(".tgz"),
  );
  if (tarballs.length !== 1) {
    throw new Error(`Esperaba 1 tarball, encontré ${String(tarballs.length)}`);
  }
  const tarball = join(packDest, tarballs[0]);

  // ─── 2. Sandbox con la app ──────────────────────────────────────
  sandbox = mkdtempSync(join(tmpdir(), "reactigoded-next-app-"));
  console.log(`[next-consumer 2/6] sandbox: ${sandbox}`);
  console.log(
    `[next-consumer] TypeScript del consumer: ${versionesTs.join(", ")}` +
      (process.env.CONSUMER_TS_VERSIONS === undefined ? " (default)" : " (CONSUMER_TS_VERSIONS)"),
  );

  writeFileSync(
    join(sandbox, "package.json"),
    JSON.stringify(
      {
        name: "reactigoded-next-consumer-test",
        version: "0.0.0-test",
        private: true,
        dependencies: {
          next: NEXT_VERSION,
          react: installedVersion("react"),
          "react-dom": installedVersion("react-dom"),
          reactigoded: `file:${tarball}`,
          // `next build` corre su propio typecheck cuando hay `tsconfig.json` +
          // ficheros TS, y para eso necesita estas tres. Declararlas NO es
          // opcional aunque en local parezca que sí: fuera de CI, Next las
          // AUTO-INSTALA en silencio, y con `CI=true` se niega y aborta el
          // build. Así que sin esta línea el gate pasa en local y falla en CI
          // — un verde prestado por una auto-instalación, que es justo el tipo
          // de diferencia de entorno que este gate existe para no tener.
          // `typescript` arranca en la primera versión de la lista; las
          // siguientes se instalan encima en el paso 4.
          typescript: versionesTs[0],
          "@types/react": installedVersion("@types/react"),
          "@types/node": installedVersion("@types/node"),
        },
      },
      null,
      2,
    ),
  );

  writeFileSync(
    join(sandbox, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          lib: ["dom", "dom.iterable", "esnext"],
          allowJs: true,
          skipLibCheck: true,
          strict: true,
          noEmit: true,
          esModuleInterop: true,
          module: "esnext",
          moduleResolution: "bundler",
          resolveJsonModule: true,
          isolatedModules: true,
          jsx: "preserve",
          incremental: true,
          plugins: [{ name: "next" }],
        },
        include: ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
        exclude: ["node_modules"],
      },
      null,
      2,
    ),
  );

  // `{}` a propósito: desde Next 16.3 el typecheck usa el `tsc` del proyecto
  // por defecto. Un `experimental.useTypeScriptCli` aquí ocultaría el día en
  // que ese default cambie.
  writeFileSync(
    join(sandbox, "next.config.mjs"),
    "/** @type {import('next').NextConfig} */\nconst nextConfig = {};\nexport default nextConfig;\n",
  );

  const app = join(sandbox, "app");
  mkdirSync(app, { recursive: true });
  mkdirSync(join(app, "client"), { recursive: true });

  writeFileSync(
    join(app, "layout.tsx"),
    `import "reactigoded/styles/all.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
`,
  );

  // (1) Server Component + export server-safe → debe compilar.
  writeFileSync(
    join(app, "page.tsx"),
    `import { ${SERVER_SAFE_EXPORT} } from "reactigoded";

export default function Page() {
  return <${SERVER_SAFE_EXPORT}>servidor</${SERVER_SAFE_EXPORT}>;
}
`,
  );

  // (2) "use client" + export client-only → debe compilar.
  writeFileSync(
    join(app, "client", "page.tsx"),
    `"use client";

import { ${CLIENT_ONLY_EXPORT}, ${CLIENT_ONLY_EXPORT}Item, ${CLIENT_ONLY_EXPORT}Header, ${CLIENT_ONLY_EXPORT}Content } from "reactigoded";

export default function ClientPage() {
  return (
    <${CLIENT_ONLY_EXPORT} type="single">
      <${CLIENT_ONLY_EXPORT}Item value="a">
        <${CLIENT_ONLY_EXPORT}Header>A</${CLIENT_ONLY_EXPORT}Header>
        <${CLIENT_ONLY_EXPORT}Content>contenido</${CLIENT_ONLY_EXPORT}Content>
      </${CLIENT_ONLY_EXPORT}Item>
    </${CLIENT_ONLY_EXPORT}>
  );
}
`,
  );

  // ─── 3. Install ─────────────────────────────────────────────────
  console.log(`\n[next-consumer 3/6] npm install (next@${NEXT_VERSION}, typescript@${versionesTs[0]})`);
  run("npm install --no-audit --no-fund", { cwd: sandbox });

  for (const [i, ts] of versionesTs.entries()) {
    const etiqueta = `TS ${ts}`;
    // ─── 4. TypeScript del consumer ───────────────────────────────
    if (i > 0) {
      console.log(`\n[next-consumer 4/6] typescript@${ts} (sustituye al anterior)`);
      try {
        run(`npm install --no-audit --no-fund --save-exact typescript@${ts}`, { cwd: sandbox });
      } catch (err) {
        fallos.push(`${etiqueta}: no se pudo instalar typescript@${ts} en el sandbox: ${err instanceof Error ? err.message.split("\n")[0] : String(err)}`);
        continue;
      }
    }
    // Solo el tsbuildinfo: la caché de webpack/Turbopack no depende de la
    // versión de TS (SWC transpila) y borrarla cuesta un build en frío por
    // versión. El tsbuildinfo sí, para que el que se lea luego sea de ESTA.
    rmSync(join(sandbox, ".next", "cache", ".tsbuildinfo"), { force: true });
    let visto;
    try {
      visto = tscVersionIn(sandbox, CHILD_ENV);
    } catch (err) {
      fallos.push(`${etiqueta}: ${err instanceof Error ? err.message.split("\n")[0] : String(err)}`);
      continue;
    }
    console.log(`\n[next-consumer 4/6] ${etiqueta}: tsc --version (sandbox) → ${visto}`);
    if (visto !== ts) {
      fallos.push(`${etiqueta}: se pidió typescript ${ts} y el sandbox ejecuta ${visto}.`);
      continue;
    }

    // ─── 4. Celda positiva ────────────────────────────────────────
    for (const turbopack of [false, true]) {
      const nombre = turbopack ? "Turbopack" : "Webpack";
      console.log(`\n[next-consumer 4/6] ${etiqueta} build ${nombre} — grafos server + client`);
      const r = build(sandbox, { turbopack });
      filas.push({ ts, celda: `positiva ${nombre}`, ms: r.ms, ok: r.ok });
      const usado = bundlerDeclarado(r.salida);
      const esperado = turbopack ? "turbopack" : "webpack";
      if (usado !== esperado) {
        fallos.push(
          `${etiqueta} ${nombre}: la celda dice usar \`${esperado}\` pero Next reporta \`${usado ?? "?"}\`. ` +
            `Una celda que no corre el bundler que anuncia no cubre nada — es el defecto que ` +
            `tenia la primera version de este gate (Turbopack dos veces etiquetado como los dos).`,
        );
      }
      if (r.ok) {
        console.log(`  ✓ ${nombre}: compila (${usado}) en ${seg(r.ms)}`);
      } else {
        fallos.push(
          `${etiqueta} ${nombre}: el build de la app CORRECTA falló. Un Server Component usando solo ` +
            `exports server-safe y una página "use client" usando exports client-only deben ` +
            `compilar los dos.\n${r.salida.slice(-2000)}`,
        );
      }
    }
    const tsbuildinfo = versionTsBuildInfo(sandbox);
    console.log(`  · .next/cache/.tsbuildinfo → version ${tsbuildinfo ?? "(no existe)"}`);
    if (tsbuildinfo !== ts) {
      fallos.push(
        `${etiqueta}: .next/cache/.tsbuildinfo dice \`${tsbuildinfo ?? "(no existe)"}\`. Si no lo escribió ` +
          `TypeScript ${ts}, el typecheck de los builds positivos no es el que este gate dice medir.`,
      );
    }

    // ─── 5. Control negativo ──────────────────────────────────────
    // Server Component importando un export client-only. Bajo la condición
    // `react-server` eso resuelve a `dist/server-safe.js`, que NO lo exporta.
    // Si esto COMPILA, o el export map dejó de discriminar o `server-safe`
    // empezó a incluir client-only: en ambos casos el gate debe gritar.
    console.log(`\n[next-consumer 5/6] ${etiqueta} control negativo — Server Component + ${CLIENT_ONLY_EXPORT}`);
    conPagina(
      app,
      "malo",
      `import { ${CLIENT_ONLY_EXPORT} } from "reactigoded";

export default function MalaPage() {
  return <${CLIENT_ONLY_EXPORT} type="single" />;
}
`,
      () => {
        for (const turbopack of [false, true]) {
          const nombre = turbopack ? "Turbopack" : "Webpack";
          const r = build(sandbox, { turbopack });
          filas.push({
            ts,
            celda: `negativa ${nombre}`,
            ms: r.ms,
            ok: !r.ok && new RegExp(CLIENT_ONLY_EXPORT).test(r.salida),
          });
          if (r.ok) {
            fallos.push(
              `${etiqueta} ${nombre}: el CONTROL NEGATIVO compiló. Un Server Component importando ` +
                `\`${CLIENT_ONLY_EXPORT}\` debería fallar: la condición \`react-server\` resuelve a ` +
                `dist/server-safe.js, que no lo exporta. Que pase significa que la frontera ` +
                `server-safe dejó de discriminar — y este gate existe justo para eso.`,
            );
          } else {
            const menciona = new RegExp(CLIENT_ONLY_EXPORT).test(r.salida);
            console.log(
              `  ✓ ${nombre}: falla como debe${menciona ? ` (el error nombra \`${CLIENT_ONLY_EXPORT}\`)` : ""} en ${seg(r.ms)}`,
            );
            if (!menciona) {
              fallos.push(
                `${etiqueta} ${nombre}: el control negativo falló, pero el error NO menciona ` +
                  `\`${CLIENT_ONLY_EXPORT}\`. Puede estar fallando por otra causa y dar un verde ` +
                  `falso a este gate.\n${r.salida.slice(-1500)}`,
              );
            }
          }
        }
      },
    );

    // ─── 5b. Sonda de tipos ───────────────────────────────────────
    // Página cliente (compila en los dos grafos) con un error de tipos que
    // SOLO el typecheck puede ver. Si el build pasa, el typecheck de Next no
    // corrió o no leyó los `.d.ts` del tarball. Un bundler basta: el
    // typecheck es el mismo `tsc` en los dos (se usa el default de Next 16).
    console.log(`\n[next-consumer 5/6] ${etiqueta} sonda de tipos — <${CLIENT_ONLY_EXPORT} type="nope" />`);
    conPagina(
      app,
      "tipo",
      `"use client";

import { ${CLIENT_ONLY_EXPORT} } from "reactigoded";

export default function TipoPage() {
  return <${CLIENT_ONLY_EXPORT} type="nope" />;
}
`,
      () => {
        const r = build(sandbox, { turbopack: true });
        const linea = r.salida.split(/\r?\n/).find((l) => /tipo[\\/]page\.tsx.*TS2322/.test(l));
        const ts2322 = linea !== undefined;
        filas.push({ ts, celda: "sonda de tipos", ms: r.ms, ok: !r.ok && ts2322 });
        if (r.ok) {
          fallos.push(
            `${etiqueta}: la SONDA DE TIPOS compiló. \`<${CLIENT_ONLY_EXPORT} type="nope" />\` tiene que ` +
              `romper el typecheck de \`next build\`; si pasa, ese typecheck no está corriendo con ` +
              `TypeScript ${ts} (o no ve los .d.ts del tarball) y el resto de celdas no prueba nada sobre tipos.`,
          );
        } else if (!ts2322) {
          fallos.push(
            `${etiqueta}: la sonda de tipos falló, pero no con TS2322 en app/tipo/page.tsx. ` +
              `Puede estar fallando por otra causa.\n${r.salida.slice(-1500)}`,
          );
        } else {
          console.log(`  ✓ falla con TS2322 en app/tipo/page.tsx (${seg(r.ms)})\n    ${linea.trim()}`);
        }
      },
    );
  }

  // ─── 6. Veredicto ───────────────────────────────────────────────
  console.log("\n[next-consumer 6/6] veredicto");
  for (const f of filas) {
    console.log(`  ${f.ok ? "✓" : "✗"} TS ${f.ts.padEnd(8)} ${f.celda.padEnd(20)} ${seg(f.ms).padStart(7)}`);
  }
  if (fallos.length > 0) {
    exitCode = 1;
    console.error(`\n✖ next-consumer: ${String(fallos.length)} celda(s) no se sostienen:\n`);
    for (const f of fallos) console.error(`  − ${f}\n`);
  } else {
    console.log(
      `\n✓ next-consumer: Next ${NEXT_VERSION}, Webpack y Turbopack, TypeScript ${versionesTs.join(" y ")} ` +
        `(${seg(Date.now() - inicio)}).\n` +
        `  · Server Component + exports server-safe → compila\n` +
        `  · "use client" + exports client-only → compila\n` +
        `  · Server Component + export client-only → falla (control negativo)\n` +
        `  · <${CLIENT_ONLY_EXPORT} type="nope" /> → falla con TS2322 (el typecheck corre)\n`,
    );
  }
} catch (err) {
  exitCode = 1;
  console.error(`\n✖ next-consumer: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  for (const dir of [sandbox, packDest]) {
    if (dir) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        /* limpieza best-effort: no convertir un fallo de rm en un fallo del gate. */
      }
    }
  }
}

process.exit(exitCode);
