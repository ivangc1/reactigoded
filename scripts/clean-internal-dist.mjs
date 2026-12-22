#!/usr/bin/env node
/**
 * Limpia archivos internos de `dist/` que no deben publicarse al
 * tarball. Razón: `tsc -p tsconfig.build.json` con `exclude` deja
 * fuera `src/test-utils/`, `src/stories/`, etc. del SET inicial,
 * pero si esos archivos son alcanzables desde un import del grafo
 * (por ejemplo `src/components/Input/Input.tsx` importa
 * `@/utils/mergeDescribedBy`, que tsconfig.build.json excluye),
 * tsc los emite igualmente porque los necesita resolver.
 *
 * Este script es post-build y elimina:
 *   - dist/test-utils/         (helpers de test, no API pública)
 *   - dist/stories/            (matrix de stories, no API)
 *   - dist/components/Slot/    (barrel interno; su `.d.ts` shippeaba roto — B34-1)
 *   - dist/utils/mergeDescribedBy.*  (helper interno a11y)
 *   - dist/utils/useIsoLayoutEffect.* (helper interno SSR-safe)
 *   - dist/utils/isShortcut.*        (helper interno de teclado)
 *   - dist/utils/useA11yWarnInput.* (helper interno a11y, capa 1.1)
 *   - dist/utils/useLandmarkRegistry.* (helper interno a11y, capa 1.2)
 *   - dist/utils/useTopLevelLandmarkCheck.* (helper interno a11y, capa 1.3)
 *   - dist/_internal-env.*, dist/vite-env.*, dist/cn.d.ts (guardas; hoy
 *     no se emiten — ver la razón de cada una abajo)
 *   - dist/components/floating/primitives/useLayerDismiss.d.ts (primitiva
 *     interna de las capas flotantes)
 *   - dist/utils/*.test.*      (por si alguno se cuela)
 *
 * Lo que sí publicamos de dist/utils/: solo `cn.{js,d.ts,...}` que
 * algunos consumers usan inline (decisión beta.X registrada en
 * docs/DS_AUTOSUFFICIENCY_DEBT.md).
 *
 * ─── Contrato de invocación ─────────────────────────────────────
 * • **Invoker**: encadenado en el script `build` de package.json
 *   (`vite build → tsc -p tsconfig.build.json → tsc-alias →
 *   clean-internal-dist → fix-dts-esm-extensions`). Va DESPUÉS de tsc
 *   porque es tsc quien emite los internos, y ANTES de
 *   fix-dts-esm-extensions para que este resuelva los specifiers contra
 *   los `.d.ts` que de verdad se publican. `npm pack` no construye (no
 *   hay `prepack`); `npm publish` llega aquí vía `prepublishOnly` →
 *   `verify` → `verify:unit` → `build`.
 * • **Entorno requerido**: `dist/` debe existir tras vite build + tsc.
 *   Los paths que limpia son los listados arriba; si tsc deja de
 *   emitir alguno, el script lo ignora (no falla). Lo que se le escape
 *   a esta lista negra lo caza `npm run test:pack-files` (lista blanca
 *   de lo que publica `npm pack`).
 * • **Fallback / errores**: cross-platform via `fs.rmSync` y `unlinkSync`
 *   con `force: true`. Si un archivo no existe, no aborta. Cualquier
 *   error de I/O propaga (exit no-cero) — interrumpe el build.
 */
