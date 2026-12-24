/**
 * Cada prefijo en Chromium: hace efecto cuando tiene que hacerlo, y solo entonces. El CSS sale de las clases que
 * nombra el HTML de cada prueba, igual que en el proyecto de quien las usa.
 */
import { afterEach, describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { cdp, page, userEvent } from "vitest/browser";
import tokens from "@/styles/igoded-tokens.css?raw";
import utilities from "@/styles/igoded-utilities.css?raw";
import { contrasteDelTexto, delSistema } from "@/test/colores";
import { emula } from "@/test/emula";
import { fotografiar } from "@/test/foto";
import { findClasses } from "./findClasses.ts";
import { createGenerator } from "./generator.ts";

const { generate } = createGenerator({ utilities, tokens }, { colors: ["acme"] });

/** Pone un HTML con el CSS de las clases que nombra, menos las de los componentes, que ya están puestas. */
function pon(html: string, deComponentes: string[] = []) {
  const { css, unknown } = generate(findClasses(html), { standalone: false });
  expect([...unknown.keys()]).toEqual(deComponentes);
  render(
    <>
      <style>{css}</style>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </>,
  );
}

const elemento = (id: string) => document.getElementById(id) as HTMLElement;
const estilo = (id: string, parte?: string) => getComputedStyle(elemento(id), parte);
/** Los que están subrayados: no se hereda, así que cada uno lo está por su clase. */
const subrayados = () => [...document.querySelectorAll("[id]")].filter(({ id }) => id && estilo(id).textDecorationLine === "underline").map(({ id }) => id);

afterEach(async () => {
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("dir");
  await emula();
  await page.viewport(1280, 800);
});

/** Estado → un elemento que está en él y otro que no; la clase va donde pone `X`. */
const ESTADOS: Record<string, [string, string]> = {
  empty: ["<p X></p>", "<p X>Texto</p>"],
  default: ["<input type=checkbox checked X>", "<input type=checkbox X>"],
  optional: ["<input X>", "<input required X>"],
  required: ["<input required X>", "<input X>"],
  "read-only": ["<input readonly X>", "<input X>"],
  "read-write": ["<input X>", "<input readonly X>"],
  "placeholder-shown": ["<input placeholder=Nombre X>", "<input placeholder=Nombre value=Ana X>"],
  checked: ["<input type=checkbox checked X>", "<input type=checkbox X>"],
  indeterminate: ["<progress X></progress>", "<progress value=0.5 X></progress>"],
  "in-range": ["<input type=number max=5 value=3 X>", "<input type=number max=5 value=9 X>"],
  "out-of-range": ["<input type=number max=5 value=9 X>", "<input type=number max=5 value=3 X>"],
  valid: ["<input type=email value=ana@ejemplo.es X>", "<input type=email value=ana X>"],
  invalid: ["<input type=email value=ana X>", "<input type=email value=ana@ejemplo.es X>"],
  open: ["<details open X></details>", "<details X></details>"],
  "aria-busy": ["<p aria-busy=true X></p>", "<p aria-busy=false X></p>"],
  "aria-checked": ["<p aria-checked=true X></p>", "<p aria-checked=mixed X></p>"],
  "aria-current": ["<a aria-current=page X></a>", "<a aria-current=false X></a>"],
  "aria-disabled": ["<p aria-disabled=true X></p>", "<p X></p>"],
  "aria-expanded": ["<p aria-expanded=true X></p>", "<p aria-expanded=false X></p>"],
  "aria-hidden": ["<p aria-hidden=true X></p>", "<p X></p>"],
  "aria-invalid": ["<input aria-invalid=grammar X>", "<input aria-invalid=false X>"],
  "aria-pressed": ["<p aria-pressed=true X></p>", "<p aria-pressed=mixed X></p>"],
  "aria-readonly": ["<p aria-readonly=true X></p>", "<p X></p>"],
  "aria-required": ["<p aria-required=true X></p>", "<p X></p>"],
  "aria-selected": ["<p aria-selected=true X></p>", "<p aria-selected=false X></p>"],
  "aria-[sort=ascending]": ["<p aria-sort=ascending X></p>", "<p aria-sort=none X></p>"],
  "data-activo": ["<p data-activo X></p>", "<p X></p>"],
  "data-[lado=3]": ["<p data-lado=3 X></p>", "<p data-lado=4 X></p>"],
  enabled: ["<input X>", "<input disabled X>"],
  disabled: ["<input disabled X>", "<input X>"],
  inert: ["<p inert X></p>", "<p X></p>"],
};

describe("el estado de un elemento", () => {
  it.each(Object.entries(ESTADOS))("`%s:`, y con `not-`, `has-` y `peer-`", (estado, casos) => {
    pon(
      casos
        .map((html, i) => {
          const caso = i === 0 ? "sí" : "no";
          const con = (clases: string) => html.replace("X", clases);
          return `
            ${con(`id="${caso}" class="${estado}:ig-underline"`)}
            ${con(`id="not-${caso}" class="not-${estado}:ig-underline"`)}
            <div id="has-${caso}" class="has-${estado}:ig-underline">${con("")}</div>
            <div>${con(`class="ig-peer"`)}<b id="peer-${caso}" class="peer-${estado}:ig-underline"></b></div>`;
        })
        .join(""),
    );
    expect(subrayados()).toEqual(["sí", "has-sí", "peer-sí", "not-no"]);
  });

  it("su sitio entre los hermanos", () => {
    for (const [estado, esperados] of Object.entries({
      first: ["a1", "s1"],
      last: ["a4", "s1"],
      only: ["s1"],
      odd: ["a1", "a3", "s1"],
      even: ["a2", "a4"],
      "first-of-type": ["a1", "a2", "s1"],
      "last-of-type": ["a2", "a4", "s1"],
      "only-of-type": ["a2", "s1"],
      "nth-3": ["a3"],
      "nth-[2n+2]": ["a2", "a4"],
      "nth-last-2": ["a3"],
      "nth-of-type-2": ["a3"],
      "nth-last-of-type-3": ["a1"],
    })) {
      const uno = (etiqueta: string, id: string) => `<${etiqueta} id="${id}" class="${estado}:ig-underline"></${etiqueta}>`;
      document.body.replaceChildren();
      pon(`<div>${uno("b", "a1")}${uno("i", "a2")}${uno("b", "a3")}${uno("b", "a4")}</div><div>${uno("b", "s1")}</div>`);
      expect(subrayados(), estado).toEqual(esperados);
    }
  });

  it("`open:` vale para `<details>`, `<dialog>` y lo que se abre con `popover`", () => {
    pon(`
      <details open id="a" class="open:ig-underline"></details>
      <dialog id="b" class="open:ig-underline"></dialog>
      <div popover id="c" class="open:ig-underline"></div>`);
    expect(subrayados()).toEqual(["a"]);
    (elemento("b") as HTMLDialogElement).show();
    elemento("c").showPopover();
    expect(subrayados()).toEqual(["a", "b", "c"]);
  });

  it("con un selector entre corchetes, y uno dentro de otro", () => {
    pon(`
      <div id="a" class="has-[>img]:ig-underline"><img alt=""></div><div id="b" class="has-[>img]:ig-underline"><p><img alt=""></p></div>
      <p id="c" class="not-[.otra]:ig-underline"></p><p id="d" class="otra not-[.otra]:ig-underline"></p>
      <div class="ig-group/fila activa"><b id="e" class="group-[.activa]/fila:ig-underline"></b><b id="f" class="group-[.otra]/fila:ig-underline"></b></div>
      <div class="ig-group" data-estado="abierto"><input checked type="checkbox"><b id="g" class="group-has-checked:ig-underline"></b>
        <b id="h" class="group-data-[estado=abierto]:ig-underline"></b><b id="i" class="group-not-data-[estado=abierto]:ig-underline"></b></div>
      <i class="ig-peer activa"></i><b id="j" class="peer-[.activa]:ig-underline"></b><b id="k" class="not-has-checked:ig-underline"></b>`);
    expect(subrayados()).toEqual(["a", "c", "e", "g", "h", "j", "k"]);
  });

  it("`in-`, dentro de algo que está en él", () => {
    pon(`
      <details open><p id="a" class="in-open:ig-underline"></p></details><details><p id="b" class="in-open:ig-underline"></p></details>
      <fieldset disabled><p><b id="c" class="in-disabled:ig-underline"></b></p></fieldset><b id="d" class="in-disabled:ig-underline"></b>
      <div data-estado="abierto"><b id="e" class="in-data-[estado=abierto]:ig-underline"></b></div>
      <div class="barra"><b id="f" class="in-[.barra]:ig-underline"></b><b id="g" class="in-[.otra]:ig-underline"></b></div>
      <p id="h" aria-busy="true" class="in-aria-busy:ig-underline"></p>`);
    expect(subrayados()).toEqual(["a", "c", "e", "f"]);
  });

  it("`inert:` alcanza a lo que hay dentro", () => {
    pon(`<div inert><p id="a" class="inert:ig-underline"></p></div>`);
    expect(subrayados()).toEqual(["a"]);
  });

  it("`target:` es el destino del `#` de la dirección", () => {
    pon(`<p id="a" class="target:ig-underline"></p><p id="b" class="target:ig-underline"></p>`);
    location.hash = "#b";
    expect(subrayados()).toEqual(["b"]);
    location.hash = "";
  });

  it("`user-invalid:` y `user-valid:` esperan a que alguien escriba", async () => {
    pon(`<input type="email" id="a" class="user-invalid:ig-underline"><input type="email" id="b" class="user-valid:ig-underline">`);
    await userEvent.type(elemento("a"), "ana");
    expect(subrayados()).toEqual([]);
    await userEvent.type(elemento("b"), "ana@ejemplo.es");
    expect(subrayados()).toEqual(["a"]);
    await userEvent.click(elemento("a"));
    expect(subrayados()).toEqual(["a", "b"]);
  });

  it("el puntero y el foco", async () => {
    pon(
      `<div id="fuera" class="focus-within:ig-underline">${["hover", "focus", "focus-visible", "not-hover"]
        .map((estado) => `<button id="${estado}" class="${estado}:ig-underline">${estado}</button>`)
        .join("")}</div>`,
    );
    expect(subrayados()).toEqual(["not-hover"]);
    await userEvent.hover(elemento("hover"));
    expect(subrayados()).toEqual(["hover", "not-hover"]);
    await userEvent.hover(elemento("not-hover"));
    expect(subrayados()).toEqual([]);
    await userEvent.click(elemento("focus"));
    expect(subrayados()).toEqual(["fuera", "focus", "not-hover"]);
    await userEvent.tab();
    expect(subrayados()).toEqual(["fuera", "focus-visible", "not-hover"]);
  });

  it("con el dedo, `hover:` no se queda puesto", async () => {
    pon(["hover", "not-hover", "pointer-fine", "pointer-coarse", "any-pointer-coarse"].map((id) => `<button id="${id}" class="${id}:ig-underline">${id}</button>`).join(""));
    await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: true });
    try {
      // Lo que se toca se queda con `:hover` hasta que se toca otra cosa.
      await userEvent.hover(elemento("hover"));
      expect(elemento("hover").matches(":hover")).toBe(true);
      expect(subrayados()).toEqual(["not-hover", "pointer-coarse", "any-pointer-coarse"]);
    } finally {
      await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: false });
    }
  });

  it("`active:`, `autofill:` y `visited:`, que solo los pone el navegador", async () => {
    pon(`
      <button id="active" class="active:ig-underline">Enviar</button><input id="autofill" class="autofill:ig-underline">
      <a id="visited" href="#" class="ig-block ig-no-underline ig-bg-brand visited:ig-bg-danger">Salas</a>
      <a id="rojo" href="#" class="ig-block ig-no-underline ig-bg-danger">Salas</a>`);
    // `getComputedStyle` no dice de qué color es un enlace visitado: hay que mirarlo.
    const color = async (id: string) => (await fotografiar(elemento(id)))(200, 4);
    expect(subrayados()).toEqual([]);
    expect(await color("visited")).not.toEqual(await color("rojo"));
    // Como en las herramientas de desarrollo, que también dejan ponerlos a mano.
    await cdp().send("DOM.enable");
    await cdp().send("CSS.enable");
    await cdp().send("DOM.getDocument");
    for (const estado of ["active", "autofill", "visited"]) {
      const { result } = await cdp().send("Runtime.evaluate", { expression: `frames[0].document.getElementById("${estado}")` });
      const { nodeId } = await cdp().send("DOM.requestNode", { objectId: result.objectId ?? "" });
      await cdp().send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [estado] });
    }
    expect(subrayados()).toEqual(["active", "autofill"]);
    expect(await color("visited")).toEqual(await color("rojo"));
    await cdp().send("CSS.disable");
    await cdp().send("DOM.disable");
  });
});

