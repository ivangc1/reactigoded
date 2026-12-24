#!/usr/bin/env node
/**
 * test-next-consumer.mjs — una app Next.js App Router de verdad que instala el
 * paquete.
 *
 * ─── Qué comprueba ──────────────────────────────────────────────────────
 * Que `reactigoded` se puede importar entero desde un Server Component y que da
 * lo mismo que desde uno de cliente. Ninguna fixture de tipos lo ve: hace falta
 * el bundler de Next, que decide qué módulos corren en el servidor y cuáles en
 * el navegador por la directiva `"use client"` de cada fichero de `dist/`.
 *
 * Por cada versión de TypeScript, con Webpack y con Turbopack:
 *   (1) `fixtures/next-consumer/demo.tsx`, con casi todos los componentes, en
 *       una página de servidor y en otra con `"use client"` → el build PASA. Y
 *       otra de servidor con `import *` ve todos los nombres congelados en
 *       `src/_audit/public-api-names.json`: ningún módulo se rompe por
 *       evaluarse en el servidor.
 *   (2) Las dos páginas dan el MISMO HTML. Un componente que mira o toca a sus
 *       hijos (`cloneElement`, `child.type === X`) puede compilar y salir mal:
 *       en el servidor, el hijo llega ya convertido en su etiqueta.
 *   (3) Cada página carga en el navegador solo los componentes de cliente que
 *       usa: ninguno, si todos son de servidor; con un `Dialog`, no los demás.
 *       Se mira por los nombres `ig-*` que lleva su JS: todos tienen que ser de
 *       lo que necesita un `Dialog`. No se vería uno que no ponga ninguno suyo,
 *       como `ThemeToggle`.
 *       Es lo que se pierde si `dist/` vuelve a ser un solo fichero. Webpack
 *       necesita para lo segundo la línea de `next.config` que da el README, y
 *       aquí se usa la que está escrita allí, en un build aparte. Y en ninguna
 *       queda un aviso de desarrollo.
 *   (6) Con la configuración de PostCSS y la hoja del README, el CSS de la página
 *       lleva las clases con prefijo que nombra la app. También las de un fichero
 *       que no estaba en el build anterior, que ha dejado su caché.
 *   (7) Un `Link` de Next dentro de un `Button` o de un `SidebarItem` con `asChild` y
 *       `disabled`, en el servidor, sale sin destino: allí no se le puede pasar una función
 *       que pare el clic.
 * Y con uno de los dos, porque no depende del bundler:
 *   (4) `<Accordion type="nope">` → FALLA con TS2322: sin esta sonda, (1)
 *       pasaría igual con el typecheck de Next apagado. Además, la versión que
 *       ESCRIBE `.next/cache/.tsbuildinfo` tiene que ser la pedida.
 * Con una versión de TypeScript, porque tampoco depende de ella:
 *   (5) Un Server Component que llama a `useTheme()` → FALLA y lo nombra: la
 *       directiva ha llegado al paquete y el error se entiende.
 *
 * ─── Matriz de TypeScript del consumer ──────────────────────────────────
 * `CONSUMER_TS_VERSIONS` (versiones exactas separadas por comas; default
 * compartido con `test-consumer-pack.mjs` en `consumer-gates-common.mjs`). Un
 * sandbox, una instalación de Next: entre versiones solo se cambia `typescript`
 * y se borra `.next/cache/.tsbuildinfo`, para que el que se lee después lo haya
 * escrito ESA versión (la caché del bundler se conserva: no depende de TS).
 *
 * ─── Convenciones heredadas de `test-consumer-pack.mjs` ─────────────────
 * • Se instala el TARBALL, no `file:../..` ni `npm link`.
 * • Sandbox en `os.tmpdir()`, nunca en el repo ni en `/mnt/c` (WSL).
 * • Versiones EXACTAS, no rangos: el gate debe ser determinista respecto al
 *   estado del repo, no respecto a lo que npm tenga publicado hoy.
 * • `dist/` construido es precondición: sin `dist/index.d.ts` el gate muere
 *   ANTES de `npm pack`, en vez de medir un tarball de 4 ficheros.
 * • `next` va PINEADO en este fichero. Es una dependencia externa de release
 *   rápido y breaking: subirla es un cambio deliberado, con su PR.
 *
 * ─── Por qué Next 16.5.3 y `nextConfig = {}` ────────────────────────────
 * Desde 16.3.0 `next build` tipa ejecutando el `tsc` del PROYECTO
 * (`experimental.useTypeScriptCli`, default `true`). 16.2.x usa por defecto la
 * Compiler API JS, que TypeScript 7.x ya no publica: con 16.2.12 y TS 7.1.2 los
 * builds morían con «TypeScript 7.1.2 does not provide the compiler API
 * required by Next.js». 16.5.3 + `{}` pasa con 5.9.3, 6.0.3 y 7.1.2.
 *
 * ─── Contrato de invocación ─────────────────────────────────────────────
 * • Invoker: `npm run test:next-consumer`, y el job `next-consumer` de
 *   `verify.yml`. NO se encadena en `verify:unit`: instala Next y corre tres
 *   builds por versión de TypeScript. Para iterar: `CONSUMER_TS_VERSIONS=7.1.2`.
 * • Fallback: ERROR (exit 1). Si una celda no se puede evaluar, es fallo —
 *   un gate que no puede medir no está pasando.
 */
