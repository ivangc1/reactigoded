#!/usr/bin/env node
/**
 * check-ci-covers-verify.mjs — todo lo que comprueba `npm run verify` lo comprueba también la CI.
 *
 * `.github/workflows/verify.yml` no lanza `npm run verify`: repite su cadena paso a paso, para
 * que el log diga qué ha fallado. Son dos listas, y si una se queda atrás no se nota: lo que
 * solo está en `verify` no frena un PR, y sale al publicar, con el tag ya puesto.
 *
 * • Un comando y su alias (`size-limit` y `npm run verify:size`) son el mismo.
 * • Lo que no hace falta en la CI está en `EXENCIONES`, con su razón.
 * • Un paso con `run: |` hace fallar la comprobación, que no sabe leerlo.
 * • Un paso o un job con `if:` se puede saltar, y con `continue-on-error:` falla sin parar nada: no
 *   cuentan.
 *
 * `npm run test:ci-covers-verify`, en `verify:unit` y en `verify.yml`. Sale con 1 si falta algo.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { parse as parseYaml } from "yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const WORKFLOW = ".github/workflows/verify.yml";

/** Lo que está en la cadena y no hace falta en la CI: comando → por qué. */
const EXENCIONES = new Map([
  [
    "node scripts/clean.mjs tsconfig.tsbuildinfo",
    "la CI parte de un checkout limpio: el fichero que borra no existe.",
  ],
]);

/** Trocea el cuerpo de un script en comandos encadenados con `&&`. */
function trocear(nombreScript) {
  const cuerpo = pkg.scripts?.[nombreScript];
  if (typeof cuerpo !== "string") throw new Error(`no existe el script '${nombreScript}'`);
  return cuerpo.split("&&").map((s) => s.trim()).filter(Boolean);
}

/** Las formas de escribir un comando: tal cual, o con cualquier alias de `package.json`. */
function formasEquivalentes(comando) {
  const formas = new Set([comando]);
  for (const [nombre, cuerpo] of Object.entries(pkg.scripts ?? {})) {
    if (cuerpo === comando) formas.add(`npm run ${nombre}`);
  }
  return formas;
}

const workflowTexto = readFileSync(resolve(root, WORKFLOW), "utf8");
const workflow = parseYaml(workflowTexto);

/** Si corre siempre, y al fallar se nota. */
const obliga = (parte) => parte.if === undefined && parte["continue-on-error"] === undefined;

const stepsRun = [];
for (const job of Object.values(workflow.jobs ?? {}).filter(obliga)) {
  for (const step of (job.steps ?? []).filter(obliga)) {
    if (typeof step.run !== "string") continue;
    if (step.run.includes("\n")) {
      console.error(
        `✖ check-ci-covers-verify: el step '${String(step.name ?? "<sin nombre>")}' de ${WORKFLOW} usa un\n` +
          `  \`run\` de varias líneas, que esta comprobación no sabe leer. Ponlo en un script\n` +
          `  de package.json.`,
      );
      process.exit(1);
    }
    stepsRun.push(step.run.trim());
  }
}

/**
 * Los comandos de la cadena que la CI no ejecuta. Un alias que ya es un paso no se abre: con
 * `npm run build` corren también los suyos.
 */
function faltantes(nombreScript, visto = new Set()) {
  if (stepsRun.includes(`npm run ${nombreScript}`)) return { faltan: [], cubiertos: 1 };
  if (visto.has(nombreScript)) throw new Error(`ciclo de scripts en '${nombreScript}'`);
  visto.add(nombreScript);

  const faltan = [];
  let cubiertos = 0;
  for (const trozo of trocear(nombreScript)) {
    const alias = /^npm run ([\w:-]+)$/.exec(trozo);
    if (alias) {
      const sub = faltantes(alias[1], new Set(visto));
      faltan.push(...sub.faltan);
      cubiertos += sub.cubiertos;
      continue;
    }
    if (EXENCIONES.has(trozo)) continue;
    if ([...formasEquivalentes(trozo)].some((f) => stepsRun.includes(f))) cubiertos += 1;
    else faltan.push(trozo);
  }
  return { faltan, cubiertos };
}

const { faltan, cubiertos } = faltantes("verify");

if (faltan.length > 0) {
  console.error(
    `\n✖ check-ci-covers-verify: ${String(faltan.length)} comando(s) de \`npm run verify\` NO corren en ${WORKFLOW}:\n`,
  );
  for (const c of faltan) console.error(`  − ${c}`);
  console.error(
    `\nLo que solo está en \`verify\` corre al publicar, con el tag ya creado, y un tag no se\n` +
      `puede borrar ni mover. Añade el paso a ${WORKFLOW} o, si no hace falta en la CI,\n` +
      `ponlo en EXENCIONES de este fichero con su razón.`,
  );
  process.exit(1);
}

console.log(
  `✓ ci-covers-verify: ${String(cubiertos)} comando(s) de \`verify\` cubiertos por ${WORKFLOW}` +
    ` (+${String(EXENCIONES.size)} exento(s) con razón declarada).`,
);
process.exit(0);
