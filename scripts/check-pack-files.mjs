#!/usr/bin/env node
/**
 * check-pack-files.mjs — lista congelada de los ficheros que publica `npm pack`.
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * Los `.d.ts` del tarball los emite el build (hoy `vite-plugin-dts` con
 * tsconfig.build.json), que escribe en dist/ más declaraciones de las que se
 * publican (hoy `components/Slot/`, tres hooks internos de `utils/`,
 * `_internal-env.d.ts` y `cn.d.ts`). Lo único que impide publicarlos es
 * scripts/clean-internal-dist.mjs, que es una LISTA NEGRA: el helper interno
 * nuevo que nadie añada allí viaja al tarball en silencio. Ningún otro gate lo
 * ve: check-dist-dts compila lo que hay (y un `.d.ts` interno compila bien),
 * public-api-exports mira los exports de las entries, y las fixtures solo lo
 * que importan.
 *
 * Este gate es la LISTA BLANCA. Compara `npm pack --dry-run --json` con
 * scripts/pack-files.json y falla en los dos sentidos:
 *   • fichero publicado que no está en la lista (fuga: un `.d.ts` interno, el
 *     residuo de un plugin, un asset que no debía viajar);
 *   • fichero de la lista que ya no se publica (un `.d.ts` público que deja
 *     de emitirse, un CSS que cambia de nombre: rompe a quien lo importaba).
 *
 * ─── Chunks con hash ────────────────────────────────────────────────────
 * Vite nombra los chunks `[name]-[hash].js` en la raíz de dist/. Hoy hay uno,
 * `Toast-<hash>.js`: el chunk COMPARTIDO que importan index.js y
 * server-safe.js, al que Rolldown pone el nombre de uno de sus módulos. El
 * hash (8 caracteres) cambia con el contenido, así que se congela como
 * `dist/Toast-[hash].js`: que aparezca o desaparezca un chunk es fallo; que
 * cambie su contenido, no. Si un refactor mueve módulos y Rolldown renombra
 * el chunk, el gate verá uno que sobra y otro que falta: comprueba que solo
 * cambió el nombre y vuelve a sembrar. Los ficheros a los que apunta el
 * `exports` map nunca se normalizan.
 *
 * ─── Contrato de invocación ─────────────────────────────────────────────
 * • Invoker: `npm run test:pack-files`, encadenado en `verify:unit` DESPUÉS de
 *   `build` y de los gates que leen dist/, y como step de verify.yml.
 * • `npm pack --dry-run` no construye ni escribe el tarball: lista el dist/
 *   que haya. Sin dist/ el gate falla, no congela un paquete sin build.
 * • `--seed` reescribe la lista con lo que publica el build actual. Sembrar es
 *   un acto deliberado: el JSON es el ancla, y regenerarlo a la ligera
 *   convierte el gate en un espejo que siempre dice que sí.
 * • Fallback: ERROR. Una salida de `npm pack` que no sepa leer es fallo.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LISTA = join(root, "scripts/pack-files.json");
const LISTA_REL = "scripts/pack-files.json";
const SEED = process.argv.includes("--seed");
const COMO_ACTUALIZAR =
  `Si el cambio es INTENCIONAL (un componente o un CSS nuevo, un fichero que\n` +
  `deja de publicarse a propósito), actualiza la lista de forma deliberada:\n\n` +
  `    npm run build && npm run test:pack-files -- --seed\n\n` +
  `y revisa el diff de ${LISTA_REL} antes de commitearlo; el CHANGELOG debe\n` +
  `decir qué gana o pierde el tarball. Si NO es intencional: un \`.d.ts\` interno\n` +
  `se quita en scripts/clean-internal-dist.mjs; un fichero que falta suele ser un\n` +
  `build incompleto o un export que dejó de emitirse.`;

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

if (!existsSync(join(root, "dist"))) {
  console.error(
    `✖ pack-files: no existe dist/. Este gate corre DESPUÉS de \`npm run build\`:\n` +
      `  \`npm pack\` no construye, y sin build mediría otro paquete.`,
  );
  process.exit(1);
}

/** Destinos del `exports` map, sin el `./` inicial: nunca se normalizan. */
function destinos(nodo, out = new Set()) {
  if (typeof nodo === "string") out.add(nodo.replace(/^\.\//, ""));
  else if (nodo && typeof nodo === "object") for (const v of Object.values(nodo)) destinos(v, out);
  return out;
}
const ENTRADAS = destinos(pkg.exports);

const CHUNK = /^dist\/([^/]+)-[A-Za-z0-9_-]{8}\.js$/;
function normalizar(ruta) {
  const p = ruta.split("\\").join("/");
  if (ENTRADAS.has(p)) return p;
  const m = CHUNK.exec(p);
  return m ? `dist/${m[1]}-[hash].js` : p;
}

/** Lista de ficheros según `npm pack --dry-run --json`, sin escribir nada. */
function ficherosPublicados() {
  let stdout;
  try {
    stdout = execSync("npm pack --dry-run --json --ignore-scripts", {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (err) {
    console.error(`✖ pack-files: \`npm pack --dry-run --json\` falló (exit ${String(err.status)}).`);
    if (err.stderr) console.error(String(err.stderr));
    process.exit(1);
  }
  // El JSON va a stdout. Si algo imprimiera texto antes (un script de ciclo de
  // vida, ver test-consumer-pack.mjs), se arranca en la primera línea que abre
  // el array; si aun así no parsea, es fallo, no "lista vacía".
  const inicio = stdout.search(/^\[/m);
  let datos;
  try {
    if (inicio < 0) throw new Error("no hay ningún array JSON en stdout");
    datos = JSON.parse(stdout.slice(inicio));
  } catch (err) {
    console.error(
      `✖ pack-files: no pude leer la salida de \`npm pack --dry-run --json\` (${err.message}).\n` +
        `  Primeros 400 caracteres:\n${stdout.slice(0, 400)}`,
    );
    process.exit(1);
  }
  const paquete = Array.isArray(datos) && datos.length === 1 ? datos[0] : undefined;
  if (!paquete || paquete.name !== pkg.name || !Array.isArray(paquete.files) || paquete.files.length === 0) {
    console.error(
      `✖ pack-files: \`npm pack --dry-run --json\` no devolvió un único paquete '${String(pkg.name)}' ` +
        `con su lista de ficheros.`,
    );
    process.exit(1);
  }
  return paquete.files.map((f) => normalizar(String(f.path)));
}

const porOrden = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const actual = ficherosPublicados().sort(porOrden);
const nChunks = actual.filter((p) => p.endsWith("-[hash].js")).length;

if (SEED) {
  const previo = existsSync(LISTA) ? JSON.parse(readFileSync(LISTA, "utf8")) : {};
  const doc =
    previo._doc ??
    "Lista congelada de los ficheros que publica `npm pack` (rutas del tarball, orden de bytes). " +
      "La comprueba scripts/check-pack-files.mjs (`npm run test:pack-files`) en los dos sentidos: " +
      "fichero publicado fuera de la lista o fichero de la lista que falta. Los chunks de Vite con " +
      "hash de contenido van como `<nombre>-[hash].js`. Regenerarla es un acto deliberado: " +
      "`npm run build && npm run test:pack-files -- --seed`, y revisar el diff.";
  writeFileSync(LISTA, `${JSON.stringify({ _doc: doc, files: actual }, null, 2)}\n`);
  console.log(
    `✓ pack-files: lista sembrada — ${String(actual.length)} ficheros ` +
      `(${String(nChunks)} chunk(s) con hash normalizado) en ${LISTA_REL}.`,
  );
  process.exit(0);
}

if (!existsSync(LISTA)) {
  console.error(
    `✖ pack-files: no existe ${LISTA_REL}.\n` +
      `  Siémbrala una vez con: npm run build && npm run test:pack-files -- --seed`,
  );
  process.exit(1);
}
const congelada = JSON.parse(readFileSync(LISTA, "utf8")).files;
if (!Array.isArray(congelada) || congelada.length === 0) {
  console.error(`✖ pack-files: ${LISTA_REL} no tiene un array \`files\` con contenido.`);
  process.exit(1);
}

/** Diferencia de multiconjuntos: lo que `a` tiene de más respecto a `b`. */
function sobrantes(a, b) {
  const cuenta = new Map();
  for (const x of b) cuenta.set(x, (cuenta.get(x) ?? 0) + 1);
  const out = [];
  for (const x of a) {
    const n = cuenta.get(x) ?? 0;
    if (n > 0) cuenta.set(x, n - 1);
    else out.push(x);
  }
  return out;
}
const inesperados = sobrantes(actual, congelada);
const ausentes = sobrantes(congelada, actual);

if (inesperados.length > 0 || ausentes.length > 0) {
  console.error(
    `\n✖ pack-files: el tarball no coincide con ${LISTA_REL} ` +
      `(${String(actual.length)} publicados, ${String(congelada.length)} en la lista).\n`,
  );
  if (inesperados.length > 0) {
    console.error(`  Se publicarían y NO están en la lista (${String(inesperados.length)}):`);
    for (const p of inesperados) console.error(`    + ${p}`);
  }
  if (ausentes.length > 0) {
    console.error(`  Están en la lista y NO se publicarían (${String(ausentes.length)}):`);
    for (const p of ausentes) console.error(`    − ${p}`);
  }
  console.error(`\n${COMO_ACTUALIZAR}`);
  process.exit(1);
}

console.log(
  `✓ pack-files: los ${String(actual.length)} ficheros que publica \`npm pack\` coinciden con ` +
    `${LISTA_REL} (${String(nChunks)} chunk(s) con hash normalizado).`,
);
process.exit(0);
