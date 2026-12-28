// @vitest-environment node
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { build, createServer, type InlineConfig, type Rolldown } from "vite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import postcssPlugin from "./postcss.ts";
import reactigoded, { type Options } from "./vite.ts";

let base: string;
const pon = (ficheros: Record<string, string>) => {
  for (const [nombre, texto] of Object.entries(ficheros)) {
    mkdirSync(dirname(join(base, nombre)), { recursive: true });
    writeFileSync(join(base, nombre), texto);
  }
};
beforeEach(() => {
  // El nombre de verdad: Vite no reconocería los cambios por uno de los cortos de Windows.
  base = realpathSync.native(mkdtempSync(join(tmpdir(), "reactigoded-")));
  pon({ "index.html": '<script type="module" src="app.js"></script>', "app.js": 'import "./app.css"' });
});
afterEach(() => {
  rmSync(base, { recursive: true });
});

/** Lo que deja `vite build`, y los avisos. */
async function construye(config: InlineConfig = {}, options?: Options) {
  const avisos: string[] = [];
  const { output } = (await build({
    root: base,
    configFile: false,
    logLevel: "silent",
    plugins: [reactigoded(options)],
    ...config,
    build: { write: false, cssMinify: false, rolldownOptions: { onLog: (_nivel, { message }) => avisos.push(message) } },
  })) as Rolldown.RolldownOutput;
  const hoja = output.find(({ fileName }) => fileName.endsWith(".css"));
  return { css: hoja?.type === "asset" ? String(hoja.source) : "", avisos };
}
const sinEspacios = (css: string) => css.replace(/\s+/g, "");