describe("`group-` y `peer-`", () => {
  it("con nombre miran solo al suyo", async () => {
    pon(`
      <div class="ig-group/fila" id="fila">
        Fila
        <div class="ig-group" id="celda">
          Celda <b id="a" class="group-hover:ig-underline"></b><b id="b" class="group-hover/fila:ig-underline"></b>
        </div>
      </div>
      <input type="checkbox" checked class="ig-peer/uno"><input type="checkbox" class="ig-peer/dos">
      <b id="c" class="peer-checked/uno:ig-underline"></b><b id="d" class="peer-checked/dos:ig-underline"></b>`);
    expect(subrayados()).toEqual(["c"]);
    await userEvent.hover(elemento("fila"), { position: { x: 2, y: 2 } });
    expect(subrayados()).toEqual(["b", "c"]);
    await userEvent.hover(elemento("celda"));
    expect(subrayados()).toEqual(["a", "b", "c"]);
  });

  it("con `not-` delante, cuando no; tampoco si no hay grupo", async () => {
    const cada = (id: string) => ["group-hover", "peer-checked", "in-open"].map((x) => `<b id="${x}-${id}" class="not-${x}:ig-underline"></b>`).join("");
    pon(`
      ${cada("fuera")}
      <details open class="ig-group" id="grupo"><summary>Grupo</summary><input type="checkbox" checked class="ig-peer">${cada("dentro")}</details>`);
    const fuera = ["group-hover-fuera", "peer-checked-fuera", "in-open-fuera"];
    expect(subrayados()).toEqual([...fuera, "group-hover-dentro"]);
    await userEvent.hover(elemento("grupo"));
    expect(subrayados()).toEqual(fuera);
  });

  it("el propio grupo no cuenta como suyo", () => {
    pon(`<details open id="a" class="ig-group group-open:ig-underline"><summary id="b" class="group-open:ig-underline"></summary></details>`);
    expect(subrayados()).toEqual(["b"]);
  });
});

