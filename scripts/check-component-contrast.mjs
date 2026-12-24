#!/usr/bin/env node
/**
 * check-component-contrast.mjs — los colores, mirados en las hojas, sin navegador.
 *
 *   1. Cada regla de `components.css` y de `utilities.css` que pone a la vez texto y fondo llega a 4,5:1 en los
 *      dos temas, sin color y con el de cada `ig-tone-*`. Si no sabe leer uno de los dos, falla.
 *   2. Los dos tonos de cada color son el mismo color: el matiz cambia 10° como mucho, la claridad es 0,32 en
 *      `-lux` y 0,84 en `-nox` (±0,04), y entre las dos suman 1,16 (±0,08).
 *   3. Los colores se distinguen entre sí: ΔE (OKLab) de 0,07 o más, y por debajo de 0,10 avisa. Las excepciones
 *      están en `perceptual-allowlist.json`, con la medida que se aceptó: si una baja de ahí más de un 5 %, falla.
 *      `--print-perceptual-table` los enseña todos y sale.
 *   4. Los dos tonos del anillo de foco tienen 9:1 entre sí, que es lo que da 3:1 sobre cualquier fondo.
 *
 * El texto de un elemento sobre el fondo de otro no se ve desde aquí: lo miden axe en cada historia y
 * `src/styles/contrast.trusted.test.tsx`.
 *
 *   npm run test:contrast
 *
 * En `verify:unit` y en `verify.yml`. Sale con 1 si algo no se cumple.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import postcss from "postcss";
import { parse, formatHex, oklch, oklab, wcagContrast } from "culori";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");

const TOKENS_FILE = resolve(repoRoot, "src/styles/igoded-tokens.css");
const ALLOWLIST_FILE = resolve(__dirname, "perceptual-allowlist.json");

const CARDINALS = [
  "vitreus",
  "axis",
  "cinis",
  "rutilus",
  "laurus",
  "malum",
  "kobalium",
];

// Los que tienen un papel, que se ven uno al lado de otro. `cinis` es el color del texto.
const UI_CARDINALS = CARDINALS.filter((c) => c !== "cinis");

/** Las hojas con clases, una detrás de otra. */
const classesCss = ["components", "utilities"]
  .map((hoja) => readFileSync(resolve(repoRoot, `src/styles/igoded-${hoja}.css`), "utf8"))
  .join("\n");

const allowlistData = JSON.parse(readFileSync(ALLOWLIST_FILE, "utf8"));

const printTable = process.argv.includes("--print-perceptual-table");

function pairKey(a, b) {
  return [a, b].sort().join("-");
}

// ─── Las variables ───
//
// Cada tema, con las suyas por delante de las de `:root`. Se sigue cada `var()` hasta un hexadecimal o un
// `color-mix()`, que se calcula.

/** `layer`: `"root"`, `"light"` o `"dark"`. */
function readTokenLayer(css, layer) {
  const map = new Map();
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    // Los de quien pide más contraste o fuerza los colores los miden las pruebas del navegador.
    if (/prefers-contrast|forced-colors/.test(rule.parent?.params ?? "")) return;
    const sel = rule.selector.replace(/\s+/g, " ").trim();
    let match = false;
    if (layer === "root" && (sel === ":root" || sel === ":root, [data-theme]")) match = true;
    if (layer === "light" && sel === '[data-theme="light"]') match = true;
    if (layer === "dark" && sel === '[data-theme="dark"]') match = true;
    if (!match) return;
    rule.walkDecls((decl) => {
      if (!decl.prop.startsWith("--ig-")) return;
      const name = decl.prop.slice(2);
      map.set(name, decl.value.trim());
    });
  });
  return map;
}

