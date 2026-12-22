/**
 * readme-version.test.ts — el README no contradice a la versión (A-DOC-01).
 *
 * Fija `scripts/check-readme-version.mjs`, el gate que corre en `verify:unit`
 * y en `release.yml` antes de publicar. Su vocabulario era solo inglés y el
 * README es español; con `package.json` en `1.0.0` pasaban con exit 0 un README
 * con `> **Estado**: pre-1.0` y otro con «Versión candidata … (pre-lanzamiento)».
 * Los dos casos están abajo, junto al que NO debe saltar: el «Riesgo pre-1.0» de
 * `@floating-ui/react`.
 */
import { describe, it, expect } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  comprobarReadme,
  esPrerelease,
  leerBanner,
  leerEstado,
} from "../../scripts/check-readme-version.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SCRIPT = join(root, "scripts/check-readme-version.mjs");

/** Sección legítima de una estable: habla de pre-1.0, pero de una dependencia. */
const RIESGO_FUI = [
  "### ⚠ Riesgo pre-1.0 — qué pasa cuando FUI publique 0.28",
  "",
  "`@floating-ui/react` está actualmente en `0.27.x` (pre-1.0). En semver",
  "pre-1.0 el caret `^0.27.0` se comporta distinto.",
].join("\n");

/** README con la estructura del real: Estado, Instalación, marcador, banner. */
function readme(p: { estado?: string; marcador?: string; banner?: string; install?: string; resto?: string }): string {
  return [
    "# reactigoded",
    "",
    "Design system de **igoded**.",
    "",
    p.estado ?? "> **Estado**: estable (`1.x`, SemVer) — la versión publicada vive en\n> [Instalación](#instalación), no aquí (este banner decía `beta.25` con el paquete ya en `beta.26`).",
    "",
    "## Instalación",
    "",
    `<!-- readme-version: ${p.marcador ?? "1.0.0"} -->`,
    "",
    p.banner ?? "> **`1.0.0`** — la API pública está **congelada** (§5.13, protegida por gate).",
    "",
    "```bash",
    p.install ?? "npm install reactigoded react react-dom @floating-ui/react clsx",
    "```",
    "",
    p.resto ?? RIESGO_FUI,
    "",
  ].join("\n");
}

const ESTABLE = readme({});
const RC = readme({
  estado: "> **Estado**: pre-1.0 — la versión publicada vive en\n> [Instalación](#instalación), no aquí.",
  marcador: "1.0.0-rc.4",
  banner: "> **Release candidate `1.0.0-rc.4`** — la API pública está **congelada**",
  install: "npm install reactigoded@rc react react-dom @floating-ui/react clsx",
});

describe("una estable bien escrita pasa", () => {
  it("README estable con «Riesgo pre-1.0» de una dependencia: sin errores", () => {
    expect(comprobarReadme({ version: "1.0.0", readme: ESTABLE })).toEqual([]);
  });

  it("la palabra de estado admite énfasis de markdown", () => {
    const r = readme({ estado: "> **Estado**: **estable** — 1.x, SemVer." });
    expect(comprobarReadme({ version: "1.0.0", readme: r })).toEqual([]);
  });
});

describe("una estable que se presenta como prerelease en español FALLA", () => {
  it("`**Estado**: pre-1.0` con la versión en 1.0.0", () => {
    const r = readme({ estado: "> **Estado**: pre-1.0 — la versión publicada vive en\n> [Instalación](#instalación), no aquí." });
    const errores = comprobarReadme({ version: "1.0.0", readme: r });
    expect(errores.join("\n")).toMatch(/declara `\*\*Estado\*\*: pre-1\.0`/);
    expect(errores.join("\n")).toMatch(/«pre-1\.0»/);
  });

  it("«Versión candidata … (pre-lanzamiento)» tras el marcador", () => {
    const r = readme({ banner: "> **Versión candidata `1.0.0`** (pre-lanzamiento) — la API pública está **congelada**" });
    const errores = comprobarReadme({ version: "1.0.0", readme: r });
    expect(errores).toHaveLength(1);
    expect(errores[0]).toMatch(/«Versión candidata»/);
    expect(errores[0]).toMatch(/«pre-lanzamiento»/);
  });

  it("«versión candidata» en cualquier parte del README también cuenta", () => {
    const r = readme({ resto: `${RIESGO_FUI}\n\nEsta es la versión candidata a estable.` });
    expect(comprobarReadme({ version: "1.0.0", readme: r }).join("\n")).toMatch(/«versión candidata»/);
  });

  it("un estado reescrito sin vocabulario conocido no cuela: la primera palabra tiene que ser «estable»", () => {
    const r = readme({ estado: "> **Estado**: en desarrollo hacia la 1.x." });
    expect(comprobarReadme({ version: "1.0.0", readme: r }).join("\n")).toMatch(/declara `\*\*Estado\*\*: en`/);
  });

  it("el estado partido en varias líneas de la cita se lee entero", () => {
    const r = readme({ estado: "> **Estado**: estable, aunque esta es todavía una versión\n> preliminar del API." });
    expect(comprobarReadme({ version: "1.0.0", readme: r }).join("\n")).toMatch(/«preliminar»/);
  });

  it("sin línea de estado falla, también en prerelease: el ancla no puede desaparecer", () => {
    const sinEstado = readme({ estado: "Un párrafo cualquiera." });
    expect(comprobarReadme({ version: "1.0.0", readme: sinEstado }).join("\n")).toMatch(/falta la línea de estado/);
    expect(comprobarReadme({ version: "1.0.0-rc.4", readme: sinEstado }).join("\n")).toMatch(/falta la línea de estado/);
  });
});