describe("la pantalla y el contenedor", () => {
  const TODOS = ["max-lg", "max-md", "max-sm", "sm", "md", "lg", "xl", "2xl"];

  it.each([
    [500, ["max-lg", "max-md", "max-sm"]],
    [640, ["max-lg", "max-md", "sm"]],
    [767, ["max-lg", "max-md", "sm"]],
    [768, ["max-lg", "sm", "md"]],
    [1280, ["sm", "md", "lg", "xl"]],
    [1600, ["sm", "md", "lg", "xl", "2xl"]],
  ])("con %i px de ancho", async (ancho, esperados) => {
    await page.viewport(ancho, 800);
    pon(TODOS.map((id) => `<b id="${id}" class="${id}:ig-underline"></b>`).join(""));
    expect(subrayados()).toEqual(esperados);
  });

  it("gana el ancho más ajustado, y un estado gana a cualquier ancho, se escriban como se escriban", () => {
    pon(`
      <p id="a" class="lg:ig-p-3 sm:ig-p-1 min-[900px]:ig-p-8 md:ig-p-2 ig-p-0"></p>
      <p id="b" class="max-2xl:ig-p-1 max-[1400px]:ig-p-2 max-xl:ig-p-3"></p>
      <input id="c" disabled class="disabled:ig-p-5 md:ig-p-2">
      <input id="d" disabled class="md:disabled:ig-p-6 disabled:ig-p-5">
      <input id="e" disabled required class="disabled:ig-p-5 md:required:ig-p-2">`);
    expect(["a", "b", "c", "d", "e"].map((id) => estilo(id).paddingTop)).toEqual(["12px", "8px", "20px", "24px", "20px"]);
  });

  it("con `@`, el ancho es el de la caja que lleva `ig-@container`", () => {
    pon(`
      <div class="ig-@container/ficha" style="width: 600px">
        <div class="ig-@container" style="width: 400px">
          <b id="a" class="@sm:ig-underline"></b><b id="b" class="@md:ig-underline"></b>
          <b id="c" class="@max-md:ig-underline"></b><b id="d" class="@md/ficha:ig-underline"></b>
          <b id="f" class="@min-[410px]:ig-underline"></b><b id="g" class="@min-[410px]/ficha:ig-underline"></b>
        </div>
      </div>
      <b id="e" class="@xs:ig-underline"></b>`);
    expect(subrayados()).toEqual(["a", "c", "d", "g"]);
  });
});

