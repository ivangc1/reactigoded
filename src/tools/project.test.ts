// @vitest-environment node
import fs, { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import postcss from "postcss";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { run } from "./command.ts";
import { findClasses } from "./findClasses.ts";
import reactigoded from "./postcss.ts";
import { createProject } from "./project.ts";

let base: string;
const pon = (ficheros: Record<string, string>) => {
  for (const [nombre, texto] of Object.entries(ficheros)) {
    mkdirSync(dirname(join(base, nombre)), { recursive: true });
    writeFileSync(join(base, nombre), texto);
  }
};
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "reactigoded-"));
  vi.spyOn(process, "cwd").mockReturnValue(base);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(base, { recursive: true });
});

describe("las clases que nombra un texto", () => {
  it.each([
    [`<p className="ig-p-0.5 md:hover:ig-w-1/2 otra">`, ["ig-p-0.5", "md:hover:ig-w-1/2"]],
    [`className={\`ig-flex \${abierto ? "ig-block" : 'group-open/menu:ig-hidden'}\`}`, ["ig-flex", "ig-block", "group-open/menu:ig-hidden"]],
    [`<div class:ig-flex={activo} class:md:ig-grid={activo}>`, ["ig-flex", "md:ig-grid"]],
    [`[class.md:ig-flex]="si"`, ["md:ig-flex"]],
    [`{ "[&_svg]:ig-size-4": true, '[&[data-lado=a]]:ig-m-1': 1, "*:ig-p-2": 1, "**:ig-m-0": 1 }`, ["[&_svg]:ig-size-4", "[&[data-lado=a]]:ig-m-1", "*:ig-p-2", "**:ig-m-0"]],
    [`"ig-@container/sección @md/sección:ig-flex @max-lg:ig-hidden"`, ["ig-@container/sección", "@md/sección:ig-flex", "@max-lg:ig-hidden"]],
    ["Con `ig-flex`, `ig-grid`. Y md:ig-p-4.", ["ig-flex", "ig-grid", "md:ig-p-4"]],
    [`<p class="[&[href^='/']]:ig-m-0 group-hover/menú:ig-flex">`, ["[&[href^='/']]:ig-m-0", "group-hover/menú:ig-flex"]],
    [`<p class="ig-group/เมนู group-hover/menu\u0301:ig-flex @md/मेनू:ig-grid">`, ["ig-group/เมนู", "group-hover/menu\u0301:ig-flex", "@md/मेनू:ig-grid"]],
    // Acaban en lo que en persa separa dos letras: no se ve, pero sin él sería otro nombre.
    [`"ig-@container/می\u200C @md/می\u200C:ig-flex ig-peer/a\u200D"`, ["ig-@container/می\u200C", "@md/می\u200C:ig-flex", "ig-peer/a\u200D"]],
    [`<p class="[&amp;&gt;svg]:ig-size-4 [&amp;[data-x=&quot;a&quot;]]:ig-flex">`, ["[&>svg]:ig-size-4", `[&[data-x="a"]]:ig-flex`]],
    [`<p class="[&#38;[data-x&#x3D;&#34;a&#34;]]:ig-flex data-[x=&#039;a&apos;]:ig-grid">`, [`[&[data-x="a"]]:ig-flex`, "data-[x='a']:ig-grid"]],
    [`<p class="[&nada;&#1114112;]:ig-flex">`, ["[&nada;&#1114112;]:ig-flex"]],
    [String.raw`["a\nig-flex","ig-grid\n\tmd:ig-p-4"]`, ["ig-flex", "ig-grid", "md:ig-p-4"]],
    [String.raw`{"html":"<p class=\"[\u0026\u003Esvg]:ig-size-4 md:ig-w-1\/2\">\r\nig-flex"}`, ["[&>svg]:ig-size-4", "md:ig-w-1/2", "ig-flex"]],
    [String.raw`'[&[data-x=\'a\\_b\']]:ig-flex' + "group-hover/men\xFA:ig-grid\u{20}ig-block"`, [String.raw`[&[data-x='a\_b']]:ig-flex`, "group-hover/menú:ig-grid", "ig-block"]],
    [String.raw`"{\"a\":\"<p class=\\\"md:ig-flex\\\">\\nig-grid [\\u0026amp;_p]:ig-m-0\"}"`, ["md:ig-flex", "ig-grid", "[&_p]:ig-m-0"]],
    ["ig--mt-2 big-flex año-ig-1 --ig-brand var(--ig-text) ig-", ["ig--mt-2"]],
    [`"md:[&_.ig-btn]:ig-p-0 [&_[href*='/ig-a']]:ig-m-0"`, ["ig-btn", "md:[&_.ig-btn]:ig-p-0", "ig-a", "[&_[href*='/ig-a']]:ig-m-0"]],
  ])("%s", (texto, clases) => {
    expect([...findClasses(texto)]).toEqual(clases);
  });

  it("con prefijos de cualquier largo", () => {
    const uno = `md:[&>.${"a".repeat(5000)}]:hover:ig-flex`;
    const muchos = `${"not-first:".repeat(5000)}ig-grid`;
    expect([...findClasses(`<p class="${uno} ${muchos}">`)]).toEqual([uno, muchos]);
  });

  it("en una sola línea muy larga no se atasca: tarda lo que le toca por su tamaño", () => {
    const tarda = (veces: number) => {
      const trozos = ["a:", "ig-a:", "b/ig-a:", "[", "ig-", "[a:", "]:ig-a", "']:ig-a", "[.ig-a]:", "\\", "&amp;", "&", "amp;"];
      const texto = trozos.map((trozo) => `${trozo.repeat(veces)}ig-flex`).join(" ");
      const pruebas = Array.from({ length: 5 }, () => {
        const desde = performance.now();
        findClasses(texto);
        return performance.now() - desde;
      });
      return Math.min(...pruebas);
    };
    // Con 32 veces más texto, 32 veces más tiempo. Si volviera atrás en cada letra, serían unas mil.
    expect(tarda(160_000) / tarda(5000)).toBeLessThan(200);
  });
});

