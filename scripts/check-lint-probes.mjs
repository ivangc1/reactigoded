#!/usr/bin/env node
/**
 * check-lint-probes.mjs — sondas de lint: lo que el perfil de Oxlint caza, y lo que no.
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * `npm run lint` con 0 hallazgos no distingue "el código está limpio" de "la
 * regla ya no corre": con no-floating-promises apagada, o sin las reglas de
 * storybook, sale igual de verde (medido). El perfil (.oxlintrc.json) depende
 * de piezas que pueden degradarse sin que Oxlint avise:
 *   • el modo type-aware: `options.typeAware: false` apaga las reglas que
 *     ejecuta oxlint-tsgolint (no-floating-promises, no-misused-promises,
 *     no-unsafe-*, …), que son las que más protegen. El lint solo lo nota si
 *     alguna directiva de supresión se queda sin uso (hoy, una de Dialog.tsx);
 *   • los plugins JS (eslint-plugin-storybook, -testing-library, -jest-dom):
 *     el host de plugins JS de Oxlint es alpha y está fuera de semver, y una
 *     override que pierde su `jsPlugins` y sus reglas no avisa de nada;
 *   • la semántica de las reglas: 3 nursery activadas a propósito, el port
 *     nativo de React Compiler (con un falso positivo conocido de
 *     preserve-manual-memoization: las 3 directivas de Stepper.tsx) y las
 *     opciones migradas de ESLint.
 * fixtures/lint-probes/ es un corpus de sondas positivas (cada una debe dar SU
 * diagnóstico en SU línea) y negativas (deben callar). Este script lo lintea
 * con la config del repo, normaliza la salida a una lista ordenada de
 * {file, line, rule} y la compara con fixtures/lint-probes/expected.json.
 * La etiqueta entre corchetes de cada línea de la fixture ([P01], [V20],
 * [NEG …]) solo nombra la sonda para leer un diff: el check no la mira.
 * NEG = la línea debe callar. Los prefijos agrupan las sondas: P, paridad de
 * reglas con el perfil anterior (ESLint + typescript-eslint); V, casos límite
 * de ese mismo cambio; N, las 3 reglas que typescript-eslint 8.76 añadió a
 * strictTypeChecked; H, las de React Compiler; A, jsx-a11y; S, storybook;
 * T, testing-library; D, jest-dom; J, las 2 nursery que solo se activan en los
 * ficheros JS; U, no-unused-vars; O, opciones de reglas migradas; R, las
 * variantes del falso positivo de pmm.tsx; F y MR, las overrides de floating/ y
 * del manager-runtime.js; DIR, la directiva de supresión que no suprime nada.
 *
 * ─── Cuándo sembrar (`--seed`) ──────────────────────────────────────────
 * Solo de forma deliberada, y revisando el diff de expected.json:
 *   • al cambiar la fixture (las líneas se desplazan: el esperado es posicional);
 *   • tras subir oxlint, oxlint-tsgolint o un plugin JS, o cambiar .oxlintrc.json.
 * En ese segundo caso el diff ES el objetivo del check: enseña qué cambió en lo
 * que el lint caza. Léelo antes de sembrar: una sonda positiva que desaparece es
 * una regla que dejó de cazar algo; una negativa que dispara, un falso positivo
 * nuevo que puede aparecer también en el repo. Se siembra en el mismo PR que el
 * bump, y el commit explica el diff. Sembrar a ciegas convierte el check en un
 * espejo que siempre dice que sí.
 *
 *     npm run test:lint-probes -- --seed
 *
 * ─── Cómo se lintea la fixture ──────────────────────────────────────────
 * • Con `-c fixtures/lint-probes/oxlint-probes.json`, que solo hace `extends`
 *   de la config del repo: Oxlint resuelve los globs de `overrides` relativos
 *   al fichero que los declara, y así las overrides ancladas a rutas del repo
 *   (src/components/floating/**, .storybook/main.*, el manager-runtime.js)
 *   casan con las rutas que la fixture replica. `extends` no hereda
 *   `ignorePatterns` (el del repo ignora fixtures/) ni un `plugins: []`, que
 *   esa config repite. Antes de lintear, este script compara `--print-config`
 *   de las dos configs: deben ser idénticos salvo `ignorePatterns`.
 * • NO se llama `.oxlintrc.json` a propósito: Oxlint descubre solo las configs
 *   anidadas con ese nombre (y .oxlintrc.jsonc, oxlint.config.ts/.mts), y una
 *   anidada manda sobre los ignorePatterns de la raíz: `npm run lint` pasaría
 *   a lintear la fixture y a fallar con lo que dan las sondas (medido).
 * • Sin `--type-aware` en la línea de comandos, a propósito: el modo
 *   type-aware lo decide `options.typeAware` de la config, y es justo eso lo
 *   que se vigila. El programa de tsgolint es fixtures/lint-probes/tsconfig.json
 *   (las compilerOptions del repo, vía extends); la sonda [NEG tsconfig] de
 *   types.ts dispara si tsgolint deja de usarlo.
 * • Desde la raíz del repo: storybook/no-uninstalled-addons lee el
 *   package.json del directorio de trabajo.
 *
 * ─── Contrato de invocación ─────────────────────────────────────────────
 * • Invoker: `npm run test:lint-probes`, en `verify:unit` justo después de
 *   `lint` (es barato y falla antes que la suite), y como step de verify.yml.
 * • La fixture queda fuera de `npm run lint` (ignorePatterns: fixtures), de
 *   `npm run typecheck` (include del tsconfig raíz), de vitest (include
 *   src/**), de Storybook (stories de src/) y del tarball (`files`).
 * • Fallback: ERROR. Una salida de Oxlint que no sea JSON (config que no
 *   construye, plugin JS que no carga) es fallo, nunca "0 diagnósticos".
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE_REL = "fixtures/lint-probes";
const FIXTURE = join(root, FIXTURE_REL);
const CONFIG_REL = `${FIXTURE_REL}/oxlint-probes.json`;
const ESPERADO = join(FIXTURE, "expected.json");
const ESPERADO_REL = `${FIXTURE_REL}/expected.json`;
const STEPPER_REL = "src/components/Stepper/Stepper.tsx";
const SEED = process.argv.includes("--seed");
const PMM = "react(preserve-manual-memoization)";
const DIRECTIVA = "(directiva sin uso)";
const LINTEABLE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const COMO_SEMBRAR =
  `Si el cambio es INTENCIONAL (sondas nuevas o movidas, o un bump de oxlint,\n` +
  `oxlint-tsgolint o un plugin JS cuyo diff has leído y aceptas), siembra de nuevo:\n\n` +
  `    npm run test:lint-probes -- --seed\n\n` +
  `y revisa el diff de ${ESPERADO_REL} antes de commitearlo; el commit explica qué\n` +
  `cambió en lo que el lint caza. Si NO es intencional, la config o el toolchain\n` +
  `han cambiado lo que el lint del repo detecta: eso es lo que hay que arreglar.`;

function fallar(mensaje, salida) {
  console.error(`\n✖ lint-probes: ${mensaje}`);
  if (salida) console.error(`\n${salida.trim().slice(0, 4000)}`);
  process.exit(1);
}

/** Versión instalada de una devDependency (null si no está). */
function version(nombre) {
  const p = join(root, "node_modules", nombre, "package.json");
  return existsSync(p) ? String(JSON.parse(readFileSync(p, "utf8")).version) : null;
}