describe("el tema", () => {
  const cada = (id: string) => `<b id="${id}-dark" class="dark:ig-underline"></b><b id="${id}-light" class="light:ig-underline"></b>`;

  it.each(
    ["dark", "light"].flatMap((sistema) =>
      ["sin elegir", "dark", "light"].flatMap((raiz) => (["screen", "print"] as const).map((medio) => [sistema, raiz, medio] as const)),
    ),
  )("sistema %s, página %s, en %s: el mismo que pinta el DS", async (sistema, raiz, medio) => {
    if (raiz !== "sin elegir") document.documentElement.dataset["theme"] = raiz;
    await emula({ "prefers-color-scheme": sistema }, medio);
    pon(`
      <style>[id] { color: light-dark(white, black); }</style>
      ${cada("0")}
      <div data-theme="dark" id="1-dark" class="dark:ig-underline">${cada("2")}
        <div data-theme="light" id="3-light" class="light:ig-underline">${cada("4")}
          <div data-theme="dark" id="5-dark" class="dark:ig-underline">${cada("6")}
            <div data-theme="light">${cada("8")}</div>
          </div>
          <div data-theme="otro">${cada("7")}</div>
        </div>
      </div>`);
    const tema = (id: string) => (estilo(id).color === "rgb(255, 255, 255)" ? "light" : "dark");
    const esperados = [...document.querySelectorAll("[id]")].map(({ id }) => id).filter((id) => id.endsWith(tema(id)));
    expect(esperados.length).toBeGreaterThan(4);
    expect(subrayados()).toEqual(esperados);
  });

  it("gana a la pantalla, y el estado gana a los dos, se escriban como se escriban", async () => {
    await emula({ "prefers-color-scheme": "dark" });
    pon(`
      <p id="a" class="dark:ig-p-2 md:ig-p-1"></p>
      <input id="b" disabled class="disabled:ig-p-3 dark:ig-p-2">
      <input id="c" disabled required class="disabled:ig-p-3 dark:required:ig-p-2">`);
    expect(["a", "b", "c"].map((id) => estilo(id).paddingTop)).toEqual(["8px", "12px", "12px"]);
  });

  it("también a otros elementos", async () => {
    pon(`
      <div data-theme="dark" class="dark:*:ig-underline"><p id="a" data-theme="light"></p></div>
      <div data-theme="dark" class="*:dark:ig-underline"><p id="b"></p><p id="c" data-theme="light"></p></div>
      <div data-theme="dark" class="ig-group" id="grupo">Grupo <b id="d" class="dark:group-hover:ig-underline"></b></div>`);
    expect(subrayados()).toEqual(["a", "b"]);
    await userEvent.hover(elemento("grupo"));
    expect(subrayados()).toEqual(["a", "b", "d"]);
  });
});

describe("el medio", () => {
  it.each([
    ["motion-reduce", "motion-safe", { "prefers-reduced-motion": "reduce" }],
    ["contrast-more", null, { "prefers-contrast": "more" }],
    ["contrast-less", null, { "prefers-contrast": "less" }],
    ["forced-colors", null, { "forced-colors": "active" }],
  ])("`%s:`", async (prefijo, alReves, features) => {
    pon(`<b id="a" class="${prefijo}:ig-underline"></b>${alReves ? `<b id="b" class="${alReves}:ig-underline"></b>` : ""}`);
    expect(subrayados()).toEqual(alReves ? ["b"] : []);
    await emula(features);
    expect(subrayados()).toEqual(["a"]);
  });

  it("lo que ha pedido la persona gana a la pantalla y al tema", async () => {
    await emula({ "prefers-reduced-motion": "reduce", "prefers-color-scheme": "dark" });
    pon(`<b id="a" class="motion-reduce:ig-p-1 md:ig-p-2 dark:ig-p-3"></b>`);
    expect(estilo("a").paddingTop).toBe("4px");
  });

  it("`supports-`", () => {
    pon(`
      <b id="a" class="supports-backdrop-filter:ig-underline"></b><b id="b" class="supports-[display:grid]:ig-underline"></b>
      <b id="c" class="supports-[selector(:open)]:ig-underline"></b><b id="d" class="supports-[display:nada]:ig-underline"></b>
      <b id="e" class="supports-nada:ig-underline"></b>
      <b id="f" class="supports-[(display:grid)and(not(display:nada))]:ig-underline"></b><b id="g" class="supports-[selector(:not(a,b))]:ig-underline"></b>`);
    expect(subrayados()).toEqual(["a", "b", "c", "f", "g"]);
  });

  it("`print:`, `portrait:`, `landscape:`, `pointer-fine:` y `noscript:`", async () => {
    const todos = ["print", "portrait", "landscape", "pointer-fine", "pointer-coarse", "any-pointer-fine", "any-pointer-coarse", "noscript"];
    pon(todos.map((id) => `<b id="${id}" class="${id}:ig-underline"></b>`).join(""));
    expect(subrayados()).toEqual(["landscape", "pointer-fine", "any-pointer-fine"]);
    await page.viewport(400, 800);
    expect(subrayados()).toEqual(["portrait", "pointer-fine", "any-pointer-fine"]);
    await emula({}, "print");
    expect(subrayados()).toContain("print");
  });

  it.each(["", "ltr", "rtl"])("con `<html dir=%j>`, `rtl:` y `ltr:` siguen al `dir` más cercano", (raiz) => {
    if (raiz) document.documentElement.dir = raiz;
    const cada = (id: string) => `<b id="rtl-${id}" class="rtl:ig-underline"></b><b id="ltr-${id}" class="ltr:ig-underline"></b>`;
    pon(`${cada("1")}<div dir="rtl">${cada("2")}<div dir="ltr">${cada("3")}<div dir="rtl">${cada("4")}</div></div></div>`);
    expect(subrayados()).toEqual([`${raiz || "ltr"}-1`, "rtl-2", "ltr-3", "rtl-4"]);
  });

  it("con `not-`, cuando no", async () => {
    pon(["not-print", "not-forced-colors", "not-lg", "not-supports-[display:nada]", "not-supports-[display:grid]"].map((id) => `<b id="${id}" class="${id}:ig-underline"></b>`).join(""));
    expect(subrayados()).toEqual(["not-print", "not-forced-colors", "not-supports-[display:nada]"]);
    await emula({ "forced-colors": "active" }, "print");
    await page.viewport(900, 800);
    expect(subrayados()).toEqual(["not-lg", "not-supports-[display:nada]"]);
  });
});

