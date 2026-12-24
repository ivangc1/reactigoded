#!/usr/bin/env node
/**
 * check-hex-drift.mjs — colores escritos a mano que se han quedado viejos.
 *
 * Cuando cambia un tono de la paleta, lo que lo copió con su `#rrggbb` (una story, un SVG, la
 * documentación) sigue con el de antes. Los dos se parecen tanto que nadie lo ve.
 *
 * Lee los tonos de `igoded-tokens.css` (`--ig-{color}-{lux|nox}`) y busca `#rrggbb` en
 * `src/components`, `src/stories`, `.storybook`, `docs` y el README. El que no es un tono y se
 * parece mucho a uno es, casi seguro, el de antes; el que no se parece a ninguno no es de la
 * paleta. Los que se quedan a propósito están en `hex-drift-allowlist.json`, con su razón.
 *
 *   node scripts/check-hex-drift.mjs           # avisa
 *   node scripts/check-hex-drift.mjs --strict  # sale con 1 si hay alguno
 *   node scripts/check-hex-drift.mjs --json    # en JSON
 *
 * `npm run test:hex-drift` (con `--strict`), en `verify:unit` y en `verify.yml`.
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join, relative, sep } from "node:path";
import { parse, oklab } from "culori";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const TOKENS_CSS = resolve(repoRoot, "src/styles/igoded-tokens.css");
const ALLOWLIST_FILE = resolve(__dirname, "hex-drift-allowlist.json");

const args = process.argv.slice(2);
const STRICT = args.includes("--strict");
const JSON_OUT = args.includes("--json");

// Distancia OKLab por debajo de la cual dos colores casi no se distinguen.
const DRIFT_DELTA_E = 0.05;

// ─── Allowlist ─────────────────────────────────────────────────
let allowlistEntries = [];
try {
  const raw = readFileSync(ALLOWLIST_FILE, "utf8");
  allowlistEntries = JSON.parse(raw).entries ?? [];
} catch {
  // opcional
}
const allowlistSet = new Set(
  allowlistEntries.map((e) => `${e.hex.toLowerCase()}|${e.file}`),
);

// ─── Paso 1: extraer tokens vigentes desde igoded-tokens.css ─

// Sin comentarios: el ejemplo de cómo poner tu marca también lleva dos.
const tokensCss = readFileSync(TOKENS_CSS, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokenRe = /--ig-([a-z]+)-(lux|nox)\s*:\s*([^;]+);/g;
const tokensByHex = new Map(); // hex (lowercase) → "ig-vitreus-lux"
const tokensList = []; // [{ hex, name, lab }]
let match;
while ((match = tokenRe.exec(tokensCss)) !== null) {
  const [, cardinal, theme, hex] = match;
  const lower = hex.toLowerCase();
  const tokenName = `--ig-${cardinal}-${theme}`;
  tokensByHex.set(lower, tokenName);
  const lab = /^#[0-9a-f]{6}$/.test(lower) ? oklab(parse(lower)) : undefined;
  if (!lab) {
    console.error(`[hex-drift] No sé leer ${tokenName}: ${hex}. Tiene que ser \`#rrggbb\`.`);
    process.exit(1);
  }
  tokensList.push({ hex: lower, name: tokenName, lab });
}
if (tokensList.length === 0) {
  console.error("[hex-drift] No encuentro ningún tono en igoded-tokens.css: no hay con qué comparar.");
  process.exit(1);
}

// ─── Paso 2: walk source files buscando hex literales ──────────

const SOURCE_GLOBS = [
  "src/components",
  "src/stories",
  ".storybook",
  "docs",
];
const ALLOW_EXT = /\.(tsx?|mdx?|html|css|svg)$/;

function walkSourceFiles(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      out.push(...walkSourceFiles(full));
    } else if (ALLOW_EXT.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

const sourceFiles = SOURCE_GLOBS.flatMap((rel) =>
  walkSourceFiles(resolve(repoRoot, rel)),
);
// README.md también
const readme = resolve(repoRoot, "README.md");
if (existsSync(readme)) sourceFiles.push(readme);

// Hex literal regex. Captura `#aabbcc` (6 chars). NO captura `#aabbccdd`
// (8 chars con alpha) ni `#abc` (3 chars short form) — esos rara vez
// son tokens del DS. Si hace falta cubrirlos en el futuro, ampliar.
const HEX_RE = /#([0-9a-fA-F]{6})\b/g;

// ─── Paso 3: cruzar ────────────────────────────────────────────

function deltaE(labA, labB) {
  return Math.sqrt(
    (labA.l - labB.l) ** 2 +
      (labA.a - labB.a) ** 2 +
      (labA.b - labB.b) ** 2,
  );
}

const findings = [];
const allowlisted = [];
let totalHexFound = 0;

for (const file of sourceFiles) {
  const content = readFileSync(file, "utf8");
  const lines = content.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let m;
    HEX_RE.lastIndex = 0;
    while ((m = HEX_RE.exec(line)) !== null) {
      totalHexFound++;
      const hex = "#" + m[1].toLowerCase();
      const relFile = relative(repoRoot, file).split(sep).join("/");
      // Si el hex es un token vigente, OK.
      if (tokensByHex.has(hex)) continue;
      // Si está allowlisted, ignorar.
      if (allowlistSet.has(`${hex}|${relFile}`)) {
        allowlisted.push({ hex, file: relFile, line: i + 1 });
        continue;
      }
      // Calcular ΔE con todos los tokens.
      const lab = oklab(parse(hex));
      if (!lab) continue;
      let nearest = null;
      let nearestDelta = Infinity;
      for (const t of tokensList) {
        const d = deltaE(lab, t.lab);
        if (d < nearestDelta) {
          nearestDelta = d;
          nearest = t;
        }
      }
      if (nearestDelta < DRIFT_DELTA_E && nearest) {
        findings.push({
          hex,
          file: relFile,
          line: i + 1,
          nearestToken: nearest.name,
          nearestHex: nearest.hex,
          deltaE: Number(nearestDelta.toFixed(4)),
        });
      }
      // Si ΔE ≥ DRIFT_DELTA_E, hex no relacionado con la paleta. No reportar.
    }
  }
}

// ─── Paso 4: reportar ──────────────────────────────────────────

if (JSON_OUT) {
  console.log(
    JSON.stringify(
      {
        findings,
        allowlisted,
        tokenCount: tokensList.length,
        totalHexScanned: totalHexFound,
      },
      null,
      2,
    ),
  );
  process.exit(STRICT && findings.length > 0 ? 1 : 0);
}

if (findings.length === 0) {
  console.log(
    `[hex-drift] OK — ${String(totalHexFound)} hex encontrados, ${String(tokensList.length)} tokens vigentes; ${String(allowlisted.length)} allowlisted; ningún drift detectado.`,
  );
  process.exit(0);
}

console.log(
  `[hex-drift] ${String(findings.length)} drift(s) posible(s) detectado(s) (ΔE OKLab < ${String(DRIFT_DELTA_E)}):`,
);
console.log("");
for (const f of findings) {
  console.log(
    `  - ${f.file}:${String(f.line)} → ${f.hex}`,
  );
  console.log(
    `    Token cercano \`${f.nearestToken}\` = ${f.nearestHex} (ΔE=${String(f.deltaE)}, drift muy probable)`,
  );
  console.log(
    `    Hint: sustituir por \`var(${f.nearestToken})\` o el hex actual ${f.nearestHex}.`,
  );
}
console.log("");
console.log(
  STRICT
    ? "Saliendo con error (--strict). Sustituir hex stale por var() del token, o añadir a hex-drift-allowlist.json con justificación."
    : "Modo soft: salir limpio. Pasar --strict para error en CI.",
);
process.exit(STRICT ? 1 : 0);