describe("dónde se buscan", () => {
  const clases = (content?: string | string[]) =>
    [...createProject(content ? { content } : {}).build("prefixes").css.matchAll(/\.focus\\:ig-m-(\d)/g)].map(([, n]) => Number(n));

  beforeEach(() => {
    pon({
      ".gitignore": "/dist",
      "index.html": "focus:ig-m-1",
      "src/dist/App.vue": "focus:ig-m-2",
      ".next/a.js": "focus:ig-m-3",
      "node_modules/x/a.js": "focus:ig-m-4",
      "dist/a.js": "focus:ig-m-5",
      "src/a.css": "/* focus:ig-m-6 */",
      "src/foto.png": "focus:ig-m-8",
    });
  });

  it("en todo el proyecto, menos lo que diga `.gitignore`, lo que se instala y las hojas de estilo", () => {
    expect(clases()).toEqual([1, 2]);
  });

  it("solo en lo que diga `content`, aunque sea una carpeta de esas", () => {
    expect(clases("src")).toEqual([2]);
    expect(clases(["index.html", "dist"])).toEqual([1, 5]);
  });

  it("si una carpeta no existe, lo dice", () => {
    expect(() => clases("src/**/*.vue")).toThrow(/No existe .*carpetas o ficheros, no patrones/);
  });

  describe("si un fichero cambia, y su tamaño y su hora se quedan como estaban, se nota", () => {
    const index = () => join(base, "index.html");
    const guarda = (texto: string) => {
      pon({ "index.html": texto });
      utimesSync(index(), 0, 0);
    };

    it("por la hora que pone el sistema, que nadie más puede tocar", () => {
      // Dentro de una hora: así no cuenta como recién guardado, que se lee siempre.
      vi.spyOn(Date, "now").mockReturnValue(Date.now() + 3_600_000);
      guarda("focus:ig-m-3");
      expect(clases("index.html")).toEqual([3]);
      const { ctimeMs } = statSync(index());
      do guarda("focus:ig-m-4");
      while (statSync(index()).ctimeMs === ctimeMs);
      expect(clases("index.html")).toEqual([4]);
    });

    it("y en un disco que la guarda de dos en dos segundos, porque lo recién guardado se lee siempre", () => {
      const deVerdad = fs.statSync;
      const hora = Date.now();
      const aLaMismaHora = (ruta: string) => {
        const datos = deVerdad(ruta, { throwIfNoEntry: false });
        return datos && Object.assign(datos, { ctimeMs: hora });
      };
      vi.spyOn(fs, "statSync").mockImplementation(aLaMismaHora as typeof fs.statSync);
      syncBuiltinESMExports();
      // Lo peor que puede pasar: el reloj de los ficheros va unos milisegundos por detrás de este.
      vi.spyOn(Date, "now").mockReturnValue(hora + 2010);
      try {
        for (const n of [3, 4, 3]) {
          guarda(`focus:ig-m-${String(n)}`);
          expect(clases("index.html")).toEqual([n]);
        }
      } finally {
        vi.mocked(fs.statSync).mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  // En Windows, `chmod` no impide leer.
  it.skipIf(process.platform === "win32")("si un fichero no se deja leer, avisa y sigue con los demás", () => {
    chmodSync(join(base, "index.html"), 0);
    expect(clases()).toEqual([2]);
    expect(createProject().build("prefixes").warnings).toEqual(["index.html: no se puede leer, así que no se ha buscado en él."]);
  });
});

describe("el plugin de PostCSS", () => {
  const procesa = (css: string, options?: Parameters<typeof reactigoded>[0]) =>
    postcss([reactigoded(options)]).process(css, { from: join(base, "app.css") });

  it("cambia su regla por las clases con prefijo, o por todas", async () => {
    pon({ "a.html": `<p class="ig-flex md:ig-grid ig-@container/ficha">` });
    const { css } = await procesa("a { color: red }\n@reactigoded prefixes;");
    expect(css).toContain("a { color: red }");
    expect(css).toMatch(/@media \(width >= [\w.]+\) \{\s+\.md\\:ig-grid \{ display: grid; \}\s+\}/);
    // Tampoco está en `utilities.css`: el nombre es de quien escribe la página.
    expect(css).toContain("container: ficha / inline-size");
    expect(css).not.toContain(".ig-flex");
    expect((await procesa("@reactigoded utilities;")).css).toMatch(/\.ig-flex \{ display: flex; \}/);
  });

  it("sin su regla no hace nada", async () => {
    const { css, messages } = await procesa("a { color: red }");
    expect([css, messages]).toEqual(["a { color: red }", []]);
  });

  it("dice de qué ficheros depende, y en qué carpetas puede aparecer otro", async () => {
    pon({ "a.html": "", "web/a.html": "", "web/fotos/b.html": "", "api/a.py": "", "api/node_modules/x.js": "", "api/vistas/b.py": "" });
    const { messages } = await procesa("@reactigoded prefixes;");
    const de = (tipo: string, campo: string) =>
      messages.filter(({ type }) => type === tipo).map((message) => relative(base, String(message[campo])).replaceAll("\\", "/"));
    const [libreria, ...ficheros] = de("dependency", "file");
    expect(libreria).toMatch(/\/package\.json$/);
    expect(ficheros.toSorted()).toEqual(["a.html", "api/a.py", "api/vistas/b.py", "web/a.html", "web/fotos/b.html"]);
    // La raíz no, que los bundlers escriben en ella. Y `api` tampoco: tiene dentro un `node_modules`.
    expect(de("dir-dependency", "dir").toSorted()).toEqual(["api/vistas", "web"]);
  });

  it("avisa de lo que no puede hacer, y dónde está", async () => {
    pon({ "web/a.html": "md:ig-flexx hovr:ig-flex [&_.a/b]:ig-flex grup-[.a]:ig-flex before:*:ig-flex md:ig-btn-lg ig-lo-que-sea md:ig-p-${n}" });
    const avisos = (await procesa("@reactigoded prefixes;")).warnings().map(({ text }) => text.replaceAll("\\", "/"));
    expect(avisos).toEqual([
      "web/a.html: `md:ig-flexx`. No existe `ig-flexx`. Si el nombre se junta al ejecutar, como en `ig-p-${n}`, escríbelo entero.",
      "web/a.html: `hovr:ig-flex`. No hay ningún prefijo `hovr:`.",
      "web/a.html: `[&_.a/b]:ig-flex`. `[&_.a/b]:` no vale. Va un selector en el que siempre haga falta `&`, el elemento, como `[&>svg]:`, o una condición, como `[@media(width>=900px)]:`.",
      "web/a.html: `grup-[.a]:ig-flex`. No hay ningún prefijo `grup-[.a]:`, o no vale lo que lleva entre corchetes.",
      "web/a.html: `before:*:ig-flex`. Esos prefijos no van juntos.",
      "web/a.html: `md:ig-btn-lg`. `ig-btn-lg` es de un componente, y esas no llevan prefijo.",
      "web/a.html: `md:ig-p`. No existe `ig-p`. Si el nombre se junta al ejecutar, como en `ig-p-${n}`, escríbelo entero.",
    ]);
  });

  it("admite otros anchos de pantalla, ordenados con los del DS", async () => {
    pon({ "a.html": "tablet:ig-flex lg:ig-block md:ig-grid" });
    const { css } = await procesa("@reactigoded prefixes;", { screens: { tablet: "56rem" } });
    expect([...css.matchAll(/\.([\w-]+)\\:/g)].map(([, prefijo]) => prefijo)).toEqual(["md", "tablet", "lg"]);
    expect(css).toContain("(width >= 56rem)");
  });

  it("admite tus colores", async () => {
    pon({ "a.html": "ig-bg-acme hover:ig-text-acme/60 ig-bg-otro" });
    const { css } = await procesa("@reactigoded utilities;", { colors: ["acme"] });
    expect(css).toContain(".ig-bg-acme { background-color: var(--ig-acme); }");
    expect(css).toContain("color: color-mix(in srgb, var(--ig-acme) 60%, transparent)");
    expect(css).not.toContain("otro");
  });

  it("con otra palabra, delante de un `@import` o con una medida que no lo es, para", async () => {
    await expect(procesa("@reactigoded;")).rejects.toThrow("Es `@reactigoded prefixes;` o `@reactigoded utilities;`");
    await expect(procesa('@reactigoded prefixes;\na {}\n@import "otra.css";')).rejects.toThrow(/app\.css:3:1: .* va detrás de los `@import`/);
    await expect(procesa("\n@reactigoded prefixes;", { content: "nada" })).rejects.toThrow(/app\.css:2:1: No existe .*nada/);
    expect(() => reactigoded({ screens: { tablet: "900" } })).toThrow("tablet, 900.");
    expect(() => reactigoded({ colors: ["#0af"] })).toThrow("No es el nombre de un color: #0af.");
  });
});

describe("la orden", () => {
  const salida = () => {
    const textos = { out: "", err: "" };
    vi.spyOn(process.stdout, "write").mockImplementation((texto) => ((textos.out += String(texto)), true));
    vi.spyOn(process.stderr, "write").mockImplementation((texto) => ((textos.err += String(texto)), true));
    return textos;
  };

  it("escribe el fichero, y dice lo que no ha podido hacer", () => {
    pon({ "web/a.html": "md:ig-grid hovr:ig-flex" });
    const textos = salida();
    run(["prefixes", join(base, "web"), "-o", join(base, "web/css/clases.css")]);
    expect(readFileSync(join(base, "web/css/clases.css"), "utf8")).toContain(".md\\:ig-grid { display: grid; }");
    expect(textos.out).toBe("");
    expect(textos.err).toMatch(/^⚠ .*`hovr:ig-flex`. No hay ningún prefijo `hovr:`.\n✓ .*clases\.css \(0,\d kB\)\n$/);
  });

  it("sin `--output`, el CSS sale por la pantalla", () => {
    pon({ "a.html": "ig-flex" });
    const textos = salida();
    run(["utilities"]);
    expect(textos).toEqual({ out: ".ig-flex { display: flex; }\n", err: "" });
  });

  it("admite otros anchos de pantalla", () => {
    pon({ "a.html": "tablet:ig-flex" });
    const textos = salida();
    run(["prefixes", "--screen", "tablet=56rem"]);
    expect(textos.out).toContain("(width >= 56rem)");
    expect(() => run(["prefixes", "--screen", "tablet"])).toThrow("No es un ancho de pantalla: tablet");
  });

  it("admite tus colores", () => {
    pon({ "a.html": "ig-bg-acme ig-text-on-acme" });
    const textos = salida();
    run(["prefixes", "--color", "acme"]);
    expect(textos.out).toBe(".ig-text-on-acme { color: var(--ig-text-on-acme); }\n.ig-bg-acme { background-color: var(--ig-acme); }\n");
  });

  it("no escribe encima de un fichero en el que busca", () => {
    pon({ "a.html": "md:ig-grid" });
    expect(() => run(["prefixes", join(base, "a.html"), "-o", join(base, "a.html")])).toThrow("es uno de los ficheros en los que se busca");
    expect(readFileSync(join(base, "a.html"), "utf8")).toBe("md:ig-grid");
  });

  it("entiende `*.html` aunque la consola no lo cambie por los ficheros", () => {
    pon({
      "a.html": "focus:ig-m-1",
      "b.html": "focus:ig-m-2",
      "c.txt": "focus:ig-m-3",
      "node_modules/x/d.html": "focus:ig-m-4",
      "[ab].html": "focus:ig-m-5",
      "e.css": "focus:ig-m-6",
    });
    const clases = (sitio: string) => {
      const textos = salida();
      run(["prefixes", join(base, sitio)]);
      return textos.out.match(/ig-m-\d/g);
    };
    expect(clases("*.html")).toEqual(["ig-m-1", "ig-m-2", "ig-m-5"]);
    // En lo que se instala y en lo que no es código, solo si se nombra.
    expect(clases("*")).toEqual(["ig-m-1", "ig-m-2", "ig-m-3", "ig-m-5"]);
    expect(clases("**/{b,d}.html")).toEqual(["ig-m-2"]);
    expect(clases("node_modules/*/*.html")).toEqual(["ig-m-4"]);
    for (const sitio of ["e.css", "*.css"]) expect(clases(sitio)).toEqual(["ig-m-6"]);
    // Este es un fichero, aunque parezca un patrón.
    expect(clases("[ab].html")).toEqual(["ig-m-5"]);
    expect(() => clases("*.vue")).toThrow(/^No existe .*\*\.vue\.$/);
  });

  it("con `--watch` lo vuelve a escribir si cambia un fichero o aparece otro, y si borran la carpeta avisa y sigue", async () => {
    pon({ "web/a.html": "focus:ig-m-1" });
    const textos = salida();
    const clases = () => readFileSync(join(base, "clases.css"), "utf8").match(/ig-m-\d/g);
    const para = run(["prefixes", join(base, "web"), "-o", join(base, "clases.css"), "--watch"]);
    try {
      expect(clases()).toEqual(["ig-m-1"]);
      pon({ "web/a.html": "focus:ig-m-2 focus:ig-m-4" });
      await expect.poll(clases).toEqual(["ig-m-2", "ig-m-4"]);
      pon({ "web/otra/b.html": "focus:ig-m-1" });
      await expect.poll(clases).toEqual(["ig-m-1", "ig-m-2", "ig-m-4"]);
      rmSync(join(base, "web"), { recursive: true });
      await expect.poll(clases).toBeNull();
      expect(textos.err).toMatch(/\n⚠ No existe .*web\.\n/);
      pon({ "web/otra/b.html": "focus:ig-m-3" });
      await expect.poll(clases).toEqual(["ig-m-3"]);
      expect(textos.err.match(/⚠|✖/g)).toEqual(["⚠"]);
    } finally {
      para?.();
    }
  });

  it("con `--watch`, un patrón es lo que hay en cada momento, menos la hoja que se escribe", async () => {
    pon({ "web/a.html": "focus:ig-m-1" });
    const textos = salida();
    const hoja = join(base, "web/clases.css");
    const clases = () => readFileSync(hoja, "utf8").match(/ig-m-\d/g);
    const para = run(["prefixes", join(base, "web/*"), "-o", hoja, "--watch"]);
    try {
      expect(clases()).toEqual(["ig-m-1"]);
      pon({ "web/b.html": "focus:ig-m-2", "web/otra/c.html": "focus:ig-m-3" });
      await expect.poll(clases).toEqual(["ig-m-1", "ig-m-2", "ig-m-3"]);
      rmSync(join(base, "web/a.html"));
      await expect.poll(clases).toEqual(["ig-m-2", "ig-m-3"]);
      expect(textos.err).not.toMatch(/⚠|✖/);
    } finally {
      para?.();
    }
  });

  it("con `--watch`, si algo falla lo dice una vez, y sigue", async () => {
    pon({ "web/a.html": "focus:ig-m-1" });
    const textos = salida();
    const hoja = join(base, "css/clases.css");
    const para = run(["prefixes", join(base, "web"), "-o", hoja, "--watch"]);
    try {
      // Un fichero, donde estaba la carpeta.
      rmSync(join(base, "css"), { recursive: true });
      pon({ css: "" });
      await expect.poll(() => textos.err).toContain("✖ ");
      pon({ "web/a.html": "hovr:ig-flex" });
      await expect.poll(() => textos.err).toContain("hovr:");
      rmSync(join(base, "css"));
      await expect.poll(() => existsSync(hoja)).toBe(true);
      expect(textos.err.match(/✖/g)).toHaveLength(1);
    } finally {
      para?.();
    }
  });

  it("con `--watch` lo vuelve a escribir si lo borran o lo cambian, pero no se pelea con un programa que insiste", async () => {
    pon({ "web/a.html": "focus:ig-m-1" });
    const textos = salida();
    const fichero = join(base, "css/clases.css");
    const hay = () => (existsSync(fichero) ? readFileSync(fichero, "utf8") : "");
    const para = run(["prefixes", join(base, "web"), "-o", fichero, "--watch"]);
    try {
      const suyo = hay();
      expect(suyo).toContain("ig-m-1");
      rmSync(fichero);
      await expect.poll(hay).toBe(suyo);
      rmSync(dirname(fichero), { recursive: true });
      await expect.poll(hay).toBe(suyo);
      const ahora = vi.spyOn(Date, "now");
      for (const hora of [1, 2]) {
        ahora.mockReturnValue(hora * 3_600_000);
        pon({ "css/clases.css": "a{}" });
        await expect.poll(hay).toBe(suyo);
      }
      // Y otra vez enseguida, como haría un formateador. Se dice una vez, y se espera a que cambie algo.
      pon({ "css/clases.css": "a{}" });
      await expect.poll(() => textos.err).toMatch(/⚠ Otro programa cambia .*clases\.css/);
      pon({ "web/b.html": "hovr:ig-flex" });
      await expect.poll(() => textos.err).toContain("hovr:");
      expect(hay()).toBe("a{}");
      pon({ "web/b.html": "focus:ig-m-2" });
      await expect.poll(hay).toMatch(/ig-m-1[^]*ig-m-2/);
      // Con otro CSS se empieza de cero: una vez no es insistir, aunque sea con lo mismo.
      const nuevo = hay();
      pon({ "css/clases.css": "a{}" });
      await expect.poll(hay).toBe(nuevo);
      expect(textos.err.match(/⚠ Otro/g)).toHaveLength(1);
      expect(textos.err.match(/✓/g)).toHaveLength(7);
    } finally {
      para?.();
    }
  });

  it("explica cómo se usa, y qué falta", () => {
    const textos = salida();
    run([]);
    run(["--version"]);
    expect(textos.out).toMatch(/^Escribe el CSS[^]*\n\d+\.\d+\.\d+\S*\n$/);
    expect(() => run(["web"])).toThrow("«web» no es ninguna de las dos");
    expect(() => run(["prefixes", "--watch"])).toThrow("hace falta `--output`");
    expect(() => run(["prefixes", "--nada"])).toThrow(/--nada/);
  });
});