describe("otros elementos", () => {
  it("`*:` son los hijos y `**:` todo lo de dentro; se leen de izquierda a derecha", () => {
    pon(`
      <div id="a" class="*:ig-underline"><p id="a1"><b id="a2"></b></p></div>
      <div id="b" class="**:ig-underline"><p id="b1"><b id="b2"></b></p></div>
      <div id="c" class="*:last:ig-underline"><p id="c1"></p><p id="c2"></p></div>
      <div id="d" class="last:*:ig-underline"><p id="d1"></p></div>`);
    expect(subrayados()).toEqual(["a1", "b1", "b2", "c2", "d1"]);
  });

  it.each(["*:", "**:", "*:first:", "first:*:", "**:first:", "*:not-last:", "*:[&#b]:", "[.menu_&]:*:", "*:dark:", "dark:first:*:md:"])(
    "lo que un elemento dice de los de dentro con `%s` pierde con lo que dicen ellos",
    (prefijos) => {
      const dentroDe = (suyas: string) =>
        `<div><div class="${prefijos}ig-p-4 ${prefijos}ig-text-tone ${prefijos}ig-tone-danger"><p id="b" class="${suyas}">Uno</p><p></p></div></div>`;
      document.documentElement.dataset["theme"] = "dark";
      pon(`<div class="menu">${dentroDe("")}${dentroDe("ig-p-0 ig-tone-success")}</div>`);
      const vistos = [...document.querySelectorAll("#b")].map((el) => [getComputedStyle(el).padding, getComputedStyle(el).color]);
      expect(vistos).toEqual([["16px", delSistema("var(--ig-danger)")], ["0px", delSistema("var(--ig-success)")]]);
    },
  );

  it("y entre lo que dice de ellos, lo de siempre: gana el estado, también a un componente", () => {
    pon(
      `<div class="*:first:ig-p-2 *:ig-p-4 *:md:ig-p-6"><button id="a" class="ig-btn">Uno</button><button id="b" class="ig-btn">Dos</button></div>`,
      ["ig-btn"],
    );
    expect([estilo("a").padding, estilo("b").padding]).toEqual(["8px", "24px"]);
  });

  it("los pseudoelementos", () => {
    pon(`
      <p id="a" data-after="→" class="before:ig-block before:ig-size-4 after:ig-text-danger first-letter:ig-font-bold first-line:ig-underline">Texto</p>
      <input id="b" type="file" class="file:ig-px-4">
      <ul class="marker:ig-font-bold"><li id="d">Uno</li></ul><div class="selection:ig-underline"><p id="e">Dos</p></div>
      <dialog id="f" class="backdrop:ig-opacity-50"></dialog><details open id="g" class="details-content:ig-p-2">Más</details>`);
    expect([estilo("a", "::before").content, estilo("a", "::before").width, estilo("a", "::after").content]).toEqual(['"" / ""', "16px", '"→" / ""']);
    expect(estilo("g", "::details-content").paddingLeft).toBe("8px");
    expect(estilo("a", "::first-letter").fontWeight).toBe("700");
    expect(estilo("a", "::first-line").textDecorationLine).toBe("underline");
    expect(estilo("b", "::file-selector-button").paddingLeft).toBe("16px");
    expect(estilo("d", "::marker").fontWeight).toBe("700");
    expect(estilo("e", "::selection").textDecorationLine).toBe("underline");
    (elemento("f") as HTMLDialogElement).showModal();
    expect(estilo("f", "::backdrop").opacity).toBe("0.5");
    (elemento("f") as HTMLDialogElement).close();
  });

  it("los que se escriben enteros", async () => {
    await page.viewport(1000, 800);
    pon(`
      <div class="[&>b]:ig-underline [&_i,&_em]:first:ig-underline"><b id="a"></b><p><i id="b"></i><i id="c"></i></p><em id="d"></em></div>
      <div class="lista"><b id="e" class="[.lista_&]:ig-underline"></b></div>
      <b id="f" class="[@media(width>=900px)]:ig-underline"></b><b id="g" class="[@media(width>=1100px)]:ig-underline"></b>
      <b id="h" class="[@media_(width>=900px)_and_(width<1100px)]:ig-underline"></b>
      <b id="i" data-lado="izquierda" class="[&[data-lado=izquierda]]:ig-underline"></b>`);
    expect(subrayados()).toEqual(["a", "b", "e", "f", "h", "i"]);
  });

  it("los que llevan entre comillas algo del idioma de los selectores", () => {
    pon(`
      <b id="a" data-ruta="a&b" class="[&[data-ruta='a&b']]:ig-underline"></b><b id="b" data-ruta="a" class="[&[data-ruta='a&b']]:ig-underline"></b>
      <b id="c" data-ruta="a::b" class="[&[data-ruta='a::b']]:ig-underline"></b><b id="d" data-ruta="a&b" class="data-[ruta=a&b]:ig-underline"></b>
      <a id="e" href="https://ejemplo.es/?a=1&b=2" class="[&[href^='https:'][href*='&b=']]:ig-underline ig-no-underline"></a>
      <div data-ruta="a&b"><b id="f" class="in-data-[ruta='a&b']:ig-underline"></b></div>
      <b id="g" data-ruta="[a=b]:not(p)" class="[&[data-ruta='[a=b]:not(p)']]:ig-underline"></b>`);
    expect(subrayados()).toEqual(["a", "c", "d", "e", "f", "g"]);
  });

  it("el idioma, aunque sean varios o vayan entre comillas", () => {
    pon(`
      <b id="a" lang="es" class="[&:lang(es,en)]:ig-underline"></b><b id="b" lang="en-GB" class="[&:lang('es','en')]:ig-underline"></b>
      <b id="c" lang="fr" class="[&:lang(es,'en')]:ig-underline"></b><b id="d" lang="fr" class="not-[:lang('es','en')]:ig-underline"></b>
      <p lang="en"><b id="e" class="[:lang('en')>&]:ig-underline"></b></p>`);
    expect(subrayados()).toEqual(["a", "b", "d", "e"]);
  });

  it("con un selector que el navegador no entiende, avisa: dentro de un `:is()`, no se notaría", () => {
    const trozos = `.a #id p * mi-caja .-a .menú .🎉 .a.b p.a:hover [data-x] [data-x='3'] [data-x|="a"] [type='a'_i] .a_p .a>p .a_+_p
      P:HOVER:Not(.a) :nth-child(2N+1) :nth-child(ODD) *|p |p [*|a] :state(a) :STATE(--a)
      :not :is :has :lang :nth-child :hover() :first-child() :dir(a_b) :state() :state(a_b) :nth-child(2n_OF_.a) svg|a
      :nth-child(2n+1) :nth-child(-n_+_3) :nth-child(2n_of_.a,p) :nth-child(2n_of.a) :nth-of-type(odd) :not(.a,p) :is(p:hover) :where(:not(.a)) :has(p) :has(>p,+p) :is(:has(p)) :lang(es) :dir(rtl)
      .1a .-1 #1 3 10% .a/b ! $ = ? < | . # : :: - >> >>p p>> , p, ,p () [] [=a] [data-x=] [data-x='a'b] [data-x=='a'] [data-x='a'_s] [1x] [a_b] [data-x]p
      :not() :not(>p) :not(p,) :not(p::before) :nth-child() :nth-child(x) :nth-child(2+1) :nth-child(2nof_p) :nth-of-type(2n_of_p) :has() :has(p>) :has(:has(p)) :not(p)p :not(:hover)p :is(:hover,:focus) :lang() :lang(!)`.split(/\s+/);
    const sitios: [prefijo: (trozo: string) => string, selector: (trozo: string) => string][] = [
      [(uno) => `[${uno}&]`, (uno) => `${uno}.x`],
      [(uno) => `[&_${uno}]`, (uno) => `.x ${uno}`],
      [(uno) => `[&:not(${uno})]`, (uno) => `.x:not(${uno})`],
      [(uno) => `not-[${uno}]`, (uno) => `:not(${uno})`],
      [(uno) => `group-[${uno}]`, (uno) => `:not(${uno})`],
      [(uno) => `has-[${uno}]`, (uno) => `:has(${uno})`],
    ];
    const seEntiende = (selector: string) => {
      try {
        document.createDocumentFragment().querySelector(selector);
        return true;
      } catch {
        return false;
      }
    };
    const nombres = sitios.flatMap(([prefijo]) => trozos.map((uno) => `${prefijo(uno)}:ig-flex`));
    // Se entienden, pero hablarían de cualquier `<p>` de la página o, un `:has()` dentro de otro, de ninguno.
    const noSalen = new Set(["[p,&]:ig-flex", "[&_,p]:ig-flex", "has-[:is(:has(p))]:ig-flex"]);
    // `OF` sale en minúsculas: en mayúsculas, Chrome no lo entiende.
    const valen = sitios.flatMap(([, selector]) => trozos.map((uno) => seEntiende(selector(uno.replaceAll("_", " ").replace(" OF ", " of ")))));
    const { unknown } = generate(new Set(nombres), { standalone: false });
    expect(nombres.filter((nombre) => !unknown.has(nombre))).toEqual(nombres.filter((nombre, i) => valen[i] && !noSalen.has(nombre)));
  });

  it("los que no nombran la clase donde hace falta alcanzarían a cualquiera, y no salen", () => {
    const { container } = render(<div><div><b /></div></div>);
    const trozos = ["&", "&,div", "div,&", "&_div", "div_&,div", "div:has(&)", ":not(&)", ":is(&,div)", ":where(&,&_div)", ":is(:is(div,&),&)"];
    const funciones = [":is(…)", ":where(…)", ":not(…)", ":has(…)", ":has(>…)", ":nth-child(n_of_…)", ":nth-last-child(1_of_…)"];
    const sitios = ["…", "div…", "…_b", "…>&", "&,…", "&…", "…::before"];
    const todos = funciones.flatMap((una) => trozos.flatMap((uno) => sitios.map((sitio) => sitio.replace("…", una.replace("…", uno)))));
    const selectores = todos.filter((uno) => !/:has.*:has/.test(uno));
    /** Si alcanza a alguien donde nadie lleva la clase. */
    const alcanza = (selector: string) => container.querySelector(selector.replace("::before", "").replaceAll("_", " ").replaceAll("&", ".nadie")) !== null;
    const { unknown } = generate(new Set(selectores.map((uno) => `[${uno}]:ig-flex`)), { standalone: false });
    const [salen, noSalen] = [false, true].map((falta) => selectores.filter((uno) => unknown.has(`[${uno}]:ig-flex`) === falta)) as [string[], string[]];
    expect(salen.length).toBeGreaterThan(100);
    expect(salen.filter(alcanza)).toEqual([]);
    // `:not(:not(&))` es `&`, pero no hay por qué escribirlo.
    expect(noSalen.filter((uno) => !alcanza(uno) && !uno.includes(":not("))).toEqual([]);
  });

  it("detrás de un pseudoelemento, solo admite lo que puede ir", () => {
    const trozos = `::before ::before::marker ::before:hover ::before::after ::after:not(.a) ::marker ::marker:hover ::placeholder:focus ::selection:hover
      ::first-letter::before ::first-letter:state(a) ::highlight(a) ::highlight ::highlight(a_b) ::part(a) ::part(a_b) ::part(a,b) ::part ::part(a):hover ::part(a):not(.a) ::part(a):not(:hover) ::part(a):is(:hover,:focus) ::part(a):checked ::part(a):first-child ::part(a)::before
      ::part(a)::before:hover ::slotted(p) ::slotted(p):hover ::slotted(p)::before ::slotted(p_b) ::file-selector-button:hover ::file-selector-button:not(:focus) ::file-selector-button:checked
      ::details-content:hover ::-webkit-scrollbar-thumb:hover ::-webkit-scrollbar-button:vertical:start ::-webkit-scrollbar:focus :horizontal ::column::scroll-marker ::scroll-marker:target-current ::view-transition ::view-transition:only-child ::view-transition-group(a) ::view-transition-group(*.a):only-child
      ::view-transition-group(a_b) ::view-transition-group ::view-transition(a) ::scroll-button(*):disabled ::picker(select) ::cue ::cue(b) :part(a) :slotted(p) ::not(p) ::lang(es)`.split(/\s+/);
    const nombres = trozos.map((uno) => `[&${uno}]:ig-flex`);
    const valen = trozos.map((uno) => CSS.supports(`selector(p${uno.replaceAll("_", " ")})`));
    // Estos dos valen, pero Lightning CSS no los entiende, y pararía la compilación.
    const noSalen = new Set(["[&::before::marker]:ig-flex", "[&:horizontal]:ig-flex"]);
    const { unknown } = generate(new Set(nombres), { standalone: false });
    expect(nombres.filter((nombre) => !unknown.has(nombre))).toEqual(nombres.filter((nombre, i) => valen[i] && !noSalen.has(nombre)));
  });

  it("con una condición que no se cumple nunca, también", () => {
    const trozos = `(width) (width>=1px) (1px<=width) (1px<width<=9px) (9px>=width>1px) (min-width:0) (max-width:1px) (width>=calc((1px_+_1px)*2)) (aspect-ratio>1/99) (min-resolution:1dppx) (hover) ((width))
      not_(width) (width)_and_(hover) (width)_or_(hover)_or_(color) (width)_and_(not_(hover)) ((width)_or_(hover))_and_(color)
      (width=>1px) (width==1px) (width>_=1px) (width>=1) (width:16/9) (min-width:1) (min-width) (min-width>=1px) (1px<width>2px) (1px<2px) (width:) (>1px) () width>=1px width(1px)
      (width>=.5rem) (width>=1e3px) (width<=-1px) (width>=0.0) (height>=100dvh) (width>=10cqi) (WIDTH>=1PX) (1PX<Width) (color>=8) (min-color:8) (resolution>=2x) (max-resolution:96dpi) (aspect-ratio>=1.5)
      (grid:0) (width>=min(1px,2rem)) (width>=clamp(1px,2px,3px)) (width>=round(1px,2px)) (width>=calc(2*min(1px,2px)_+_1px)) (-webkit-min-device-pixel-ratio:1.5) (-webkit-device-pixel-ratio>=1.5)
      (width>=12.3.4px) (width>=1quux) (width>=12.px) (width>=50fr) (width>=1s) (width>=1px_2px) (color>=1.5) (color>=1px) (resolution>=2) (resolution>=2px) (aspect-ratio:16/9px) (aspect-ratio:16/)
      (-webkit-min-device-pixel-ratio) (-webkit-max-device-pixel-ratio<1.5) (1.5<=-webkit-min-device-pixel-ratio) (min--webkit-device-pixel-ratio:1.5) (-o-min-device-pixel-ratio:1)
      (grid:2) (min-grid:1) (inline-size>=1px) (min-hover:hover) (width>=calc()) (width>=calc(1)) (width>=calc(1px_2px)) (width>=calc(1px_+_2)) (width>=min(1px,2)) (width>=clamp(1px,2px)) (width>=otra(1px))
      (width>=(1px)) (width>=calc(1px)*2) (width>=-calc(1px)) (width>=var(--ancho)) (width>=calc((var(--ancho)_+_1)*1px)) (min-width:50%) (width>=1_px) (width>=height) (min-resolution:1) (orientation=landscape) (width>=1px_and_hover)
      (width)_(hover) (width)_and (width)_or_(hover)_and_(color) not_(width)_and_(hover) (width)_no_(hover) (width)_screen (hover:'hover') (width>='1px') 'screen'`.split(/\s+/);
    // Se cumple ella o se cumple la contraria. Con una mal escrita, ninguna.
    const seEntiende = (media: string) => matchMedia(media).matches || matchMedia(`not (${media})`).matches;
    const nombres = trozos.map((uno) => `[@media_${uno}]:ig-flex`);
    const valen = trozos.map((uno) => seEntiende(uno.replaceAll("_", " ")));
    const { unknown } = generate(new Set(nombres), { standalone: false });
    expect(nombres.filter((nombre) => !unknown.has(nombre))).toEqual(nombres.filter((_, i) => valen[i]));
  });

  it("un pseudoelemento, con uno o dos `:`, suyo o de cualquiera de dentro", () => {
    pon(`<p id="a" class="[&:before]:ig-pl-2 [&::after]:ig-pl-3 [&_::before]:ig-pl-4"><b id="b"></b></p>`);
    expect([estilo("a", "::before"), estilo("a", "::after"), estilo("b", "::before")].map(({ paddingLeft }) => paddingLeft)).toEqual(["8px", "12px", "16px"]);
  });
});