import { execSync } from "node:child_process";
import {
  cpSync,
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
import { jsPublicado } from "./lib/js-publicado.mjs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = join(repoRoot, "fixtures/next-consumer");

/** Pineado a propósito. Ver cabecera. */
const NEXT_VERSION = "16.5.3";

/** Todo lo que exporta el paquete, congelado por `test:public-api-exports`. */
const NOMBRES = JSON.parse(
  readFileSync(join(repoRoot, "src/_audit/public-api-names.json"), "utf8"),
).exports["."].values;

/** Lo que importa la página del `Dialog`. Ver (3). */
const DEL_DIALOG = "{ Dialog, DialogContent, DialogHeader, DialogTrigger }";

const README = readFileSync(join(repoRoot, "README.md"), "utf8");
/** El bloque de código del README que lleva ese texto. */
const delReadme = (texto) => {
  const bloque = [...README.matchAll(/```\w+\r?\n([^]*?)\r?\n```/g)].find(([, codigo]) => codigo.includes(texto));
  if (!bloque) throw new Error(`README: falta el bloque de código con \`${texto}\`.`);
  return bloque[1];
};

// `CI: "true"` SIEMPRE, también en local. Fuera de CI, Next auto-instala en
// silencio lo que le falte (typescript, @types/*); con `CI=true` se niega y
// aborta. Sin fijarla, este gate pasaría en local por una auto-instalación que
// en CI no ocurre.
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
 * Lo que el propio Next dice haber usado. No basta con el flag: la primera
 * versión de este gate corría Turbopack dos veces y llamaba Webpack a una.
 */
function bundlerDeclarado(salida) {
  // El escape ANSI, sin escribirlo literal: un carácter de control dentro de un
  // regex dispara no-control-regex.
  const ansi = new RegExp(String.fromCharCode(27) + "\\[[0-9;]*m", "g");
  const m = /Next\.js [\d.]+ \(([^)]+)\)/.exec(salida.replace(ansi, ""));
  return m ? m[1].toLowerCase() : null;
}

/**
 * Corre un build y devuelve `{ ok, salida }` sin lanzar: el fallo puede ser lo
 * esperado. El flag va siempre explícito: en Next 16 el default es Turbopack.
 */
