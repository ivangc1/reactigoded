#!/usr/bin/env node
/**
 * check-readme-version.mjs — el README dice la versión que se publica, y una
 * estable no se presenta como prerelease (A-DOC-01).
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * El guard anterior vivía inline en `release.yml` y era
 * `grep -qF "$PKG" README.md`: un substring match sobre el fichero entero.
 * Con `PKG=1.0.0` eso matchea dentro de `1.0.0-rc.1`, y también dentro de un
 * rango como `^1.0.0`. O sea que la **estable podría publicarse con el README
 * entero hablando de un release candidate** y el guard daría verde. Y ni
 * siquiera hacía falta que el número apareciera: bastaba con que apareciese
 * como trozo de otro.
 *
 * ─── Qué comprueba ──────────────────────────────────────────────────────
 * 1. **Ubicación estructurada**: la versión vive en un marcador
 *    `<!-- readme-version: X -->`, no en cualquier sitio del texto. Comparar
 *    contra un marcador es comparar contra un dato; buscar un número suelto
 *    en 400 líneas de prosa es adivinar.
 * 2. **Coherencia de prerelease**: si `package.json` NO es prerelease, el
 *    README no puede contener vocabulario de prerelease (`release candidate`,
 *    `@rc`, `prerelease`, `@beta`). Es la mitad que el guard viejo no tenía y
 *    la que de verdad protege el día del 1.0.0.
 * 3. **Estado declarado, en español**. La lista de (2) es inglesa y el README es
 *    español. Medido con `package.json` en `1.0.0`: un README con
 *    `> **Estado**: pre-1.0`, u otro con «**Versión candidata `1.0.0`**
 *    (pre-lanzamiento)» tras el marcador, pasaban con exit 0. Ahora:
 *    a. las dos anclas tienen que existir, sea cual sea la versión: la cita
 *       `> **Estado**: …` y el banner, que es lo primero que hay tras el
 *       marcador de versión y es otra cita (`> …`). Son lo que leen (b) y (c):
 *       sin ellas no habría nada que mirar y el gate pasaría en vacío, y si
 *       pudieran desaparecer durante las rc faltarían justo el día de la
 *       estable;
 *    b. en una estable, la primera palabra del Estado es `estable`;
 *    c. en una estable, ni el Estado ni el banner dicen `pre-1.0`,
 *       `candidata/o`, `pre-lanzamiento`, `preliminar`, `prerelease` o
 *       `release candidate`. Las dos citas se leen enteras, con todos sus
 *       párrafos;
 *    d. en una estable, en TODO el README, las dos expresiones que solo pueden
 *       referirse al propio paquete: `versión candidata` y `pre-lanzamiento`.
 *    `pre-1.0` no se busca en todo el fichero a propósito: el README lo usa, con
 *    razón, para `@floating-ui/react` («Riesgo pre-1.0»), y buscarlo ahí sería
 *    un falso positivo permanente en la estable.
 *
 * ─── Por qué la línea visible y no un marcador oculto de estado ─────────
 * Un `<!-- readme-status: estable -->` sería un SEGUNDO dato que mantener a
 * mano junto a la prosa, y lo que se queda atrás es justo la prosa: el gate
 * obligaría a tocar el marcador y la línea que lee el consumer podría seguir
 * diciendo pre-1.0. Aquí el marcador ES la línea visible, y el vocabulario se
 * mira donde el README habla de sí mismo.
 *
 * ─── Contrato de invocación ─────────────────────────────────────────────
 * • Invoker: `npm run test:readme-version`, encadenado en `verify:unit`, y
 *   como step de `release.yml` antes de publicar.
 * • `--root <dir>` cambia el directorio con `package.json` y `README.md` (por
 *   defecto, la raíz del repo): para ensayos sobre otro árbol.
 * • Fallback: ERROR (exit 1). No necesita `dist/`.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve, join } from "node:path";

/** SemVer: prerelease si hay un `-` ANTES de la metadata de build (`+…`). */
export function esPrerelease(version) {
  return String(version).split("+")[0].includes("-");
}

const VOCABULARIO_INGLES = [/release candidate/i, /\brc\.\d/i, /@rc\b/, /prerelease/i, /@beta\b/];

/** Donde el README habla de su propio estado (la cita del Estado y el banner de instalación). */
const VOCABULARIO_AUTODESCRIPCION = [
  /pre-?1\.0\b/i,
  /candidat[oa]s?\b/i,
  /pre-?lanzamiento/i,
  /preliminar/i,
  /pre-?release/i,
  /release candidate/i,
];

/** En todo el README: solo lo que no puede referirse a otra cosa que al paquete. */
const VOCABULARIO_ESPANOL_GLOBAL = [/versi[oó]n candidata/i, /pre-?lanzamiento/i];

const MARCADOR = /<!--\s*readme-version:\s*([^\s>]+)\s*-->/;

/**
 * La cita que empieza en `inicio`, unida en un solo texto; `""` si ahí no
 * empieza una. Se lee ENTERA, hasta la primera línea en blanco: una `>` suelta
 * solo separa párrafos de la misma cita, y una línea sin `>` pegada a ella
 * sigue siendo cita en Markdown.
 */