it("las que no están en la hoja, con prefijo y sin él", () => {
  pon(`
    <p id="a" class="ig-p-13 ig-px-2 sm:ig-mt-9.25"></p>
    <p id="b" style="--ig-acme: #0000ff" class="ig-bg-acme ig-text-acme/50"></p>
    <div style="width: 700px"><p id="c" class="ig-w-3/7 ig-aspect-3/2"></p></div>`);
  // `ig-px-2` está en `utilities.css`, que se carga antes, y aun así le gana a `ig-p-13`.
  expect([estilo("a").paddingTop, estilo("a").paddingLeft, estilo("a").marginTop]).toEqual(["52px", "8px", "37px"]);
  expect([estilo("b").backgroundColor, estilo("b").color]).toEqual(["rgb(0, 0, 255)", "color(srgb 0 0 1 / 0.5)"]);
  expect([estilo("c").width, estilo("c").height]).toEqual(["300px", "200px"]);
});

it("el color de un componente, con prefijo y sin él", async () => {
  document.documentElement.dataset["theme"] = "dark";
  const html = `
    <button id="a" class="ig-btn ig-tone-danger disabled:ig-tone-neutral" disabled>Eliminar</button>
    <button id="a-gris" class="ig-btn" disabled>Eliminar</button>
    <button id="b" class="ig-btn ig-tone-brand hover:ig-tone-danger">Enviar</button>
    <button id="b-rojo" class="ig-btn ig-tone-danger">Enviar</button>
    <div style="--ig-acme: #0000ff; --ig-text-on-acme: #ffffff">
      <b id="c" class="ig-badge ig-tone-brand dark:ig-tone-acme">Nuevo</b>
      <b id="d" class="ig-badge md:ig-tone-acme">Nuevo</b>
      <b id="e" class="ig-badge ig-tone-acme">Nuevo</b>
    </div>`;
  pon(html, ["ig-btn", "ig-badge"]);
  const colores = (id: string) => [estilo(id).backgroundColor, estilo(id).color, estilo(id).opacity];
  expect(colores("a")).toEqual(colores("a-gris"));
  expect(colores("b")).not.toEqual(colores("b-rojo"));
  await userEvent.hover(elemento("b"));
  await expect.poll(() => colores("b")).toEqual(colores("b-rojo"));
  for (const id of ["c", "d", "e"]) expect(colores(id)).toEqual(["rgb(0, 0, 255)", "rgb(255, 255, 255)", "1"]);
  await page.viewport(700, 800);
  expect(colores("d")).not.toEqual(colores("e"));
});

