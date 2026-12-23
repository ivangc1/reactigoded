#!/usr/bin/env node
/**
 * check-dist-dts.mjs — todos los `.d.ts` de `dist/` compilan.
 *
 * Los proyectos de `fixtures/` solo comprueban los tipos de lo que importan. Un `.d.ts` roto al
 * que no se llega desde una entrada pública viaja igual en el paquete, y falla a quien compile
 * con `skipLibCheck: false`.
 *
 * Se compilan todos juntos, una vez por cada forma de resolver imports que puede elegir un
 * proyecto: un error puede salir solo en una. Con `types: []`, porque los `@types/*` de este
 * repo taparían lo que le falta a quien instala el paquete.
 *
 * `npm run test:dist-dts`, después de `npm run build`: en `verify:unit` y en `verify.yml`. Sale
 * con 1 si hay algún error, o si no hay ningún `.d.ts`.
 */
import { readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import {
  JsxEmit,
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  formatDiagnosticsWithColorAndContext,
} from "typescript/sync";
import { getTsApi } from "./lib/ts-api.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distRoot = resolve(root, "dist");

if (!existsSync(distRoot)) {
  console.error(
    "✖ check-dist-dts: no existe dist/. Lanza antes `npm run build`.",
  );
  process.exit(1);
}

/** Enumera `dist/**\/*.d.ts` sin depender del shell. */
function collectDts(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectDts(full));
    else if (entry.name.endsWith(".d.ts")) out.push(full);
  }
  return out;
}

const files = collectDts(distRoot).sort();

if (files.length === 0) {
  console.error(
    "✖ check-dist-dts: no hay ningún `.d.ts` en dist/. ¿Ha terminado bien `npm run build`?",
  );
  process.exit(1);
}

const BASE = {
  strict: true,
  skipLibCheck: false,
  types: [],
  noEmit: true,
  target: ScriptTarget.ES2022,
  lib: ["lib.es2022.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  jsx: JsxEmit.ReactJSX,
};

const RESOLUTIONS = [
  {
    name: "Bundler",
    options: { module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.Bundler },
  },
  {
    name: "NodeNext",
    options: { module: ModuleKind.NodeNext, moduleResolution: ModuleResolutionKind.NodeNext },
  },
  {
    // Da lo mismo que NodeNext mientras el paquete tenga solo ESM.
    name: "Node16",
    options: { module: ModuleKind.Node16, moduleResolution: ModuleResolutionKind.Node16 },
  },
];

const fmtHost = {
  getCanonicalFileName: (f) => f,
  getCurrentDirectory: () => root,
  getNewLine: () => "\n",
};

let totalErrors = 0;

for (const res of RESOLUTIONS) {
  const program = getTsApi().createProgram(files, { ...BASE, ...res.options });
  // También los de las opciones: un `lib` mal escrito tiene que salir con su mensaje, y no como
  // cientos de errores que vienen de él.
  const diags = [
    ...program.getProgramDiagnostics(),
    ...program.getGlobalDiagnostics(),
    ...program.getSyntacticDiagnostics(),
    ...program.getSemanticDiagnostics(),
  ];
  program.dispose();
  if (diags.length === 0) {
    console.log(`  ✓ ${res.name.padEnd(9)} ${String(files.length)} .d.ts sin errores`);
    continue;
  }
  totalErrors += diags.length;
  console.error(`\n✖ ${res.name}: ${String(diags.length)} error(es) en los .d.ts publicados\n`);
  console.error(formatDiagnosticsWithColorAndContext(diags, fmtHost));
}

if (totalErrors > 0) {
  console.error(
    `\n✖ check-dist-dts: ${String(totalErrors)} error(es) en total.\n\n` +
      `Si a un \`.d.ts\` le falta algo que otro reexporta, mira los comentarios con \`@internal\`:\n` +
      `\`stripInternal\` quita la declaración que llevan debajo.`,
  );
  process.exit(1);
}

console.log(
  `✓ dist-dts: ${String(files.length)} .d.ts × ${String(RESOLUTIONS.length)} resoluciones ` +
    `(${RESOLUTIONS.map((r) => r.name).join(", ")}) — sin errores, con skipLibCheck:false y types:[].`,
);
process.exit(0);