function build(cwd, bundler) {
  const t0 = Date.now();
  try {
    const salida = run(`npx next build --${bundler}`, { cwd, capture: true });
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

/** El HTML que Next deja prerenderizado de una página. */
function htmlDe(sandbox, pagina) {
  return readFileSync(join(sandbox, ".next/server/app", `${pagina}.html`), "utf8");
}

/**
 * El HTML de una página, una etiqueta por línea y sin lo que cambia de una a
 * otra sin que nadie lo note: los ids de `useId` (se numeran por orden de
 * aparición), el orden de los atributos y los comentarios de React.
 */
function normalizar(html) {
  const cuerpo = html
    .slice(html.indexOf("<body"), html.lastIndexOf("</body>"))
    .replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const ids = new Map();
  return cuerpo
    .replace(/_R_\w*?_(?!\w)/g, (id) => {
      if (!ids.has(id)) ids.set(id, `id${String(ids.size)}`);
      return ids.get(id);
    })
    .replace(/<([a-z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)+)/g, (_, etiqueta, atributos) => {
      const lista = atributos.match(/[\w:-]+(?:="[^"]*")?/g) ?? [];
      return `<${etiqueta} ${lista.sort().join(" ")}`;
    })
    .replace(/></g, ">\n<")
    .split("\n");
}

/** Las primeras líneas en las que difieren las dos páginas; vacío si son iguales. */
function diferencias(sandbox) {
  const servidor = normalizar(htmlDe(sandbox, "servidor"));
  const cliente = normalizar(htmlDe(sandbox, "cliente"));
  const fuera = [];
  for (let i = 0; i < Math.max(servidor.length, cliente.length) && fuera.length < 5; i++) {
    if (servidor[i] !== cliente[i]) {
      fuera.push(`servidor: ${servidor[i] ?? "(nada)"}\n      cliente:  ${cliente[i] ?? "(nada)"}`);
    }
  }
  return { fuera, lineas: cliente.length };
}

/** El CSS que carga una página. */
function cssDe(sandbox, pagina) {
  const hojas = new Set(htmlDe(sandbox, pagina).match(/static\/[\w./~%()[\]-]+?\.css/g));
  return [...hojas].map((hoja) => readFileSync(join(sandbox, ".next", decodeURIComponent(hoja)), "utf8")).join("\n");
}

/** El JS que carga una página. */
function jsDe(sandbox, pagina) {
  const chunks = new Set(htmlDe(sandbox, pagina).match(/static\/chunks\/[\w./~%()[\]-]+?\.js/g));
  if (chunks.size === 0) throw new Error(`la página \`${pagina}\` no carga ningún JS: no se puede medir`);
  return [...chunks].map((chunk) => readFileSync(join(sandbox, ".next", decodeURIComponent(chunk)), "utf8")).join("\n");
}

/** Los nombres de la librería que hay en ese JS: `ig-dialog`, `ig-menu-item`… */
const nombresEn = (js) => new Set(js.match(/\big-[a-z][\w-]*/g));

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
  console.log(`\n[next-consumer 1/5] npm pack → ${packDest}`);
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
  console.log(`[next-consumer 2/5] sandbox: ${sandbox}`);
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
          // `typescript` y los `@types/*` que `next build` necesita para tipar.
          // Con `CI=true` no los instala él. `typescript` arranca en la primera
          // versión de la lista; las siguientes se instalan encima en el paso 4.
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
  const configuracion = join(sandbox, "next.config.mjs");
  const configura = (texto) => {
    writeFileSync(configuracion, `${texto}\n`);
  };
  configura("export default {};");

  const app = join(sandbox, "app");
  for (const dir of ["servidor", "cliente", "todo", "dialogo", "apagado"]) mkdirSync(join(app, dir), { recursive: true });
  // (6)
  writeFileSync(join(sandbox, "postcss.config.mjs"), delReadme("reactigoded/postcss"));
  writeFileSync(join(app, "globals.css"), delReadme("@reactigoded prefixes;"));
  writeFileSync(
    join(app, "layout.tsx"),
    `import "./globals.css";
import "reactigoded/styles/reset.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
`,
  );

  // (1) y (2): el mismo JSX en los dos grafos. El fichero se copia a cada
  // carpeta porque un módulo que importa una página de cliente es de cliente.
  for (const dir of ["servidor", "cliente"]) {
    cpSync(join(fixtureDir, "demo.tsx"), join(app, dir, "demo.tsx"));
    writeFileSync(
      join(app, dir, "page.tsx"),
      `${dir === "cliente" ? '"use client";\n\n' : ""}import { Demo } from "./demo";

export default function Page() {
  return <Demo />;
}
`,
    );
  }

  writeFileSync(
    join(app, "todo", "page.tsx"),
    `import * as reactigoded from "reactigoded";

export default function Page() {
  return <pre>{Object.keys(reactigoded).join(" ")}</pre>;
}
`,
  );

  // (3): solo componentes de servidor.
  writeFileSync(
    join(app, "page.tsx"),
    `import { Badge, Button } from "reactigoded";

export default function Page() {
  return (
    <main className="ig-p-4 ig-flex md:hover:ig-shadow-lg">
      <Button>servidor</Button>
      <Badge>nuevo</Badge>
    </main>
  );
}
`,
  );

  // (3): un componente de cliente, y ninguno más.
  writeFileSync(
    join(app, "dialogo", "page.tsx"),
    `import ${DEL_DIALOG} from "reactigoded";

export default function Page() {
  return (
    <Dialog>
      <DialogTrigger>Abrir</DialogTrigger>
      <DialogContent>
        <DialogHeader>Título</DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
`,
  );

  // (7)
  writeFileSync(
    join(app, "apagado", "page.tsx"),
    `import Link from "next/link";
import { Button, SidebarItem } from "reactigoded";

export default function Page() {
  return (
    <>
      <Button asChild disabled><Link href="/servidor">Pagar</Link></Button>
      <SidebarItem asChild disabled><Link href="/servidor">Clientes</Link></SidebarItem>
    </>
  );
}
`,
  );

  /** (3): la página del `Dialog` lo trae a él y a ningún otro. */
  const suyos = nombresEn(jsPublicado("production", DEL_DIALOG));
  const soloDialog = (ts, bundler) => {
    const nombres = nombresEn(jsDe(sandbox, "dialogo"));
    const otros = [...nombres].filter((nombre) => !suyos.has(nombre));
    const llega = nombres.has("ig-dialog-header");
    filas.push({ ts, celda: `solo Dialog ${bundler}`, ms: 0, ok: llega && otros.length === 0 });
    if (!llega) {
      fallos.push(`TS ${ts} ${bundler}: no encuentro \`ig-dialog-header\` en el JS de \`/dialogo\`: la medida no vale.`);
    } else if (otros.length > 0) {
      fallos.push(
        `TS ${ts} ${bundler}: la página que solo usa \`Dialog\` carga también otros componentes de ` +
          `cliente (${otros.join(", ")}), y el README dice que no.`,
      );
    } else {
      console.log("  ✓ una página con un `Dialog` no carga los demás componentes de cliente");
    }
  };

  // ─── 3. Install ─────────────────────────────────────────────────
  console.log(`\n[next-consumer 3/5] npm install (next@${NEXT_VERSION}, typescript@${versionesTs[0]})`);
  run("npm install --no-audit --no-fund", { cwd: sandbox });

  for (const [i, ts] of versionesTs.entries()) {
    const etiqueta = `TS ${ts}`;
    // ─── 4. TypeScript del consumer ───────────────────────────────
    if (i > 0) {
      console.log(`\n[next-consumer 4/5] typescript@${ts} (sustituye al anterior)`);
      try {
        run(`npm install --no-audit --no-fund --save-exact typescript@${ts}`, { cwd: sandbox });
      } catch (err) {
        fallos.push(`${etiqueta}: no se pudo instalar typescript@${ts} en el sandbox: ${err instanceof Error ? err.message.split("\n")[0] : String(err)}`);
        continue;
      }
    }
    // Solo el tsbuildinfo, para que el que se lea luego sea de ESTA versión: la
    // caché del bundler no depende de la de TS y borrarla cuesta un build en
    // frío por versión.
    rmSync(join(sandbox, ".next", "cache", ".tsbuildinfo"), { force: true });
    let visto;
    try {
      visto = tscVersionIn(sandbox, CHILD_ENV);
    } catch (err) {
      fallos.push(`${etiqueta}: ${err instanceof Error ? err.message.split("\n")[0] : String(err)}`);
      continue;
    }
    console.log(`\n[next-consumer 4/5] ${etiqueta}: tsc --version (sandbox) → ${visto}`);
    if (visto !== ts) {
      fallos.push(`${etiqueta}: se pidió typescript ${ts} y el sandbox ejecuta ${visto}.`);
      continue;
    }

    // Una página más por vuelta. Ver (6).
    mkdirSync(join(app, `nueva-${i}`));
    writeFileSync(
      join(app, `nueva-${i}`, "page.tsx"),
      `export default function Page() {
  return <p className="nth-${i + 1}:ig-underline">Nueva</p>;
}
`,
    );

    // ─── (1), (2), (3) y (6) ──────────────────────────────────────
    for (const bundler of ["webpack", "turbopack"]) {
      const donde = `${etiqueta} ${bundler}`;
      console.log(`\n[next-consumer 4/5] ${donde} — servidor y cliente`);
      const r = build(sandbox, bundler);
      const usado = bundlerDeclarado(r.salida);
      if (usado !== bundler) {
        fallos.push(`${donde}: Next dice haber usado \`${usado ?? "?"}\`. Esta celda no cubre lo que anuncia.`);
      }
      filas.push({ ts, celda: `build ${bundler}`, ms: r.ms, ok: r.ok });
      if (!r.ok) {
        fallos.push(
          `${donde}: el build falló. La app importa los componentes desde un Server Component ` +
            `y desde uno de cliente, y las dos cosas tienen que compilar.\n${r.salida.slice(-2500)}`,
        );
        continue;
      }
      console.log(`  ✓ compila en ${seg(r.ms)}`);

      const { fuera, lineas } = diferencias(sandbox);
      filas.push({ ts, celda: `mismo HTML ${bundler}`, ms: 0, ok: fuera.length === 0 && lineas > 100 });
      if (fuera.length > 0) {
        fallos.push(
          `${donde}: la página de servidor no da el mismo HTML que la de cliente. Suele ser un ` +
            `componente que mira o clona a sus hijos: en el servidor le llegan ya convertidos en ` +
            `su etiqueta. Pásaselo por contexto.\n      ${fuera.join("\n      ")}`,
        );
      } else if (lineas <= 100) {
        fallos.push(`${donde}: el HTML solo tiene ${String(lineas)} líneas: la demo no se ha pintado.`);
      } else {
        console.log(`  ✓ las dos páginas dan el mismo HTML (${String(lineas)} líneas)`);
      }

      const vistos = new Set(/<pre>([^<]*)<\/pre>/.exec(htmlDe(sandbox, "todo"))?.[1].split(" "));
      const faltan = NOMBRES.filter((n) => !vistos.has(n));
      filas.push({ ts, celda: `todo ${bundler}`, ms: 0, ok: faltan.length === 0 });
      if (faltan.length > 0) {
        fallos.push(`${donde}: \`import * as reactigoded\` desde el servidor no trae ${faltan.join(", ")}.`);
      } else {
        console.log(`  ✓ \`import *\` desde el servidor trae los ${String(NOMBRES.length)} exports`);
      }

      const sobra = [...nombresEn(jsDe(sandbox, "index"))];
      const llega = nombresEn(jsDe(sandbox, "servidor")).size > 0;
      filas.push({ ts, celda: `JS justo ${bundler}`, ms: 0, ok: sobra.length === 0 && llega });
      if (sobra.length > 0) {
        fallos.push(
          `${donde}: la página que solo usa \`Button\` y \`Badge\` carga componentes de cliente ` +
            `(${sobra.join(", ")}). ¿Ha dejado \`dist/\` de tener un fichero por componente?`,
        );
      } else if (!llega) {
        fallos.push(`${donde}: el JS de \`/servidor\`, que lleva casi todos los componentes, no los trae: la medida no vale.`);
      } else {
        console.log("  ✓ una página con solo componentes de servidor no carga los de cliente");
      }

      const apagados = htmlDe(sandbox, "apagado").match(/<a\b[^>]*>/g) ?? [];
      const sinDestino = apagados.length === 2 && apagados.every((a) => a.includes('role="link"') && !a.includes("href="));
      filas.push({ ts, celda: `Link apagado ${bundler}`, ms: 0, ok: sinDestino });
      if (sinDestino) {
        console.log("  ✓ un `Link` deshabilitado en el servidor no lleva a ningún sitio");
      } else {
        fallos.push(
          `${donde}: el \`Link\` de un \`Button\` o de un \`SidebarItem\` con \`asChild\` y \`disabled\`, en un ` +
            `Server Component, se puede seguir, o no sale en la página: ${apagados.join(" ")}.`,
        );
      }

      if (bundler === "turbopack") soloDialog(ts, bundler);

      const css = cssDe(sandbox, "index");
      const clases = ["md:hover:ig-shadow-lg", ...versionesTs.slice(0, i + 1).map((_, n) => `nth-${n + 1}:ig-underline`)];
      const sinCss = clases.filter((clase) => !css.includes(`.${clase.replaceAll(":", "\\:")}`));
      filas.push({ ts, celda: `prefijos ${bundler}`, ms: 0, ok: sinCss.length === 0 });
      if (sinCss.length > 0) {
        fallos.push(`${donde}: el CSS de la página no lleva ${sinCss.join(", ")}: \`reactigoded/postcss\` no las ha visto.`);
      } else {
        console.log("  ✓ el CSS lleva las clases con prefijo, también la del fichero nuevo");
      }

      const avisa = jsDe(sandbox, "servidor").includes("[reactigoded]");
      filas.push({ ts, celda: `sin avisos ${bundler}`, ms: 0, ok: !avisa });
      if (avisa) fallos.push(`${donde}: los avisos de desarrollo llegan a la app publicada.`);
    }
    const tsbuildinfo = versionTsBuildInfo(sandbox);
    console.log(`  · .next/cache/.tsbuildinfo → version ${tsbuildinfo ?? "(no existe)"}`);
    if (tsbuildinfo !== ts) {
      fallos.push(
        `${etiqueta}: .next/cache/.tsbuildinfo dice \`${tsbuildinfo ?? "(no existe)"}\`. Si no lo escribió ` +
          `TypeScript ${ts}, el typecheck de estos builds no es el que este gate dice medir.`,
      );
    }

    // ─── (4) Sonda de tipos ───────────────────────────────────────
    console.log(`\n[next-consumer 4/5] ${etiqueta} sonda de tipos — <Accordion type="nope" />`);
    conPagina(
      app,
      "tipo",
      `import { Accordion } from "reactigoded";

export default function TipoPage() {
  return <Accordion type="nope" />;
}
`,
      () => {
        const r = build(sandbox, "turbopack");
        const linea = r.salida.split(/\r?\n/).find((l) => /tipo[\\/]page\.tsx.*TS2322/.test(l));
        filas.push({ ts, celda: "sonda de tipos", ms: r.ms, ok: !r.ok && linea !== undefined });
        if (r.ok) {
          fallos.push(
            `${etiqueta}: la SONDA DE TIPOS compiló. \`<Accordion type="nope" />\` tiene que romper el ` +
              `typecheck de \`next build\`; si pasa, ese typecheck no está corriendo con TypeScript ${ts} ` +
              `(o no ve los .d.ts del tarball) y el resto de celdas no prueba nada sobre tipos.`,
          );
        } else if (linea === undefined) {
          fallos.push(
            `${etiqueta}: la sonda de tipos falló, pero no con TS2322 en app/tipo/page.tsx. ` +
              `Puede estar fallando por otra causa.\n${r.salida.slice(-1500)}`,
          );
        } else {
          console.log(`  ✓ falla con TS2322 en app/tipo/page.tsx (${seg(r.ms)})\n    ${linea.trim()}`);
        }
      },
    );

    if (i > 0) continue;

    // ─── (3) Webpack, con la configuración del README ─────────────
    console.log(`\n[next-consumer 4/5] ${etiqueta} webpack con el \`next.config.mjs\` del README`);
    configura(delReadme("optimizePackageImports"));
    const conReadme = build(sandbox, "webpack");
    filas.push({ ts, celda: "build README webpack", ms: conReadme.ms, ok: conReadme.ok });
    if (conReadme.ok) soloDialog(ts, "webpack");
    else fallos.push(`${etiqueta}: con la configuración del README, el build falla.\n${conReadme.salida.slice(-2500)}`);
    configura("export default {};");

    // ─── (5) Un hook desde el servidor ────────────────────────────
    console.log(`\n[next-consumer 4/5] ${etiqueta} un Server Component que llama a useTheme()`);
    conPagina(
      app,
      "hook",
      `import { useTheme } from "reactigoded";

export default function HookPage() {
  const { theme } = useTheme();
  return <p>{theme}</p>;
}
`,
      () => {
        for (const bundler of ["webpack", "turbopack"]) {
          const r = build(sandbox, bundler);
          const claro = /useTheme[\s\S]{0,200}(client|cliente)/i.test(r.salida);
          filas.push({ ts, celda: `hook ${bundler}`, ms: r.ms, ok: !r.ok && claro });
          if (r.ok) {
            fallos.push(
              `${etiqueta} ${bundler}: un Server Component que llama a \`useTheme()\` compiló. ` +
                `¿Ha perdido \`dist/hooks/useTheme.js\` su directiva "use client"?`,
            );
          } else if (!claro) {
            fallos.push(
              `${etiqueta} ${bundler}: falla, pero el error no dice que \`useTheme\` es de cliente.\n${r.salida.slice(-1500)}`,
            );
          } else {
            console.log(`  ✓ ${bundler}: falla y dice que useTheme es de cliente (${seg(r.ms)})`);
          }
        }
      },
    );
  }

  // ─── 5. Veredicto ───────────────────────────────────────────────
  console.log("\n[next-consumer 5/5] veredicto");
  for (const f of filas) {
    console.log(`  ${f.ok ? "✓" : "✗"} TS ${f.ts.padEnd(8)} ${f.celda.padEnd(22)} ${f.ms ? seg(f.ms).padStart(7) : ""}`);
  }
  if (fallos.length > 0) {
    exitCode = 1;
    console.error(`\n✖ next-consumer: ${String(fallos.length)} celda(s) no se sostienen:\n`);
    for (const f of fallos) console.error(`  − ${f}\n`);
  } else {
    console.log(
      `\n✓ next-consumer: Next ${NEXT_VERSION}, Webpack y Turbopack, TypeScript ${versionesTs.join(" y ")} ` +
        `(${seg(Date.now() - inicio)}).`,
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
