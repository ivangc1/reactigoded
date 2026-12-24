// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { isIgnored, rulesAbove, rulesIn } from "./gitignore.ts";

const REGLAS = String.raw`# un comentario

/dist
build/
*.log
/salida/
coverage
doc/*.html
tmp?/
**/generado
a/**/z.ts
todo/**
!todo/si.ts
*.gen.ts
!importa.gen.ts
[bB]orra.ts
con\ espacio.ts
\#raro.ts
final.ts   
x/y/
!x/y/
/raiz.ts
sub/raiz2.ts
*.min.*
lib[0-9]/
no[!a]e.ts
no[^b]f.ts
no[!a]g/
c[]x]d.ts
e[[^]f.ts
a+b(1).ts
Icon[
]
[n-m]a.ts
h[!]
h\
file[[:digit:]].html
file[![:digit:]].md
nombre[[:upper:]][[:lower:]_].ts
w[[:alpha:][:space:]].ts
w[a-[:digit:]].ts
v[b-a].ts
v[[:letra:]].ts
u?.ts
r**/s.ts
/****/p.ts
MAYUS/
`;

const FICHEROS = `index.html dist/a.js app/dist/a.js build/a.ts app/build/page.tsx app/build.ts x.log salida/a.ts app/salida/a.ts
coverage/a.html app/coverage/b.html coverage.ts doc/a.html doc/b/a.html app/doc/a.html tmp1/a.ts tmp/a.ts tmp12/a.ts generado/a.ts
b/c/generado/a.ts b/generado.ts a/z.ts a/b/z.ts a/b/c/z.ts a/b/y.ts z.ts todo/no.ts todo/si.ts todo/b/si.ts f.gen.ts importa.gen.ts
b/importa.gen.ts borra.ts orra.ts con·espacio.ts #raro.ts final.ts x/y/a.ts raiz.ts b/raiz.ts sub/raiz2.ts b/sub/raiz2.ts j.min.js
min.js lib3/a.ts libx/a.ts node.ts nove.ts noae.ts nobf.ts nocf.ts no/g/a.ts a+b(1).ts aab1.ts c]d.ts cxd.ts cyd.ts e[f.ts e^f.ts ef.ts
Icon[ Icon h h! ma.ts apps/web/out/a.ts apps/web/b/out/a.ts apps/web/local.ts
apps/web/b/local.ts apps/web/index.ts apps/web/dist/a.ts apps/web/guarda.log local.ts
file1.html filea.html a/file2.html file1.md filea.md nombreAb.ts nombreCD.ts nombreef.ts nombreG_.ts wa.ts w·.ts w1.ts wd].ts
va.ts vb.ts ué.ts ua.ts r/s.ts p.ts a/b/p.ts mayus/a.ts`
  .split(/\s+/)
  .map((fichero) => fichero.replace("·", " "));

let repo: string;
const git = (carpeta: string, ...args: string[]) => execFileSync("git", ["-C", carpeta, ...args], { encoding: "utf8" });

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), "reactigoded-git-"));
  git(repo, "init", "-q");
  const pon = (nombre: string, texto = "") => {
    mkdirSync(dirname(join(repo, nombre)), { recursive: true });
    writeFileSync(join(repo, nombre), texto);
  };
  for (const fichero of FICHEROS) pon(fichero);
  pon(".gitignore", REGLAS);
  // Como los guarda PowerShell: con una marca invisible al principio.
  pon("apps/web/.gitignore", "\uFEFF/out\r\nlocal.ts\r\n!guarda.log\r\n");
});
afterAll(() => {
  rmSync(repo, { recursive: true });
});

/** Los que quedan, bajando carpeta a carpeta como hace `project.ts`. */
function quedan(desde: string): string[] {
  const carpeta = join(repo, desde);
  const suyos = FICHEROS.filter((fichero) => fichero.startsWith(desde)).map((fichero) => fichero.slice(desde.length));
  return suyos.filter((fichero) => {
    const partes = fichero.split("/");
    let reglas = [...rulesAbove(carpeta.replace(/[\\/]$/, "")), ...rulesIn(carpeta)];
    return partes.every((_, i) => {
      const ruta = join(carpeta, ...partes.slice(0, i + 1));
      const esCarpeta = i < partes.length - 1;
      const fuera = isIgnored(reglas, ruta, esCarpeta);
      if (esCarpeta) reglas = [...reglas, ...rulesIn(ruta)];
      return !fuera;
    });
  });
}

it.each(["", "apps/web/", "app/", "todo/"])("desde «%s», se salta los mismos ficheros que git", (desde) => {
  const deGit = git(join(repo, desde), "ls-files", "-coz", "--exclude-standard")
    .split("\0")
    .filter((fichero) => fichero && !fichero.endsWith(".gitignore"));
  expect(quedan(desde).toSorted()).toEqual(deGit.toSorted());
});