function citaDesde(lineas, inicio) {
  if (!/^\s*>/.test(lineas[inicio] ?? "")) return "";
  const cita = [];
  for (let i = inicio; (lineas[i] ?? "").trim() !== ""; i++) cita.push(lineas[i].replace(/^\s*>\s?/, ""));
  return cita.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * La cita del Estado: `{ valor, texto }`, con `valor` lo que sigue a
 * `**Estado**:` y `texto` la cita entera, o `null` si no existe.
 */
export function leerEstado(readme) {
  const lineas = readme.split(/\r?\n/);
  const i = lineas.findIndex((l) => /^\s*>\s*\*\*Estado\*\*\s*:/.test(l));
  if (i < 0) return null;
  const texto = citaDesde(lineas, i);
  const valor = texto.replace(/^\*\*Estado\*\*\s*:\s*/, "");
  return { valor, texto };
}

/**
 * El banner: la cita que es lo PRIMERO que hay tras el marcador de versión, sin
 * contar líneas en blanco; `""` si no hay marcador o lo primero es otra cosa
 * (también si es texto en la propia línea del marcador).
 */
export function leerBanner(readme) {
  const m = MARCADOR.exec(readme);
  if (!m) return "";
  const lineas = readme.slice(m.index + m[0].length).split(/\r?\n/);
  return citaDesde(lineas, lineas.findIndex((l) => l.trim() !== ""));
}

const coincidencias = (patrones, textos) => [
  ...new Set(patrones.flatMap((re) => textos.map((t) => re.exec(t)?.[0]).filter((m) => m !== undefined))),
];

/** La comprobación entera, pura: devuelve los errores (vacío = pasa). */
export function comprobarReadme({ version, readme }) {
  const errores = [];
  const estable = !esPrerelease(version);

  // (1) Marcador estructurado.
  const marcador = MARCADOR.exec(readme);
  if (!marcador) {
    errores.push(
      `falta el marcador \`<!-- readme-version: ${version} -->\` en README.md.\n` +
        `    Es el ancla del gate: sin él solo se puede buscar el número suelto por el texto,\n` +
        `    que es justo lo que fallaba (A-DOC-01).`,
    );
  } else if (marcador[1] !== version) {
    errores.push(
      `el marcador del README dice \`${String(marcador[1])}\` y package.json dice \`${version}\`.\n` +
        `    Actualiza la sección de Instalación en el mismo commit del bump.`,
    );
  }

  // (2) Vocabulario de prerelease (inglés) en una estable.
  if (estable) {
    const encontrados = coincidencias(VOCABULARIO_INGLES, [readme]);
    if (encontrados.length > 0) {
      errores.push(
        `\`${version}\` no es prerelease, pero el README todavía habla como si lo fuera: ` +
          `${encontrados.map((s) => `«${s}»`).join(", ")}.\n` +
          `    Un consumer que llega al README de la estable no debe leer instrucciones de rc.`,
      );
    }
  }

  // (3) Estado declarado: las dos anclas, y lo que dicen en una estable.
  const banner = leerBanner(readme);
  if (marcador && banner === "") {
    errores.push(
      "lo primero tras el marcador `<!-- readme-version: … -->` no es el banner: tiene que ser una\n" +
        "    cita (`> …`) con texto. Es donde el gate lee cómo se presenta la versión: con otra cosa ahí\n" +
        "    no comprobaría nada, y una estable podría seguir llamándose candidata.",
    );
  }
  const estado = leerEstado(readme);
  if (!estado) {
    errores.push(
      "falta la línea de estado `> **Estado**: …` en README.md.\n" +
        "    Es el ancla de la comprobación de estado: sin ella, una estable podría seguir\n" +
        "    presentándose como prerelease en el texto que lee el consumer.",
    );
  } else if (estable) {
    const primera = (estado.valor.split(/[\s—–(),;:]/)[0] ?? "").replace(/[*_`]/g, "");
    if (!/^estable$/i.test(primera)) {
      errores.push(
        `\`${version}\` es estable, pero el README declara \`**Estado**: ${primera || "(vacío)"}\`.\n` +
          "    La línea de estado de una estable empieza por `estable`, p.ej.\n" +
          "    `> **Estado**: estable (1.x, SemVer) — …`.",
      );
    }
  }
  if (estable) {
    const propias = coincidencias(VOCABULARIO_AUTODESCRIPCION, [estado?.texto ?? "", banner]);
    const globales = coincidencias(VOCABULARIO_ESPANOL_GLOBAL, [readme]);
    const todas = [...new Set([...propias, ...globales])];
    if (todas.length > 0) {
      errores.push(
        `\`${version}\` es estable, pero el README se presenta como prerelease en español: ` +
          `${todas.map((s) => `«${s}»`).join(", ")}.\n` +
          "    Se busca en la línea de estado, en el banner que sigue al marcador de versión y,\n" +
          "    para «versión candidata» y «pre-lanzamiento», en todo el README.",
      );
    }
  }

  return errores;
}

// ─── CLI ────────────────────────────────────────────────────────────────

function main(argv) {
  const i = argv.indexOf("--root");
  const root =
    i >= 0 && argv[i + 1] !== undefined
      ? resolve(argv[i + 1])
      : resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const version = String(pkg.version);
  const errores = comprobarReadme({ version, readme });

  if (errores.length > 0) {
    console.error(`\n✖ readme-version: ${String(errores.length)} problema(s):\n`);
    for (const e of errores) console.error(`  − ${e}\n`);
    return 1;
  }
  console.log(
    `✓ readme-version: el README declara \`${version}\`` +
      (esPrerelease(version)
        ? " (prerelease)."
        : " y no contiene vocabulario de prerelease (inglés ni español)."),
  );
  return 0;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) process.exit(main(process.argv.slice(2)));