const OXLINT_PKG = join(root, "node_modules", "oxlint", "package.json");
if (!existsSync(OXLINT_PKG)) fallar("no está instalado oxlint (node_modules/oxlint). Ejecuta `npm ci`.");
const oxlintBin = (() => {
  const { bin } = JSON.parse(readFileSync(OXLINT_PKG, "utf8"));
  const rel = typeof bin === "string" ? bin : bin?.oxlint;
  if (typeof rel !== "string") fallar("node_modules/oxlint/package.json no declara el bin `oxlint`.");
  return join(root, "node_modules", "oxlint", rel);
})();

/**
 * Ejecuta oxlint con Node (sin shell: igual en Windows y en POSIX) desde la
 * raíz. Asíncrono para lanzar a la vez las tres invocaciones independientes.
 */
function oxlint(args) {
  return new Promise((resolver) => {
    const hijo = spawn(process.execPath, [oxlintBin, ...args], { cwd: root });
    const out = [];
    const err = [];
    hijo.stdout.on("data", (c) => out.push(c));
    hijo.stderr.on("data", (c) => err.push(c));
    hijo.on("error", (e) => {
      fallar(`no pude ejecutar oxlint ${args.join(" ")}: ${e.message}`);
    });
    hijo.on("close", (status) => {
      resolver({ status, stdout: Buffer.concat(out).toString("utf8"), stderr: Buffer.concat(err).toString("utf8") });
    });
  });
}