describe("el banner tras el marcador: obligatorio, y se lee entero", () => {
  const LIMPIO = "> **`1.0.0`** — la API pública está **congelada**.";
  const errores = (banner: string, version = "1.0.0"): string =>
    comprobarReadme({ version, readme: readme({ banner, marcador: version }) }).join("\n");

  // Sin una cita ahí no había nada que leer, y un README de la 1.0.0 que se
  // presentaba como «(pre-1.0, candidata)» pasaba con exit 0.
  it.each([
    ["un párrafo suelto", "**`1.0.0`** (pre-1.0, candidata) — la API pública está **congelada**."],
    ["una cita vacía", ">"],
    ["nada: detrás viene el bloque de instalación", ""],
  ])("si no es una cita con texto falla, no se lo salta: %s", (_caso, banner) => {
    expect(errores(banner)).toMatch(/lo primero tras el marcador .* no es el banner/);
  });

  it("también en una prerelease: el ancla no puede desaparecer antes de la estable", () => {
    const sinCita = readme({
      estado: "> **Estado**: pre-1.0 — …",
      marcador: "1.0.0-rc.4",
      banner: "**Release candidate `1.0.0-rc.4`**",
    });
    expect(comprobarReadme({ version: "1.0.0-rc.4", readme: sinCita }).join("\n")).toMatch(/no es el banner/);
  });

  it("texto en la propia línea del marcador no se cuela por delante de la cita", () => {
    const r = ESTABLE.replace("<!-- readme-version: 1.0.0 -->", "$& Versión `1.0.0`, todavía candidata.");
    expect(comprobarReadme({ version: "1.0.0", readme: r }).join("\n")).toMatch(/no es el banner/);
  });

  it.each([
    ["en un segundo párrafo de la cita", `${LIMPIO}\n>\n> Todavía es una candidata.`],
    ["en una línea de la cita sin su `>`", `${LIMPIO}\nTodavía es una candidata.`],
  ])("se lee entero: «candidata» %s", (_caso, banner) => {
    expect(errores(banner)).toMatch(/«candidata»/);
  });
});

describe("lo que ya hacía el gate sigue igual", () => {
  it("una prerelease con README de rc pasa: el vocabulario solo se exige a la estable", () => {
    expect(comprobarReadme({ version: "1.0.0-rc.4", readme: RC })).toEqual([]);
  });

  it("el marcador tiene que coincidir con package.json", () => {
    expect(comprobarReadme({ version: "1.0.1", readme: ESTABLE }).join("\n")).toMatch(
      /el marcador del README dice `1\.0\.0` y package.json dice `1\.0\.1`/,
    );
  });

  it("el vocabulario inglés de una rc sigue saltando en la estable", () => {
    const r = readme({ install: "npm install reactigoded@rc react react-dom" });
    expect(comprobarReadme({ version: "1.0.0", readme: r }).join("\n")).toMatch(/«@rc»/);
  });

  it("SemVer: la metadata de build no convierte una estable en prerelease", () => {
    expect(esPrerelease("1.0.0+build-5")).toBe(false);
    expect(esPrerelease("1.0.0-rc.1+build.5")).toBe(true);
    expect(esPrerelease("1.0.0")).toBe(false);
  });
});

describe("el README real", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string };
  const real = readFileSync(join(root, "README.md"), "utf8");

  it("pasa con la versión de package.json", () => {
    expect(comprobarReadme({ version: pkg.version, readme: real })).toEqual([]);
  });

  it("tiene las dos anclas que lee el gate", () => {
    expect(leerEstado(real)?.valor).toMatch(/\S/);
    expect(leerBanner(real)).toMatch(/\S/);
  });

  it("con SOLO el marcador movido a 1.0.0, el gate caza el estado y el vocabulario", () => {
    // El olvido que este gate existe para cazar: bump de versión y marcador,
    // y el resto del README tal cual.
    const bump = real.replace(/<!--\s*readme-version:\s*[^\s>]+\s*-->/, "<!-- readme-version: 1.0.0 -->");
    const errores = comprobarReadme({ version: "1.0.0", readme: bump });
    if (esPrerelease(pkg.version)) {
      expect(errores.join("\n")).toMatch(/declara `\*\*Estado\*\*:/);
      expect(errores.join("\n")).toMatch(/todavía habla como si lo fuera/);
    } else {
      expect(errores).toEqual([]);
    }
  });
});

describe("CLI", () => {
  function ensayo(version: string, contenido: string) {
    const dir = mkdtempSync(join(tmpdir(), "readme-version-"));
    try {
      writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "x", version }));
      writeFileSync(join(dir, "README.md"), contenido);
      return spawnSync(process.execPath, [SCRIPT, "--root", dir], { encoding: "utf8" });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  it("--root sobre un árbol ajeno: exit 0 en la estable bien escrita, 1 con `**Estado**: pre-1.0`", () => {
    expect(ensayo("1.0.0", ESTABLE).status).toBe(0);
    const mal = ensayo("1.0.0", readme({ estado: "> **Estado**: pre-1.0 — …" }));
    expect(mal.status).toBe(1);
    expect(mal.stderr).toMatch(/readme-version: 2 problema\(s\)/);
  });
});