import { rmSync, existsSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const distDir = resolve(repoRoot, "dist");

if (!existsSync(distDir)) {
  console.log("[clean-internal-dist] dist/ no existe, nada que limpiar.");
  process.exit(0);
}

let removed = 0;

function rmDir(rel) {
  const abs = join(distDir, rel);
  if (existsSync(abs)) {
    rmSync(abs, { recursive: true, force: true });
    console.log(`[clean-internal-dist] removed dir: ${rel}`);
    removed += 1;
  }
}

function rmFilesByPrefix(rel, prefixes) {
  const abs = join(distDir, rel);
  if (!existsSync(abs)) return;
  const entries = readdirSync(abs);
  for (const entry of entries) {
    if (prefixes.some((p) => entry.startsWith(p))) {
      const full = join(abs, entry);
      if (statSync(full).isFile()) {
        unlinkSync(full);
        console.log(`[clean-internal-dist] removed file: ${rel}/${entry}`);
        removed += 1;
      }
    }
  }
}

// Directorios completos no API.
rmDir("test-utils");
rmDir("stories");
// B34-1 (gate 1.0.0): `components/Slot/` shippeaba un barrel ROTO. Su
// doc-block a nivel de fichero termina en `@internal`, y TS adhiere esa
// etiqueta SOLO al primer statement — así que `stripInternal` vació los tres
// hermanos a `export {};` mientras `index.d.ts` seguía re-exportando de ellos:
// 3×TS2305 en el tarball publicado. Nadie lo veía porque el barrel no es
// alcanzable desde ninguna entry (medido: 0 referencias entrantes en dist,
// ausente de index.d.ts/server-safe.d.ts y del `exports` map).
//
// Se borra el directorio ENTERO en vez de etiquetar `@internal` statement a
// statement porque es lo que dice la intención declarada del propio fichero
// (`src/components/Slot/index.ts:4`: "NO exportado al root"): si no es API, no
// tiene por qué viajar. Etiquetar habría dejado cuatro `.d.ts` vacíos de peso
// muerto en el tarball.
rmDir("components/Slot");

// Files internos en dist/utils/ — sólo cn.* es público.
//
// L-08 (gate review): los 3 hooks de a11y warn-only quedaban
// accesibles vía subpath import aunque no estaban en `exports`
// field del package.json. Son implementation details de capa 1
// del DS auto-suficiente — el consumer no debe consumirlos
// directamente. Se eliminan post-build para que el tarball NO los
// publique.
//
// `mergeDescribedBy.` y `useIsoLayoutEffect.` son otro caso: están en el
// `exclude` de tsconfig.build.json, pero componentes publicados los importan
// (Input, Switch, Tabs…), así que tsc emite su `.d.ts` igualmente. Hasta
// rc.3 estas dos entradas no borraban nada porque los `.d.ts` publicados
// los escribía vite-plugin-dts, que sí filtraba por include/exclude; desde
// que los emite tsc son las que los sacan del tarball.
const INTERNAL_UTILS_PREFIXES = [
  "mergeDescribedBy.",
  "useIsoLayoutEffect.",
  "isShortcut.",
  "useA11yWarnInput.",
  "useLandmarkRegistry.",
  "useTopLevelLandmarkCheck.",
];
rmFilesByPrefix("utils", INTERNAL_UTILS_PREFIXES);

// Guarda: los `.d.ts` ambient root-level (`_internal-env`, `vite-env`) no
// son API y no deben viajar. Con el build actual NO dispara: tsc no copia
// `.d.ts` de entrada a outDir. Hasta rc.3 SÍ disparaba — vite-plugin-dts
// (`copyDtsFiles: true`) copiaba `src/_internal-env.d.ts` a dist/ y esta
// línea lo borraba. Se mantiene aunque hoy sea no-op porque no se puede
// demostrar muerta: basta un plugin o un paso de copia que vuelva a llevar
// `.d.ts` de src/ a dist/. Cuesta un `readdir`. (test:pack-files también
// lo cazaría, pero como fallo; aquí se corrige en origen.)
rmFilesByPrefix(".", ["_internal-env.", "vite-env."]);

// #159 (beta.27): `dist/cn.d.ts` huérfano. Hasta rc.3, vite-plugin-dts con
// `insertTypesEntry: true` emitía un `.d.ts` por cada entry de Vite — para
// `cn`, `dist/cn.d.ts` con un re-export trivial `export * from './utils/cn.js'`
// que el `exports` field del package.json NO referencia:
//
//   "./cn": {
//     "types": "./dist/utils/cn.d.ts",   ← el .d.ts real
//     "default": "./dist/cn.js"
//   }
//
// Los tipos de `reactigoded/cn` son `dist/utils/cn.d.ts`, que tsc emite
// desde src/utils/cn.ts (sin source map: `declarationMap` es false en
// tsconfig.build.json). Sin el plugin nada emite ya `dist/cn.d.ts` y esta
// guarda no dispara; se mantiene por la misma razón que la de arriba:
// reintroducir cualquier generador de tipos por entry la reactivaría.
// Ojo si algún día existe `src/cn.ts`: tsc emitiría un `dist/cn.d.ts`
// legítimo y esta línea lo borraría.
function rmFile(rel) {
  const abs = join(distDir, rel);
  if (existsSync(abs)) {
    unlinkSync(abs);
    console.log(`[clean-internal-dist] removed file: ${rel}`);
    removed += 1;
  }
}
rmFile("cn.d.ts");

// `useLayerDismiss` es la primitiva interna con la que cierran las capas
// flotantes (Menu, Tooltip): `useDismiss` de Floating UI más el Escape
// consumido. No sale de `floating/primitives/index.ts` y ningún `.d.ts`
// publicado la importa (solo se usa dentro del cuerpo de los componentes),
// así que su `.d.ts` sería peso muerto en el tarball y una ruta de deep-import
// sin contrato. tsc lo emite porque Menu y Tooltip lo importan.
rmFile("components/floating/primitives/useLayerDismiss.d.ts");

// Por si alguno de los archivos *.test.* se cuela en dist/.
function rmTestArtifactsRecursive(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      rmTestArtifactsRecursive(full);
    } else if (entry.includes(".test.")) {
      unlinkSync(full);
      console.log(
        `[clean-internal-dist] removed test artifact: ${full.slice(repoRoot.length + 1)}`,
      );
      removed += 1;
    }
  }
}
rmTestArtifactsRecursive(distDir);

console.log(`[clean-internal-dist] OK — ${String(removed)} entradas eliminadas.`);