const [rRaiz, rFixture, r] = await Promise.all([
  oxlint(["-c", ".oxlintrc.json", "--print-config"]),
  oxlint(["-c", CONFIG_REL, "--print-config"]),
  oxlint(["-c", CONFIG_REL, "-f", "json", FIXTURE_REL]),
]);

// ─── 1. La config de la fixture es la del repo ─────────────────────────
function configEfectiva(configRel, res) {
  if (res.status !== 0) fallar(`\`oxlint -c ${configRel} --print-config\` falló (exit ${String(res.status)}).`, res.stdout + res.stderr);
  try {
    return JSON.parse(res.stdout);
  } catch (err) {
    return fallar(`\`oxlint -c ${configRel} --print-config\` no devolvió JSON (${err.message}).`, res.stdout);
  }
}
const deRaiz = configEfectiva(".oxlintrc.json", rRaiz);
const deFixture = configEfectiva(CONFIG_REL, rFixture);
const claves = [...new Set([...Object.keys(deRaiz), ...Object.keys(deFixture)])].filter((k) => k !== "ignorePatterns");
const distintas = claves.filter((k) => JSON.stringify(deRaiz[k]) !== JSON.stringify(deFixture[k]));
if (distintas.length > 0) {
  fallar(
    `la config efectiva de ${CONFIG_REL} ya no es la del repo (difieren: ${distintas.join(", ")}).\n` +
      `  Esa config solo puede hacer \`extends\` de ../../.oxlintrc.json y repetir lo que \`extends\`\n` +
      `  no hereda (hoy, \`plugins\`). Si la raíz cambió una de esas claves, cópiala allí; si cambió\n` +
      `  la semántica de \`extends\` en un bump de oxlint, este check no puede seguir midiendo la\n` +
      `  config del repo hasta que se ajuste.`,
    distintas.map((k) => `  ${k}:\n    raíz:    ${JSON.stringify(deRaiz[k])}\n    fixture: ${JSON.stringify(deFixture[k])}`).join("\n"),
  );
}

// ─── 2. Lint de la fixture ─────────────────────────────────────────────
let informe;
try {
  informe = JSON.parse(r.stdout);
} catch {
  fallar(
    `oxlint no devolvió JSON (exit ${String(r.status)}): la config no construye o un plugin JS no carga.\n` +
      `  Esto NO es "0 diagnósticos": es el fallo que este check existe para no dejar pasar.`,
    r.stdout + r.stderr,
  );
}
if (!Array.isArray(informe.diagnostics) || (r.status !== 0 && r.status !== 1)) {
  fallar(`salida inesperada de oxlint (exit ${String(r.status)}).`, r.stdout + r.stderr);
}

/** Ficheros de la fixture que Oxlint debe visitar (por extensión). */
function linteables(dir, rel = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const sub = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) return linteables(join(dir, e.name), sub);
    return LINTEABLE.test(e.name) ? [sub] : [];
  });
}
const ficheros = linteables(FIXTURE);
if (informe.number_of_files !== ficheros.length) {
  fallar(
    `oxlint visitó ${String(informe.number_of_files)} ficheros y la fixture tiene ${String(ficheros.length)} linteables.\n` +
      `  Si visita menos, alguno se salta (¿un ignorePatterns nuevo?) y sus sondas negativas pasarían\n` +
      `  en vacío; si visita más, cambió qué extensiones lintea: revisa el diff antes de sembrar.`,
  );
}

