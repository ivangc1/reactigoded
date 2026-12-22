/**
 * install-scripts.test.ts — `allowScripts` aprueba exactamente los scripts de
 * instalación que hacen falta, cada uno con su versión.
 *
 * npm 11.21 (el que trae Node 24.24.0, el suelo y el Node de CI) no ejecuta el
 * script de instalación de una dependencia que `allowScripts` no apruebe, y
 * avisa en cada `npm ci`. La aprobación va por versión exacta
 * (`esbuild@0.28.2`), así que subir esbuild sin volver a aprobarlo deja a CI sin
 * su postinstall y con el aviso de vuelta. Este test lo caza antes, leyendo
 * solo package.json y el lockfile (sin red y sin node_modules).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

interface Entrada {
  version?: string;
  hasInstallScript?: boolean;
  optional?: boolean;
  os?: string[];
}
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
  devDependencies: Record<string, string>;
  allowScripts?: Record<string, boolean>;
};
const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as {
  packages: Record<string, Entrada>;
};

/** Donde se instala el repo: los runners de CI (ubuntu y windows) y la máquina del dueño. */
const PLATAFORMAS = ["linux", "win32"];

/** ¿Admite la lista `os` de npm esta plataforma? (lista blanca, o negra con `!`). */
function admite(os: string[] | undefined, plataforma: string): boolean {
  if (!os || os.length === 0) return true;
  if (os.includes(`!${plataforma}`)) return false;
  const blanca = os.filter((o) => !o.startsWith("!"));
  return blanca.length === 0 || blanca.includes(plataforma);
}

/** Paquetes del lockfile con script de instalación, como `nombre@versión`. */
const conScript = Object.entries(lock.packages)
  .filter(([ruta, e]) => ruta !== "" && e.hasInstallScript === true)
  .map(([ruta, e]) => ({
    id: `${ruta.slice(ruta.lastIndexOf("node_modules/") + "node_modules/".length)}@${String(e.version)}`,
    os: e.os,
    optional: e.optional === true,
  }));

const aprobados = Object.entries(pkg.allowScripts ?? {})
  .filter(([, permitido]) => permitido)
  .map(([id]) => id)
  .sort();

describe("allowScripts (scripts de instalación de las dependencias)", () => {
  it("aprueba, con su versión exacta, cada paquete con script que se instala en Linux o Windows", () => {
    const necesarios = conScript
      .filter((p) => PLATAFORMAS.some((pl) => admite(p.os, pl)))
      .map((p) => p.id)
      .sort();
    expect(aprobados).toEqual(necesarios);
  });

  it("hoy es solo el postinstall de esbuild, en la versión exacta de devDependencies", () => {
    expect(aprobados).toEqual([`esbuild@${String(pkg.devDependencies["esbuild"])}`]);
  });

  it("lo que queda sin aprobar es opcional y de otra plataforma (fsevents, solo macOS)", () => {
    const resto = conScript.filter((p) => !aprobados.includes(p.id));
    for (const p of resto) {
      expect(p.optional, p.id).toBe(true);
      expect(PLATAFORMAS.some((pl) => admite(p.os, pl)), p.id).toBe(false);
    }
  });
});
