/**
 * gates.test.ts — cada control de `scripts/` falla cuando tiene que fallar.
 *
 * Uno que no mira lo que dice está siempre en verde, y no se nota. Aquí se le planta un fallo de los suyos, en una
 * copia del repositorio. Los que leen `dist/` no están: estas pruebas corren antes del build.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "../..");
// Dentro de `node_modules`, para que los scripts encuentren sus dependencias. Ni git, ni el lint, ni vitest miran ahí.
const cache = join(root, "node_modules/.cache");
let copia = "";

beforeAll(() => {
  mkdirSync(cache, { recursive: true });
  copia = mkdtempSync(join(cache, "gates-"));
  for (const parte of ["package.json", "README.md", "tsconfig.json", "tsconfig.build.json", ".github", ".storybook", "docs", "scripts", "src"]) {
    cpSync(join(root, parte), join(copia, parte), { recursive: true });
  }
});

afterAll(() => {
  rmSync(copia, { recursive: true, force: true });
});

const lanza = (control: string) =>
  spawnSync(process.execPath, [`scripts/${control}.mjs`, "--strict"], { cwd: copia, encoding: "utf8" });

const HOJA = "src/styles/igoded-components.css";
const TOKENS = "src/styles/igoded-tokens.css";
const CI = ".github/workflows/verify.yml";
const PAGINACION = "src/components/Pagination/Pagination.tsx";
const SPINNER = "src/components/Spinner/Spinner.tsx";

/** El control, qué se le planta, en qué fichero, cómo y qué tiene que decir. */
const FALLOS: [control: string, que: string, fichero: string, cambia: (texto: string) => string, dice: RegExp][] = [
  ["check-component-contrast", "un texto que no se lee", HOJA, (s) => `${s}.ig-tooltip { color: #888888; background: #999999 }`, /\.ig-tooltip .*< 4\.5/],
  ["check-component-contrast", "un color que no sabe leer", HOJA, (s) => `${s}.ig-tooltip { color: oklch(90% 0 0); background: oklch(95% 0 0) }`, /\.ig-tooltip .*no sé leer/],
  ["check-hex-drift", "un tono de antes, copiado a mano", "README.md", (s) => `${s}\n#3ae2f0\n`, /README\.md:\d+ → #3ae2f0/],
  ["check-hex-drift", "la paleta escrita de otra forma", TOKENS, (s) => s.replace(/(--ig-axis-lux:) #\w+/, "$1 oklch(30% 0.1 300)"), /No sé leer --ig-axis-lux/],
  ["check-ci-covers-verify", "un paso que ya no está", CI, (s) => s.replace("run: npm run test:trusted", "run: npm --version"), /vitest run --project trusted/],
  ["check-ci-covers-verify", "un paso que se puede saltar", CI, (s) => s.replace("run: npm run lint", "if: github.ref == 'x'\n        run: npm run lint"), /− oxlint/],
  ["check-ci-covers-verify", "un paso que falla sin parar nada", CI, (s) => s.replace("run: npm run lint", "continue-on-error: true\n        run: npm run lint"), /− oxlint/],
  ["check-css-scope-leaks", "la misma clase en dos partes", PAGINACION, (s) => s.replaceAll(/ig-pagination-(?=prev|next)/g, "ig-btn-ghost $&"), /\.ig-btn-ghost emitida en 2 líneas/],
  ["check-emitted-classes", "una clase que no está en la lista", SPINNER, (s) => s.replace('"ig-spinner"', '"ig-spinner ig-nueva"'), /− \.ig-nueva/],
  ["check-emitted-classes", "una clase escrita a trozos", SPINNER, (s) => s.replace('"ig-spinner"', '"ig-" + size'), /"ig-" \+ size/],
];

it.each([...new Set(FALLOS.map(([control]) => control))])("%s pasa con el repositorio como está", (control) => {
  const { status, stdout, stderr } = lanza(control);
  expect(status, stdout + stderr).toBe(0);
});

it.each(FALLOS)("%s ve %s", (control, _que, fichero, cambia, dice) => {
  const ruta = join(copia, fichero);
  const antes = readFileSync(ruta, "utf8");
  const despues = cambia(antes);
  expect(despues).not.toBe(antes);
  writeFileSync(ruta, despues);
  try {
    const { status, stdout, stderr } = lanza(control);
    expect(stdout + stderr).toMatch(dice);
    expect(status).toBe(1);
  } finally {
    writeFileSync(ruta, antes);
  }
});