function normalizar(d) {
  const ruta = String(d.filename).split("\\").join("/");
  const file = ruta.startsWith(`${FIXTURE_REL}/`) ? ruta.slice(FIXTURE_REL.length + 1) : ruta;
  const line = Number(d.labels?.[0]?.span?.line ?? 0);
  let rule = d.code;
  if (typeof rule !== "string") {
    // Las directivas sin uso no traen `code`: nombre estable en vez del mensaje.
    rule = /^Unused (?:oxlint|eslint)-disable directive/.test(String(d.message)) ? DIRECTIVA : `(sin código) ${String(d.message)}`;
  }
  return { file, line, rule };
}
const porOrden = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const ordenar = (lista) =>
  lista.sort((a, b) => porOrden(a.file, b.file) || a.line - b.line || porOrden(a.rule, b.rule));
const actual = ordenar(informe.diagnostics.map(normalizar));
const clave = (x) => `${x.file}:${String(x.line)}  ${x.rule}`;

/** Versiones que determinan el resultado: oxlint, tsgolint y los plugins JS de la config. */
function versiones() {
  const jsPlugins = new Set((deRaiz.overrides ?? []).flatMap((o) => o.jsPlugins ?? []));
  const nombres = ["oxlint", "oxlint-tsgolint", ...[...jsPlugins].sort(porOrden)];
  return Object.fromEntries(nombres.map((n) => [n, version(n)]));
}

// ─── 3a. --seed ────────────────────────────────────────────────────────
if (SEED) {
  // Cada fichero necesita al menos una sonda positiva: si Oxlint dejara de
  // visitarlo, sus sondas negativas seguirían "pasando".
  const conPositiva = new Set(actual.map((x) => x.file));
  const sinPositiva = ficheros.filter((f) => !conPositiva.has(f));
  if (sinPositiva.length > 0) {
    fallar(
      `no siembro: ${String(sinPositiva.length)} fichero(s) de la fixture sin ningún diagnóstico ` +
        `(${sinPositiva.join(", ")}).\n  Añade una sonda positiva a cada uno: un fichero que deje de lintearse no debe pasar en vacío.`,
    );
  }
  const previo = existsSync(ESPERADO) ? JSON.parse(readFileSync(ESPERADO, "utf8")) : {};
  const doc =
    previo._doc ??
    "Salida esperada de Oxlint sobre fixtures/lint-probes/ con la config del repo, normalizada a " +
      "{file, line, rule} y ordenada. La comprueba scripts/check-lint-probes.mjs (`npm run test:lint-probes`). " +
      "`seededWith` registra las versiones con que se sembró (informativo). Regenerarla es un acto " +
      "deliberado: `npm run test:lint-probes -- --seed`, y revisar el diff.";
  writeFileSync(ESPERADO, `${JSON.stringify({ _doc: doc, seededWith: versiones(), diagnostics: actual }, null, 2)}\n`);
  console.log(
    `✓ lint-probes: esperado sembrado — ${String(actual.length)} diagnósticos en ${String(ficheros.length)} ficheros ` +
      `(${ESPERADO_REL}). Revisa su diff antes de commitear.`,
  );
  process.exit(0);
}

// ─── 3b. Comparación ───────────────────────────────────────────────────
if (!existsSync(ESPERADO)) {
  fallar(`no existe ${ESPERADO_REL}. Siémbralo una vez con: npm run test:lint-probes -- --seed`);
}
const esperado = JSON.parse(readFileSync(ESPERADO, "utf8"));
if (!Array.isArray(esperado.diagnostics) || esperado.diagnostics.length === 0) {
  fallar(`${ESPERADO_REL} no tiene un array \`diagnostics\` con contenido.`);
}

