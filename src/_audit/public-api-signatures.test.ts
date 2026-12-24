/**
 * public-api-signatures.test.ts — `scripts/check-public-api-signatures.mjs` ve lo que cambia para quien usa el paquete,
 * y nada más.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

const SCRIPT = resolve(import.meta.dirname, "../../scripts/check-public-api-signatures.mjs");

const PAQUETE = {
  "package.json": JSON.stringify({ exports: { ".": { types: "./dist/index.d.ts", default: "./dist/index.js" } } }),
  "dist/index.d.ts": `export { Caja } from "./Caja.js";\nexport * from './Color.js';\n`,
  "dist/Caja.d.ts": [
    "/** Una caja. */",
    "export interface CajaProps {",
    '    separa?: "A  B" | "// A" | undefined;',
    "}",
    "export declare function Caja({ separa }: CajaProps): null;",
    "",
  ].join("\n"),
  "dist/Color.d.ts": `export type Color = "azul" | "rojo";\n`,
};

/** Guarda las firmas del paquete, cambia algo en un fichero y dice qué opina el control. */
function trasCambiar(fichero: keyof typeof PAQUETE, esto: string, porEsto: string) {
  const dir = mkdtempSync(join(tmpdir(), "firmas-"));
  const corre = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, "--root", dir, ...args], { encoding: "utf8" });
  try {
    for (const carpeta of ["dist", "src/_audit"]) mkdirSync(join(dir, carpeta), { recursive: true });
    for (const [nombre, texto] of Object.entries(PAQUETE)) writeFileSync(join(dir, nombre), texto);
    expect(corre("--seed").status).toBe(0);
    expect(PAQUETE[fichero]).toContain(esto);
    writeFileSync(join(dir, fichero), PAQUETE[fichero].replace(esto, porEsto));
    return corre();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

it.each([
  ["un valor", "dist/Caja.d.ts", '"// A"', '"// B"'],
  ["los espacios de un valor", "dist/Caja.d.ts", '"A  B"', '"A B"'],
  ["un fichero exportado con comillas simples", "dist/Color.d.ts", '"rojo"', '"verde"'],
] as const)("ve que cambia %s", (_, fichero, esto, porEsto) => {
  const { status, stderr } = trasCambiar(fichero, esto, porEsto);
  expect(status).toBe(1);
  expect(stderr).toContain(esto);
  expect(stderr).toContain(porEsto);
});

it.each([
  ["un comentario", "dist/Caja.d.ts", "/** Una caja. */", "/** Otra cosa. */\n// Y esto."],
  ["la sangría", "dist/Caja.d.ts", "    separa", "  separa"],
  ["lo que desestructura una función", "dist/Caja.d.ts", "{ separa }", "{ separa = undefined }"],
] as const)("no protesta si cambia %s", (_, fichero, esto, porEsto) => {
  expect(trasCambiar(fichero, esto, porEsto)).toMatchObject({ status: 0, stderr: "" });
});