describe("al construir", () => {
  it("cambia la regla por las clases con prefijo, como el de PostCSS", async () => {
    pon({ "app.css": "a { color: red }\n@reactigoded prefixes;\nb { color: blue }", "src/a.vue": '<p class="md:ig-grid ig-flex dark:ig-underline">' });
    const { css, avisos } = await construye();
    expect(css).toMatch(/^a \{ color: red \}\n@media [^\n]*\.md\\:ig-grid \{ display: grid; \}[^\n]*\nb \{ color: blue \}/);
    expect(css).not.toContain(".ig-flex");
    expect(avisos).toEqual([]);
    const conPostcss = await construye({ plugins: [], css: { postcss: { plugins: [postcssPlugin({ content: base })] } } });
    expect(sinEspacios(css)).toBe(sinEspacios(conPostcss.css));
  });

  it("vale con Lightning CSS, y con la regla en una hoja que trae otra", async () => {
    pon({
      "app.css": '@import "./otra.css";\n/* @reactigoded prefixes; */\na { color: red }',
      "otra.css": "@reactigoded prefixes;",
      "a.html": "focus:ig-m-1",
    });
    for (const css of [{}, { transformer: "lightningcss" as const }]) {
      expect((await construye({ css })).css).toMatch(/\.focus\\:ig-m-1:focus[^]*a \{/);
    }
    pon({ "app.css": "@reactigoded utilities;" });
    const { css, avisos } = await construye({ css: { transformer: "lightningcss" } });
    expect(css).toMatch(/\.focus\\:ig-m-1:focus/);
    expect(avisos).toEqual([]);
  });

  it.each([
    ["una cadena", String.raw`a::before { content: "@reactigoded prefixes;" } a::after { content: '\'@import "' }`],
    ["una cadena de dos líneas", 'a::before { content: "/* \\\r\n @reactigoded prefixes;" }'],
    ["una dirección", "a { background: url(https://ejemplo.es/@reactigoded/@import/logo.svg) } a { background: URL( 'https://ejemplo.es/@import' ) }"],
    ["el nombre de una clase", String.raw`.\@import, .\@reactigoded, .\" { color: red }`],
    ["una regla que empieza igual", "@reactigoded-otra { a { color: red } }"],
    ["un comentario", "/* @reactigoded prefixes; \" */ a { color: red } /* @import */"],
  ])("lo que hay en %s no es la regla ni un `@import`", async (_, hoja) => {
    pon({ "app.css": `${hoja}\n@reactigoded prefixes;\n${hoja}`, "a.html": "focus:ig-m-1" });
    const { css } = await construye();
    expect(css.match(/ig-m-1:focus/g)).toHaveLength(1);
    const conPostcss = await construye({ plugins: [], css: { postcss: { plugins: [postcssPlugin({ content: base })] } } });
    expect(sinEspacios(css)).toBe(sinEspacios(conPostcss.css));
  });

  it("la regla puede llevar un comentario", async () => {
    pon({ "app.css": "@reactigoded /* solo; las */ prefixes /* con prefijo */;", "a.html": "focus:ig-m-1" });
    expect((await construye()).css).toMatch(/^\.focus\\:ig-m-1:focus \{[^{}]*\}\s*$/);
  });

  it("nada de lo que admiten los corchetes para la compilación: Lightning CSS lo entiende todo", async () => {
    const cruza = (unos: string, otros: string, junta: (uno: string, otro: string) => string[]) =>
      unos.split(" ").flatMap((uno) => otros.split(" ").flatMap((otro) => junta(uno, otro)));
    const condiciones = cruza(
      "width min-width inline-size aspect-ratio resolution color grid min-grid hover orientation -webkit-device-pixel-ratio -webkit-min-device-pixel-ratio otra",
      "1px .5rem 0 0e0 -1 1.5 16/9 2x 50% 1quux 12.3.4px dark calc(1px+2px) calc(1/2) calc(2x*2) min(1px,2) clamp(1px,2px) round(1px,2px) otra(1px) var(--a) (1px)",
      (cual, cuanto) => [`${cual}:${cuanto}`, `${cual}>=${cuanto}`, `${cuanto}<${cual}`, `${cuanto}<=${cual}<${cuanto}`],
    ).flatMap((que) => [`[@media(${que})]`, `[@container(${que})]`, `[@container_ficha(${que})]`]);
    const sueltas = cruza(
      "[@container_style(…)] [@container_scroll-state(…)] [@container_ficha_…] [@container(width>1px),…] [@supports(…)] [@supports_…] [@media_…]",
      "a a: a:b a:! a:1!important --a --a: --a:(1) --a:url(a) --a:url(/a) --a:url('https://a.b/c') --a>1px stuck:top stuck:1 / () (--a:1) (--a:1)and(--b) (--a:1)and(--b)or(--c) not(a:b) url(a) otra(1) selector(:has(a))",
      (donde, que) => [donde.replace("…", que)],
    );
    const selectores = cruza(
      ":is :not :has :lang :dir :state :host :heading :nth-child :nth-of-type :active-view-transition-type ::part ::slotted ::cue ::highlight ::picker ::scroll-button ::view-transition-group :otra ::otra",
      "() (a) (.a) (.a,.b) (a_b) (*) (*.a) (>p) (2n+1) (2n_of_.a) (2n_OF_.a) (1,2) ('es',en) ('') (a):hover (a)::before (a)::before:hover",
      (cual, que) => [`[&${cual}${que}]`, `not-[${cual}${que}]`],
    );
    const cuentas = cruza(
      "calc min max clamp round mod rem abs sign hypot sqrt exp log pow sin cos tan atan2 otra",
      "() (,) (1px) (2) (0) (1turn) (50%) (1px,2rem) (2,3) (1px,2) (up,1px,2rem) (up,2,3) (1px,2rem,3vw) (1,2,3) (1px_,2rem_,3vw) (1px+2rem) (1px*2) (1/2) (sqrt(4)) (min(1px,2rem)) (var(--a))",
      (cual, con) =>
        ["width>=…", "width>=calc(…*2rem)", "width>=calc(1px/…)", "width>=calc((1vw+2em)-…)", "aspect-ratio>=…", "-webkit-device-pixel-ratio:…"].flatMap((que) =>
          ["@media", "@container"].map((donde) => `[${donde}(${que.replace("…", cual + con)})]`),
        ),
    );
    const nombres = [...condiciones, ...cuentas, ...sueltas, ...selectores].map((uno) => `${uno}:ig-m-1`);
    pon({ "app.css": "@reactigoded prefixes;", "a.html": nombres.join("\n") });
    const { css, avisos } = await construye({ css: { transformer: "lightningcss" } });
    for (const trozo of ["@media(width", "@containerficha(", "style(--a:1)", "scroll-state(stuck:top)", "round(up,1px,2rem)", "@supportsselector(", ":heading(1,2)", "::part(a", ":lang(es"]) {
      expect(sinEspacios(css)).toContain(trozo);
    }
    expect(avisos.length).toBeGreaterThan(nombres.length / 2);
  });

  it("busca en la carpeta de Vite, y admite las opciones del de PostCSS", async () => {
    pon({ "app.css": "@reactigoded prefixes;", "src/a.js": "tablet:ig-bg-acme focus:ig-m-1", "b.js": "focus:ig-m-2" });
    const { css } = await construye({}, { content: "src", screens: { tablet: "56rem" }, colors: ["acme"] });
    expect(css).toMatch(/width >= 56rem[^]*var\(--ig-acme\)/);
    expect(css).toContain("ig-m-1");
    expect(css).not.toContain("ig-m-2");
  });

  it("avisa de lo que no puede hacer, y sigue", async () => {
    pon({ "app.css": "@reactigoded prefixes;", "a.html": "hovr:ig-flex focus:ig-m-1" });
    const { css, avisos } = await construye();
    expect(css).toContain("ig-m-1");
    expect(avisos).toEqual([expect.stringContaining("a.html: `hovr:ig-flex`. No hay ningún prefijo `hovr:`.")]);
  });

  it.each([
    ["a {}\n@reactigoded prefijos;", {}, "Es `@reactigoded prefixes;` o `@reactigoded utilities;`."],
    ["a {}\n@reactigoded prefixes;", { content: "nada" }, "No existe"],
    ['\n@reactigoded prefixes;\n@import "./otra.css";', {}, "va detrás de los `@import`"],
  ])("%j para, y dice dónde", async (css, options, mensaje) => {
    pon({ "app.css": css, "otra.css": "" });
    await expect(construye({}, options)).rejects.toThrow(new RegExp(`app\\.css:[23]:[^]*${mensaje}|${mensaje}[^]*app\\.css:[23]:`));
  });
});

it("en desarrollo, ve los cambios y los ficheros nuevos, también si nacen vacíos", async () => {
  pon({ "app.css": "@reactigoded prefixes;", "src/a.js": "focus:ig-m-1" });
  const server = await createServer({
    root: base,
    configFile: false,
    logLevel: "silent",
    plugins: [reactigoded()],
    server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
  });
  // Sin tocar nada, Vite da lo que ya tenía: solo cambia si se ha enterado.
  const clases = async () => (await server.transformRequest("/app.css?direct"))?.code.match(/ig-m-\d/g);
  try {
    expect(await clases()).toEqual(["ig-m-1"]);
    pon({ "src/a.js": "focus:ig-m-2" });
    await expect.poll(clases).toEqual(["ig-m-2"]);
    pon({ "src/nueva/b.js": "" });
    await new Promise((listo) => server.watcher.once("add", listo));
    pon({ "src/nueva/b.js": "focus:ig-m-1" });
    await expect.poll(clases).toEqual(["ig-m-1", "ig-m-2"]);
  } finally {
    await server.close();
  }
});