/** Diferencia de multiconjuntos: lo que `a` tiene de más respecto a `b`. */
function sobrantes(a, b) {
  const cuenta = new Map();
  for (const x of b) cuenta.set(clave(x), (cuenta.get(clave(x)) ?? 0) + 1);
  const out = [];
  for (const x of a) {
    const n = cuenta.get(clave(x)) ?? 0;
    if (n > 0) cuenta.set(clave(x), n - 1);
    else out.push(x);
  }
  return out;
}
/**
 * Empareja, en orden, los que sobran a cada lado con el mismo fichero y regla:
 * son sondas que solo cambiaron de línea (se editó la fixture por encima).
 * Así una sonda nueva no se ve como "todo lo de debajo cambió", y un simple
 * desplazamiento no dispara las pistas de abajo (p. ej. la de Stepper.tsx).
 */
function emparejar(sobranEsperados, sobranActuales) {
  const grupo = (x) => `${x.file}\u0000${x.rule}`;
  const libres = new Map();
  for (const x of sobranActuales) libres.set(grupo(x), [...(libres.get(grupo(x)) ?? []), x]);
  const desplazados = [];
  const perdidos = [];
  for (const x of sobranEsperados) {
    const candidato = libres.get(grupo(x))?.shift();
    if (candidato) desplazados.push([x, candidato]);
    else perdidos.push(x);
  }
  return { desplazados, perdidos, nuevos: ordenar([...libres.values()].flat()) };
}
const { desplazados, perdidos, nuevos } = emparejar(
  sobrantes(esperado.diagnostics, actual),
  sobrantes(actual, esperado.diagnostics),
);

if (nuevos.length === 0 && perdidos.length === 0 && desplazados.length === 0) {
  const antes = esperado.seededWith ?? {};
  const ahora = versiones();
  const cambiadas = Object.keys(ahora).filter((k) => antes[k] !== ahora[k]);
  console.log(
    `✓ lint-probes: los ${String(actual.length)} diagnósticos de ${String(ficheros.length)} ficheros coinciden con ` +
      `${ESPERADO_REL} (config de la fixture = config del repo).`,
  );
  if (cambiadas.length > 0) {
    console.log(
      `  Nota: mismo resultado con versiones distintas de las sembradas (` +
        cambiadas.map((k) => `${k} ${String(antes[k])} → ${String(ahora[k])}`).join(", ") +
        `). Puedes re-sembrar para registrarlas.`,
    );
  }
  process.exit(0);
}

// ─── 4. Diff legible y diagnóstico de la causa ─────────────────────────
console.error(
  `\n✖ lint-probes: la salida de Oxlint sobre ${FIXTURE_REL}/ no coincide con ${ESPERADO_REL}\n` +
    `  (${String(actual.length)} diagnósticos, ${String(esperado.diagnostics.length)} esperados).\n`,
);
const fuente = (x) => {
  const p = join(FIXTURE, x.file);
  const linea = existsSync(p) ? (readFileSync(p, "utf8").split(/\r?\n/)[x.line - 1] ?? "") : "";
  return linea.trim().slice(0, 90);
};
if (perdidos.length > 0) {
  console.error(`  Esperados que YA NO aparecen (${String(perdidos.length)}):`);
  for (const x of perdidos) console.error(`    − ${clave(x)}    | ${fuente(x)}`);
}
if (nuevos.length > 0) {
  console.error(`  Nuevos, NO esperados (${String(nuevos.length)}):`);
  for (const x of nuevos) console.error(`    + ${clave(x)}    | ${fuente(x)}`);
}
if (desplazados.length > 0) {
  console.error(`  Desplazados: misma regla y fichero, otra línea (${String(desplazados.length)}; la fixture cambió de líneas):`);
  for (const [antes, ahora] of desplazados.slice(0, 15)) {
    console.error(`    ~ ${antes.file}  ${antes.rule}  ${String(antes.line)} → ${String(ahora.line)}`);
  }
  if (desplazados.length > 15) console.error(`    … y ${String(desplazados.length - 15)} más`);
}

