#!/usr/bin/env node
// Borra las rutas que recibe, relativas al directorio actual; si una no existe, sigue.
// Hace de `rm -rf` en los scripts de npm, que en Windows se ejecutan con cmd.exe.
import { rm } from "node:fs/promises";
import { resolve } from "node:path";

const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error("clean.mjs: se esperaba al menos un path como argumento.");
  process.exit(2);
}

await Promise.all(
  targets.map((t) =>
    rm(resolve(process.cwd(), t), { recursive: true, force: true }),
  ),
);
