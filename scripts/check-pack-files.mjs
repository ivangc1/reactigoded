#!/usr/bin/env node
/**
 * check-pack-files.mjs — lista congelada de los ficheros que publica `npm pack`.
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * Lo que viaja en el paquete es parte de lo que se publica, y ningún otro gate
 * lo mira entero: check-dist-dts compila los `.d.ts` que hay,
 * public-api-exports mira los exports de las entries, y las fixtures solo lo
 * que importan.
 *
 * Compara `npm pack --dry-run --json` con
 * scripts/pack-files.json y falla en los dos sentidos:
 *   • fichero publicado que no está en la lista (fuga: un `.d.ts` interno, el
 *     residuo de un plugin, un asset que no debía viajar);
 *   • fichero de la lista que ya no se publica (un `.d.ts` público que deja
 *     de emitirse, un CSS que cambia de nombre: rompe a quien lo importaba).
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
  `decir qué gana o pierde el tarball. Si NO es intencional: un \`.d.ts\` de más es\n` +
  `que uno público lo importa; un fichero que falta suele ser un build incompleto o\n` +
  `un export que dejó de emitirse.`;

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

if (!existsSync(join(root, "dist"))) {
  console.error(
    `✖ pack-files: no existe dist/. Este gate corre DESPUÉS de \`npm run build\`:\n` +
      `  \`npm pack\` no construye, y sin build mediría otro paquete.`,
  );
  process.exit(1);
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
  return paquete.files.map((f) => String(f.path).split("\\").join("/"));
}

const porOrden = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const actual = ficherosPublicados().sort(porOrden);

if (SEED) {
  const previo = existsSync(LISTA) ? JSON.parse(readFileSync(LISTA, "utf8")) : {};
  const doc =
    previo._doc ??
    "Lista congelada de los ficheros que publica `npm pack` (rutas del tarball, orden de bytes). " +
      "La comprueba scripts/check-pack-files.mjs (`npm run test:pack-files`) en los dos sentidos: " +
      "fichero publicado fuera de la lista o fichero de la lista que falta. Regenerarla es un acto deliberado: " +
      "`npm run build && npm run test:pack-files -- --seed`, y revisar el diff.";
  writeFileSync(LISTA, `${JSON.stringify({ _doc: doc, files: actual }, null, 2)}\n`);
  console.log(
    `✓ pack-files: lista sembrada — ${String(actual.length)} ficheros en ${LISTA_REL}.`,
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
    `${LISTA_REL}.`,
);
process.exit(0);