// Familias: qué reglas son type-aware o nativas lo dice el propio binario.
const catalogo = await oxlint(["--rules", "-f", "json"]);
let nativas = new Map();
try {
  nativas = new Map(JSON.parse(catalogo.stdout).map((x) => [`${String(x.scope)}(${String(x.value)})`, x]));
} catch {
  // Sin catálogo no hay pistas por familia; el diff de arriba sigue siendo el veredicto.
}
const enCatalogo = (rule) => {
  const m = /^([\w-]+)\((.+)\)$/.exec(rule);
  if (!m) return undefined;
  const scope = m[1] === "react-hooks" ? "react" : m[1].replace(/-/g, "_");
  return nativas.get(`${scope}(${m[2]})`);
};
const pistas = [];
const tipadas = esperado.diagnostics.filter((x) => enCatalogo(x.rule)?.type_aware === true);
if (nativas.size > 0 && tipadas.length > 0 && tipadas.every((x) => perdidos.some((p) => clave(p) === clave(x)))) {
  pistas.push(
    `Han desaparecido TODAS las sondas type-aware (${String(tipadas.length)}): las reglas de oxlint-tsgolint no corren.\n` +
      `    ¿Sigue \`options.typeAware: true\` en .oxlintrc.json? (Este check no pasa --type-aware a\n` +
      `    propósito: el modo lo decide la config, y es lo que se vigila.)`,
  );
}
const deJs = new Map();
for (const x of esperado.diagnostics) {
  const scope = /^([\w-]+)\(/.exec(x.rule)?.[1];
  if (nativas.size > 0 && scope && !enCatalogo(x.rule) && x.rule !== DIRECTIVA) {
    deJs.set(scope, [...(deJs.get(scope) ?? []), x]);
  }
}
for (const [scope, lista] of deJs) {
  if (lista.every((x) => perdidos.some((p) => clave(p) === clave(x)))) {
    pistas.push(
      `Han desaparecido TODAS las sondas del plugin JS \`${scope}\` (${String(lista.length)}): el plugin no carga o su\n` +
        `    override perdió \`jsPlugins\`/reglas en .oxlintrc.json. Oxlint no avisa de una override vacía.`,
    );
  }
}
const pmmPerdidas = perdidos.filter((x) => x.rule === PMM);
if (pmmPerdidas.length > 0) {
  const stepper = join(root, STEPPER_REL);
  const lineas = existsSync(stepper)
    ? readFileSync(stepper, "utf8")
        .split(/\r?\n/)
        .flatMap((l, i) => (/oxlint-disable\S*\s+react-hooks\/preserve-manual-memoization/.test(l) ? [i + 1] : []))
    : [];
  pistas.push(
    `Oxlint ya no reporta el falso positivo conocido de ${PMM} (${pmmPerdidas.map((x) => `${x.file}:${String(x.line)}`).join(", ")}).\n` +
      `    Si es porque Oxlint lo ha corregido: QUITA las ${String(lineas.length)} directivas\n` +
      `    \`oxlint-disable-next-line react-hooks/preserve-manual-memoization\` de ${STEPPER_REL}\n` +
      `    (líneas ${lineas.join(", ") || "?"}; \`npm run lint\` ya las marca como directivas sin uso), actualiza la\n` +
      `    cabecera de ${FIXTURE_REL}/pmm.tsx y vuelve a sembrar.`,
  );
}
const antes = esperado.seededWith ?? {};
const ahora = versiones();
const cambiadas = Object.keys(ahora).filter((k) => antes[k] !== ahora[k]);
if (cambiadas.length > 0) {
  pistas.push(
    `Versiones distintas de las sembradas: ${cambiadas.map((k) => `${k} ${String(antes[k])} → ${String(ahora[k])}`).join(", ")}.\n` +
      `    Tras un bump, este diff es justo lo que el check existe para enseñar: léelo regla a regla.`,
  );
}
if (pistas.length > 0) {
  console.error(`\n  Pistas:`);
  for (const p of pistas) console.error(`  • ${p}`);
}
console.error(`\n${COMO_SEMBRAR}`);
process.exit(1);