describe.each(["light", "dark"])("los ocho colores de la paleta, por su nombre, en el tema %s", (tema) => {
  const OCHO = ["vitreus", "axis", "laurus", "rutilus", "malum", "kobalium", "cinis", "fundus"];

  it("son el color de un componente, y lo de encima se lee", () => {
    document.documentElement.dataset["theme"] = tema;
    pon(OCHO.map((color) => `<button id="${color}" class="ig-btn ig-tone-${color}">Enviar</button>`).join(""), ["ig-btn"]);
    for (const color of OCHO) {
      expect.soft(estilo(color).backgroundColor, color).toBe(delSistema(`var(--ig-${color})`));
      expect.soft(contrasteDelTexto(elemento(color)), color).toBeGreaterThan(7);
    }
  });

  it("y con los colores del sistema, también", async () => {
    document.documentElement.dataset["theme"] = tema;
    await emula({ "forced-colors": "active" });
    // Sin que el navegador los fuerce: lo que se mira es lo que dicen las variables.
    pon(OCHO.map((color) => `<p id="${color}" class="ig-forced-color-adjust-none ig-bg-${color} ig-text-on-${color}">Texto</p>`).join(""));
    for (const color of OCHO) expect.soft(contrasteDelTexto(elemento(color)), color).toBeGreaterThan(4.5);
    expect([estilo("cinis").backgroundColor, estilo("fundus").backgroundColor]).toEqual(["CanvasText", "Canvas"].map(delSistema));
  });
});