function buildResolver(...layers) {
  const merged = new Map(layers.flatMap((layer) => [...layer]));

  /** Si no lee ninguna que no esté: para el navegador, esa se queda sin valor, y vale la alternativa. */
  const holds = (name) =>
    merged.has(name) && [...merged.get(name).matchAll(/var\(\s*--([\w-]+)\s*\)/g)].every(([, ref]) => holds(ref));

  /** Un valor, con los de todas las variables a las que lleva. */
  const behind = (value) =>
    [value, ...[...value.matchAll(/var\(\s*--([\w-]+)/g)].map(([, ref]) => behind(merged.get(ref) ?? ""))].join(" ");

  function resolve(value, depth = 0) {
    if (depth > 10) return null;
    const trimmed = value.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
    // `color-mix(in <espacio>, <color> <%>, <color> <%>)`
    const mixMatch = trimmed.match(/^color-mix\(\s*in\s+([a-z]+)\s*,\s*(.+?)\s*\)$/i);
    if (mixMatch) {
      const space = mixMatch[1];
      const args = splitMixArgs(mixMatch[2]);
      if (args.length !== 2) return null;
      const [a, b] = args.map(parseMixComponent);
      if (!a || !b) return null;
      const ca = resolve(a.color, depth + 1);
      const cb = resolve(b.color, depth + 1);
      if (!ca || !cb) return null;
      return mixColors(space, ca, a.percent, cb, b.percent);
    }
    const varMatch = trimmed.match(/^var\(\s*--([\w-]+)\s*(?:,\s*(.+))?\)$/);
    if (varMatch) {
      const ref = varMatch[1];
      if (holds(ref)) return resolve(merged.get(ref), depth + 1);
      if (varMatch[2]) return resolve(varMatch[2], depth + 1);
      return null;
    }
    if (trimmed === "white") return "#ffffff";
    if (trimmed === "black") return "#000000";
    return null;
  }

  return { resolve, behind, merged };
}

/** Corta por las comas de fuera, y no por las de un `var()` o un `color-mix()` de dentro. */
function splitMixArgs(str, separator = ",") {
  const out = [];
  let depth = 0;
  let buf = "";
  for (const ch of str) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === separator && depth === 0) {
      out.push(buf.trim());
      buf = "";
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

/** `<color>` o `<color> 40%`. */
function parseMixComponent(s) {
  const m = s.match(/^(.+?)(?:\s+(\d+(?:\.\d+)?)%)?$/);
  if (!m) return null;
  return { color: m[1].trim(), percent: m[2] ? Number(m[2]) / 100 : null };
}

function mixColors(space, hexA, pA, hexB, pB) {
  const a = parse(hexA);
  const b = parse(hexB);
  if (!a || !b) return null;
  // Sin porcentajes, mitad y mitad; con uno solo, el otro es lo que falta.
  let weightA = pA;
  let weightB = pB;
  if (weightA == null && weightB == null) {
    weightA = 0.5;
    weightB = 0.5;
  } else if (weightA == null) {
    weightA = 1 - weightB;
  } else if (weightB == null) {
    weightB = 1 - weightA;
  }
  if (space === "oklch") {
    const la = oklch(a);
    const lb = oklch(b);
    if (!la || !lb) return null;
    // El matiz es un círculo: de 350° a 10° se va por 0°, no por 180°.
    const ha = la.h ?? 0;
    const hb = lb.h ?? 0;
    let dh = hb - ha;
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
    const hMixed = (ha + dh * weightB + 360) % 360;
    const out = {
      mode: "oklch",
      l: la.l * weightA + lb.l * weightB,
      c: (la.c ?? 0) * weightA + (lb.c ?? 0) * weightB,
      h: hMixed,
    };
    return formatHex(out);
  }
  const out = {
    mode: "rgb",
    r: a.r * weightA + b.r * weightB,
    g: a.g * weightA + b.g * weightB,
    b: a.b * weightA + b.b * weightB,
  };
  return formatHex(out);
}

function themeResolver(themeKey) {
  const css = readFileSync(TOKENS_FILE, "utf8");
  return buildResolver(readTokenLayer(css, "root"), readTokenLayer(css, themeKey));
}

function buildThemeMap(themeKey) {
  const { resolve, merged } = themeResolver(themeKey);
  const out = new Map();
  for (const [k, v] of merged) {
    const hex = resolve(v);
    if (hex) out.set(k, hex);
  }
  return out;
}

// ─── 1. Texto y fondo de una misma regla ──
//
// Un texto sobre el fondo de otro elemento no se ve desde aquí: lo miden las stories con axe y
// `src/styles/contrast.trusted.test.tsx`, ya en el navegador.

/** El color de un componente: ninguno, o lo que ponen las dos variables de cada `ig-tone-*`. */
const TONES = new Map([["sin color", new Map()]]);
for (const rule of postcss.parse(readFileSync(TOKENS_FILE, "utf8")).nodes) {
  if (rule.type !== "rule" || !/^\.ig-tone-(?!neutral)/.test(rule.selector)) continue;
  TONES.set(rule.selector, new Map(rule.nodes.map(({ prop, value }) => [prop.slice(2), value])));
}

/** Lo que por sí solo no es un color: deja ver el de detrás, o es el del texto de fuera. Lo mide axe, donde caiga. */
const DEPENDS = /\b(?:none|transparent|inherit|currentColor)\b/;
/** Los suyos los ponen `.ig-tabs` y `.ig-tabs-pills`: los mide axe en sus historias. */
const FROM_ANOTHER_RULE = [".ig-tabs-trigger-active"];

let pairs = 0;

function findContrastViolations(themeName) {
  const css = readFileSync(TOKENS_FILE, "utf8");
  const theme = [readTokenLayer(css, "root"), readTokenLayer(css, themeName)];
  const errors = [];
  postcss.parse(classesCss).walkRules((rule) => {
    // Lo deshabilitado no tiene mínimo (WCAG 1.4.3). El suyo, 3:1, lo mide
    // `src/styles/contrast.trusted.test.tsx`, ya con la opacidad.
    if (/:disabled\b|\[disabled\]|\[aria-disabled="true"\]/.test(rule.selector)) {
      return;
    }
    // Con los colores forzados son los del sistema: los pone cada persona.
    if (/forced-colors/.test(rule.parent?.params ?? "")) return;
    const own = new Map();
    let text = null;
    let background = null;
    rule.walkDecls(({ prop, value }) => {
      if (prop.startsWith("--")) own.set(prop.slice(2), value);
      else if (prop === "color") text = value;
      else if (prop === "background-color" || prop === "background") background = value;
    });
    if (!text || !background) return;
    for (const [name, tone] of TONES) {
      // La misma pareja con cualquier color: con una basta.
      if (name !== "sin color" && !/--ig-(?:text-on-)?tone\b/.test(rule.toString())) break;
      const { resolve, behind } = buildResolver(...theme, tone, own);
      const bg = resolve(background);
      const fg = resolve(text);
      if (!bg || !fg) {
        if (!DEPENDS.test(`${behind(text)} ${behind(background)}`) && !FROM_ANOTHER_RULE.includes(rule.selector)) {
          errors.push(`${rule.selector} [${themeName}, ${name}]: no sé leer ${text} sobre ${background}`);
        }
        continue;
      }
      pairs++;
      const ratio = wcagContrast(parse(bg), parse(fg));
      if (ratio < 4.5) {
        errors.push(`${rule.selector} [${themeName}, ${name}]: ${fg} sobre ${bg} = ${ratio.toFixed(2)} (< 4.5)`);
      }
    }
  });
  return errors;
}

// ─── 2. Los dos tonos de cada color ───

/** Los grados entre dos matices, por el camino corto. */
function hueDelta(a, b) {
  const ha = a.h ?? 0;
  const hb = b.h ?? 0;
  let d = Math.abs(ha - hb) % 360;
  if (d > 180) d = 360 - d;
  return d;
}

function checkPaletteGeometry(lightMap, darkMap) {
  const errors = [];
  for (const c of CARDINALS) {
    const luxHex = lightMap.get(`ig-${c}-lux`) ?? darkMap.get(`ig-${c}-lux`);
    const noxHex = lightMap.get(`ig-${c}-nox`) ?? darkMap.get(`ig-${c}-nox`);
    if (!luxHex || !noxHex) {
      errors.push(`${c}: no se encuentran sus dos tonos`);
      continue;
    }
    const lux = oklch(parse(luxHex));
    const nox = oklch(parse(noxHex));
    if (!lux || !nox) {
      errors.push(`${c}: uno de sus dos tonos no es un color`);
      continue;
    }
    const dH = hueDelta(lux, nox);
    if (dH > 10) {
      errors.push(`${c}: el matiz cambia ${dH.toFixed(1)}° de un tono al otro (máximo, 10°)`);
    }
    if (Math.abs(lux.l - 0.32) > 0.04) {
      errors.push(`${c}: la claridad de -lux es ${lux.l.toFixed(3)}, fuera de 0.32±0.04`);
    }
    if (Math.abs(nox.l - 0.84) > 0.04) {
      errors.push(`${c}: la claridad de -nox es ${nox.l.toFixed(3)}, fuera de 0.84±0.04`);
    }
    const sum = lux.l + nox.l;
    if (Math.abs(sum - 1.16) > 0.08) {
      errors.push(`${c}: las dos claridades suman ${sum.toFixed(3)}, fuera de 1.16±0.08`);
    }
  }
  return errors;
}

// ─── 3. Que un color no se confunda con otro ───

function computeDeltaE(hexA, hexB) {
  const oa = oklab(parse(hexA));
  const ob = oklab(parse(hexB));
  if (!oa || !ob) return null;
  return Math.sqrt(
    (oa.l - ob.l) ** 2 + (oa.a - ob.a) ** 2 + (oa.b - ob.b) ** 2,
  );
}

function checkPerceptualSeparation(lightMap, darkMap) {
  const errors = [];
  const warnings = [];
  const tableRows = [];
  for (const [theme, map] of [
    ["light", lightMap],
    ["dark", darkMap],
  ]) {
    for (let i = 0; i < UI_CARDINALS.length; i++) {
      for (let j = i + 1; j < UI_CARDINALS.length; j++) {
        const a = UI_CARDINALS[i];
        const b = UI_CARDINALS[j];
        const hexA = map.get(`ig-${a}`);
        const hexB = map.get(`ig-${b}`);
        if (!hexA || !hexB) continue;
        const dE = computeDeltaE(hexA, hexB);
        if (dE == null) continue;
        const key = pairKey(a, b);
        const allowed = allowlistData.allowlist.find(
          (e) => e.pair === key && e.theme === theme,
        );

        if (printTable) {
          tableRows.push({
            theme,
            pair: key,
            dE,
            allowed: !!allowed,
            ref: allowed ? allowed.deltaE_at_decision : null,
          });
          continue;
        }

        if (dE >= allowlistData.warn_threshold) continue;
        const measured = `${theme} ${key}: ΔE ${dE.toFixed(4)}`;
        if (allowed && dE < allowed.deltaE_at_decision * allowlistData.drift_tolerance) {
          const percent = ((1 - allowlistData.drift_tolerance) * 100).toFixed(0);
          errors.push(
            `${measured}, más de un ${percent} % por debajo de lo que se aceptó (${allowed.deltaE_at_decision}, el ${allowed.decision_date})`,
          );
        } else if (dE < allowlistData.error_threshold && !allowed) {
          errors.push(
            `${measured}, por debajo de ${allowlistData.error_threshold}, y no está en perceptual-allowlist.json`,
          );
        } else {
          warnings.push(allowed ? `${measured} (aceptado: ${allowed.deltaE_at_decision})` : measured);
        }
      }
    }
  }
  return { errors, warnings, tableRows };
}

// ─── 4. El anillo de foco (WCAG 1.4.11) ───
//
// Un anillo puede caer sobre cualquier color: la página, una tarjeta, un chip
// o una sección rellena de un color. Con dos tonos opacos y ≥ 9:1 entre
// ellos, sobre CUALQUIER fondo uno de los dos llega a 3:1 (√9; técnica C40 de
// WCAG). Se exige al token y a los anillos que las reglas `:focus` de
// los componentes declaran por su cuenta, y se informa de cuánto da en la peor
// superficie del DS.

const RING_SURFACES = [
  ...["base", "surface", "sunken", "elevated", "muted"].map((name) => `ig-bg-${name}`),
  ...CARDINALS.map((c) => `ig-${c}`),
];

function checkFocusRings(themeName, themeMap) {
  const { resolve, merged } = themeResolver(themeName);
  const rings = new Map([["--ig-focus-ring", "var(--ig-focus-ring)"]]);
  postcss.parse(classesCss).walkDecls(/^(box-shadow|--ig-ring)$/, (decl) => {
    const selector = decl.parent.selector ?? "";
    // `:not(:focus-visible)` es justo donde no hay anillo.
    if (!selector.replace(/:not\([^)]*\)/g, "").includes(":focus") || decl.value === "none") return;
    // Las clases sueltas ponen su anillo en `--ig-ring`; la regla que lo junta con la sombra no añade otro.
    if (decl.value.startsWith("var(--ig-ring,")) return;
    rings.set(selector, decl.value);
  });

  const expand = (value) => {
    const ref = value.match(/^var\(\s*--([\w-]+)\s*(?:,\s*(.+))?\)$/);
    return ref ? expand(merged.get(ref[1]) ?? ref[2] ?? "") : value;
  };
  const errors = [];
  let worst = { ratio: Infinity };
  for (const [name, declared] of rings) {
    const value = expand(declared);
    // El color es lo último de cada capa: `0 0 0 2px <color>`.
    const tones = splitMixArgs(value).map((layer) => {
      const color = parse(resolve(splitMixArgs(layer.replace(/\s+/g, " "), " ").at(-1)) ?? "");
      return color && (color.alpha ?? 1) === 1 ? color : null;
    });
    if (tones.length === 0 || tones.includes(null)) {
      errors.push(`${name} [${themeName}]: un tono del anillo de foco no es opaco (${value})`);
      continue;
    }
    const between = Math.max(...tones.map((tone) => wcagContrast(tones[0], tone)));
    if (between < 9) {
      errors.push(`${name} [${themeName}]: ${between.toFixed(2)}:1 entre los dos tonos del anillo de foco (mínimo, 9:1)`);
    }
    for (const surface of RING_SURFACES) {
      const under = parse(themeMap.get(surface));
      const ratio = Math.max(...tones.map((tone) => wcagContrast(tone, under)));
      if (ratio < worst.ratio) worst = { ratio, surface };
    }
  }
  return { errors, worst };
}

const lightMap = buildThemeMap("light");
const darkMap = buildThemeMap("dark");

if (printTable) {
  const { tableRows } = checkPerceptualSeparation(lightMap, darkMap);
  console.log(
    `# Cuánto se distinguen los colores (ΔE OKLab): ${UI_CARDINALS.length} colores, ${tableRows.length} pares en los dos temas\n`,
  );
  for (const theme of ["light", "dark"]) {
    console.log(`## ${theme}`);
    console.log("| Par | ΔE | Estado |");
    console.log("|-----|-------|--------|");
    const rows = tableRows.filter((r) => r.theme === theme).sort(
      (a, b) => a.dE - b.dE,
    );
    for (const r of rows) {
      const tag = r.allowed
        ? `aceptado (${r.ref})`
        : r.dE < allowlistData.warn_threshold
          ? "se parecen"
          : "bien";
      console.log(`| ${r.pair} | ${r.dE.toFixed(4)} | ${tag} |`);
    }
    console.log("");
  }
  process.exit(0);
}

const perceptual = checkPerceptualSeparation(lightMap, darkMap);
const lightRings = checkFocusRings("light", lightMap);
const darkRings = checkFocusRings("dark", darkMap);

const errors = [
  ...findContrastViolations("light"),
  ...findContrastViolations("dark"),
  ...checkPaletteGeometry(lightMap, darkMap),
  ...perceptual.errors,
  ...lightRings.errors,
  ...darkRings.errors,
];

if (perceptual.warnings.length) {
  console.warn("⚠ Colores que se parecen:\n");
  for (const w of perceptual.warnings) console.warn("  - " + w);
  console.warn(
    `\n  Su ΔE no llega a ${allowlistData.warn_threshold}. No es un fallo: que ninguna pantalla los distinga solo por el color.\n`,
  );
}

if (errors.length) {
  console.error("✗ Hay colores que no cumplen:\n");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(
  `✓ Texto y fondo a 4,5:1 o más en las ${pairs} parejas de los dos temas, los ${CARDINALS.length} colores con sus dos tonos a juego y los ${UI_CARDINALS.length} de fondo, distintos entre sí (${allowlistData.allowlist.length} parecidos aceptados).`,
);
for (const [theme, { worst }] of [["light", lightRings], ["dark", darkRings]]) {
  console.log(`✓ Anillo de foco en ${theme}: ${worst.ratio.toFixed(2)}:1 en el peor fondo (--${worst.surface}).`);
}