it("el interlineado, la duración y la curva mandan también si lo demás lleva prefijo", () => {
  pon(`
    <p id="a" class="ig-leading-loose sm:ig-text-6xl">Texto</p>
    <p id="b" class="ig-leading-7 sm:ig-text-fluid-sm">Texto</p>
    <p id="c" class="ig-duration-700 ig-ease-linear sm:ig-transition-opacity">Texto</p>
    <p id="d" class="sm:ig-text-6xl sm:ig-transition-opacity">Texto</p>`);
  const { lineHeight, fontSize } = estilo("a");
  expect(parseFloat(lineHeight)).toBe(2 * parseFloat(fontSize));
  expect(estilo("b").lineHeight).toBe("28px");
  expect([estilo("c").transitionDuration, estilo("c").transitionTimingFunction]).toEqual(["0.7s", "linear"]);
  expect([estilo("d").transitionDuration, estilo("d").transitionTimingFunction]).toEqual(["0.15s", "ease"]);
  expect(estilo("d").lineHeight).toBe(estilo("d").fontSize);
});

it("`starting:` es de donde sale la transición al aparecer", async () => {
  pon(`<p id="a" class="ig-transition-opacity ig-duration-500 starting:ig-opacity-0">Texto</p>`);
  expect(Number(estilo("a").opacity)).toBeLessThan(0.5);
  await expect.poll(() => estilo("a").opacity).toBe("1");
});
