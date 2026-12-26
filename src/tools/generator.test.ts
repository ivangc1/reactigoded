// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { transformSync } from "esbuild";
import postcss from "postcss";
import { describe, expect, it } from "vitest";
import { createGenerator } from "./generator.ts";

const read = (sheet: string) => readFileSync(resolve(import.meta.dirname, `../styles/igoded-${sheet}.css`), "utf8");
const tokens = read("tokens");

const small = createGenerator({
  tokens,
  utilities: `
    @property --ig-giro { syntax: "*"; inherits: false; }
    @property --ig-otra { syntax: "*"; inherits: false; }
    /* .ig-comentada { color: red; } */
    .ig-uno, .ig-dos { color: red; }
    .ig-hijos > * + * { margin: 0; }
    :where(.ig-suave) { margin: 0; }
    .ig-marca::marker { color: red; }
    .ig-foco:focus-visible { outline: none; }
    .ig-ancho { width: 100%; }
    @media print { .ig-ancho { width: auto; } }
    .ig-gira { --ig-giro: "}"; animation: ig-giro 1s; }
    .ig-w-1\\/2 { width: 50%; }
    @keyframes ig-giro { to { rotate: 1turn; } }
  `,
});
/** Sin las `@property` ni las animaciones. */
const css = (...names: string[]) => small.generate(names).css.replace(/^@(?:property|keyframes) .*\n/gm, "");

describe("de una clase, su CSS", () => {
  it("sin prefijo es la de la hoja", () => {
    expect(css("ig-uno")).toBe(".ig-uno { color: red; }\n");
  });

  it("con prefijo, el estado va en la clase y lo que la sigue se queda detrás", () => {
    expect(css("focus:ig-hijos")).toBe(".focus\\:ig-hijos:focus > * + * { margin: 0; }\n");
    expect(css("focus:ig-suave")).toBe(":where(.focus\\:ig-suave:focus) { margin: 0; }\n");
    expect(css("focus:ig-marca")).toBe(".focus\\:ig-marca:focus::marker { color: red; }\n");
    expect(css("hover:ig-foco")).toContain(".hover\\:ig-foco:hover:focus-visible {");
  });

  it("lo que un elemento dice de sus hijos pesa lo que una clase, con estado o sin él", () => {
    expect(css("*:ig-uno")).toBe(":is(.\\*\\:ig-uno > *) { color: red; }\n");
    expect(css("*:focus:ig-uno")).toBe(":where(:is(.\\*\\:focus\\:ig-uno > *):focus):is(*, .\\*\\:focus\\:ig-uno) { color: red; }\n");
    expect(css("focus:*:ig-marca")).toBe(":where(:is(.focus\\:\\*\\:ig-marca:focus > *)):is(*, .focus\\:\\*\\:ig-marca)::marker { color: red; }\n");
  });

  it("conserva las reglas `@` que ya tenía", () => {
    expect(css("md:ig-ancho")).toBe(
      [
        "@media (width >= 48rem) {",
        "  .md\\:ig-ancho { width: 100%; }",
        "  @media print {",
        "    .md\\:ig-ancho { width: auto; }",
        "  }",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("escapa lo que un selector no admite, y no toca las tildes", () => {
    expect(css("2xl:ig-w-1/2")).toContain(String.raw`  .\32 xl\:ig-w-1\/2 { width: 50%; }`);
    // La `ú`, en una letra o en dos. En «เมนู», «menú» en tailandés, la última vocal va debajo de la letra: es otro carácter.
    for (const menu of ["menú", "menu\u0301", "เมนู"]) {
      expect(css(`focus:group-focus/${menu}:ig-uno`)).toContain(`group-focus\\/${menu}\\:ig-uno:focus:is(:where(.ig-group\\/${menu}):focus *)`);
    }
  });

  it("entre corchetes, `_` es un espacio, `\\_` un guion bajo, y las comillas sobran o no", () => {
    expect(css(String.raw`[.barra\_abierta_&]:ig-uno`)).toMatch(/^:is\(\.barra_abierta \S+\) \{/);
    expect(css("[&[title='a,_b']]:ig-uno")).toContain("[title='a, b']) {");
    for (const name of ["data-[n=3]:ig-uno", "data-[n='3']:ig-uno", "[&[data-n=3]]:ig-uno", "not-[[data-n=3]]:ig-uno", "[&:not([data-n=3])]:ig-uno"]) {
      expect(css(name)).toMatch(/\[data-n=(["'])3\1\]\)* \{/);
    }
    expect(css("[&[data-n=a_b]]:ig-uno")).toContain('[data-n="a b"]) {');
    // Lo de detrás dice si cuentan las mayúsculas, y no es parte del valor.
    for (const sign of ["i", "I", "s", "S"]) {
      expect(css(`[&[type=button_${sign}]]:ig-uno`)).toContain(`[type="button" ${sign}]) {`);
      expect(css(`[&[type='button'_${sign}]]:ig-uno`)).toContain(`[type='button' ${sign}]) {`);
      expect(css(`data-[tipo=a_${sign}]:ig-uno`)).toContain(`[data-tipo="a" ${sign}] {`);
    }
    expect(css("[&[type=button_x]]:ig-uno")).toContain('[type="button x"]) {');
  });

  it("escribe de otra forma lo que CSS admite y algún navegador no: varios idiomas, o entre comillas", () => {
    expect(css("[&:lang(es,'en-GB')]:ig-uno")).toMatch(/^:is\(\S+:is\(:lang\(es\), :lang\(en-GB\)\)\) \{/);
    expect(css("[&:lang(_'*-MX'_)]:ig-uno")).toContain(String.raw`:lang(\*-MX)) {`);
    expect(css("not-[:lang('es')]:ig-uno")).toContain(":not(:lang(es))");
    // Y estos, tal cual: en Chrome aún no están.
    for (const own of [":heading(1,2)", ":current(p)"]) expect(css(`[&${own}]:ig-uno`)).toContain(`${own}) {`);
  });

  it("con el dedo no hay puntero encima, por muchas veces que se pregunte", () => {
    expect(css("not-[a:hover,b:hover]:ig-uno")).toMatch(/@media not \(hover: hover\) \{\s*\S+:not\(a:hover:not\(\*\),b:hover:not\(\*\)\) \{/);
    // Estos no son `:hover`.
    for (const other of [":hovercard", ":hover😀"]) {
      expect(css(`not-[${other}]:ig-uno`)).toContain(`:not(${other}) {`);
      expect(css(`not-[${other}]:ig-uno`)).not.toContain("@media");
    }
  });

  it("da igual que el selector lleve mayúsculas", () => {
    expect(css("[&:NOT(.Abierta):Hover]:ig-uno")).toContain(":not(.Abierta):hover) {");
    expect(css("[&:BEFORE]:ig-uno")).toMatch(/^\S+::before \{/);
    expect(css("[&::part(Uno)]:ig-uno")).toContain("::part(Uno) {");
    expect(css("[&:dir(RTL)]:ig-uno")).toContain(":dir(RTL)) {");
    // Con `OF`, Chrome no lo entendería.
    for (const name of ["[&:nth-child(2n_OF_P)]:ig-uno", "nth-[2n_OF_P]:ig-uno"]) expect(css(name)).toContain(":nth-child(2n of P)");
    expect(css("nth-last-[2_of_[title='uno_OF_dos']]:ig-uno")).toContain(":nth-last-child(2 of [title='uno OF dos'])");
    // Este nombre no es de CSS: es de quien se lo ha inventado.
    expect(css("[&:--Abierta]:ig-uno")).toContain(":--Abierta) {");
  });

  it("en una condición pone los espacios que pide CSS", () => {
    expect(css("[@media(hover)and(not(width<900px))]:ig-uno")).toContain("@media(hover) and (not (width<900px)) {");
    expect(css("[@MEDIA(WIDTH>=900PX)AND(HOVER)]:ig-uno")).toContain("@MEDIA(WIDTH>=900PX) AND (HOVER) {");
    expect(css("[@media(width<calc((40rem+1px)*2-1px))]:ig-uno")).toContain("@media(width<calc((40rem + 1px)*2 - 1px)) {");
    expect(css("[@media(min-width:calc(2*-1e+3px))]:ig-uno")).toContain("@media(min-width:calc(2*-1e+3px)) {");
    expect(css("[@supports(width:calc(1px_+_var(--a-1)))]:ig-uno")).toContain("@supports(width:calc(1px + var(--a-1))) {");
    expect(css("[@container_ficha(width>=400px)]:ig-uno")).toContain("@container ficha (width>=400px) {");
    expect(css("[@container_ficha(calc(1rem+1px)<width)]:ig-uno")).toContain("@container ficha (calc(1rem + 1px)<width) {");
    expect(css("[@container_ficha(not(orientation:portrait))]:ig-uno")).toContain("@container ficha (not (orientation:portrait)) {");
    expect(css("[@container_style(--tema:var(--otro))]:ig-uno")).toContain("@container style(--tema:var(--otro)) {");
    expect(css("[@container_style((--a:1)and(not(--b:(2))))]:ig-uno")).toContain("@container style((--a:1) and (not (--b:(2)))) {");
    expect(css("[@container_scroll-state((stuck:top)or(stuck:bottom))]:ig-uno")).toContain(
      "@container scroll-state((stuck:top) or (stuck:bottom)) {",
    );
  });

  it("en una condición se puede hacer cualquier cuenta", () => {
    for (const own of [
      "abs(-900px)",
      "calc(2/3*60rem)",
      "calc(1rem*pow(1.25,3))",
      "calc(1rem*sin(45deg) + 1px)",
      "calc(100vw - (1rem + 2px))",
      "calc((1px + 2rem)*2 + 1vw)",
      "clamp(20rem,50vw,900px)",
      "hypot(3rem,4rem)",
      "MAX(20rem,min(50vw,40rem))",
      "round(up,10vw,1rem)",
    ]) {
      for (const at of ["@media", "@container"]) expect(css(`[${at}(width>=${own.replaceAll(" ", "_")})]:ig-uno`)).toContain(`(width>=${own}) {`);
    }
    expect(css("[@media(aspect-ratio>=calc(4/3))]:ig-uno")).toContain("(aspect-ratio>=calc(4/3)) {");
    // Un cero no necesita unidad, se escriba como se escriba.
    for (const zero of ["0", "-0.0", ".0e1", "0e0"]) expect(css(`[@media(width>=${zero})]:ig-uno`)).toContain(`(width>=${zero}) {`);
    // Con ese espacio, a Lightning CSS se le atraganta.
    expect(css("[@media(width>=mod(9px_,_2px))]:ig-uno")).toContain("(width>=mod(9px, 2px)) {");
    expect(css("[@container_style(--a:b_,c+1)and(width>=calc(1rem+1px))]:ig-uno")).toContain("style(--a:b ,c+1) and (width>=calc(1rem + 1px)) {");
  });

  it("entre comillas, `&`, `:` y `=` son letras: van por su código, para que nadie las tome por parte del selector", () => {
    expect(css("[&[title='a&b::c']]:ig-uno")).toContain(String.raw`ig-uno[title='a\26 b\3a \3a c']) {`);
    expect(css("[&[title=':hover']::before]:ig-uno")).toContain(String.raw`ig-uno[title='\3a hover'])::before {`);
    for (const name of ["data-[estado=a&b:hover]:ig-uno", "data-[estado='a&b:hover']:ig-uno"]) {
      expect(css(name)).toMatch(/^\.\S+\[data-estado=(["'])a\\26 b\\3a hover\1\] \{/);
    }
    expect(css("[&[href=https://a.es/?b&c]]:ig-uno")).toContain(String.raw`ig-uno[href="https\3a //a.es/?b\26 c"]) {`);
    expect(css("data-[estado=a:before]:ig-uno")).toContain(String.raw`[data-estado="a\3a before"] {`);
    expect(css("group-[[title='a&b']]:ig-uno")).toContain(String.raw`:is([title='a\26 b'])`);
    // Lo de dentro no es un atributo al que le falten las suyas.
    expect(css("[&[title='[a=b]']]:ig-uno")).toContain(String.raw`ig-uno[title='[a\3d b]']) {`);
  });

  it("el elemento puede ir dentro de otro selector, si ahí hace falta", () => {
    for (const own of [":is(&,& p)", ".menu:has(&)", ":nth-child(2 of &)", ":is(nav,.menu) &", ":not(&) &"]) {
      const name = `[${own.replaceAll(" ", "_")}]:ig-uno`;
      expect(does(name)).toBe(`:is(${own.replaceAll("&", ".X")}) { color: red; }\n`);
    }
  });

  it("un pseudoelemento escrito a mano va detrás de todo, también con un solo `:`", () => {
    for (const name of ["[&:hover::before]:ig-uno", "[&:hover:before]:ig-uno"]) expect(css(name)).toMatch(/^:is\(\S+:hover\)::before \{/);
    expect(css("[&_::before]:ig-uno")).toMatch(/^:is\(\S+ \*\)::before \{/);
    expect(css("[&::part(uno_dos):hover]:ig-uno")).toContain("::part(uno dos):hover {");
  });

  it("una condición puede llevar una dirección", () => {
    for (const own of ["@supports(background:url(a.png))", "@container_style(--fondo:url(/img/a.png))", "@container_style(--fondo:url(#a))"]) {
      expect(css(`[${own}]:ig-uno`)).toContain(`${own.replace("_", " ")} {`);
    }
    // Entre comillas, los dos puntos van por su código.
    expect(css("[@container_style(--fondo:url('https://a.b/c.png'))]:ig-uno")).toContain(String.raw`url('https\3a //a.b/c.png')) {`);
  });

  it("admite las condiciones que solo entiende un navegador", () => {
    for (const own of ["-webkit-transform-3d:1", "-webkit-min-device-pixel-ratio:1.5", "min--moz-device-pixel-ratio:1.5", "-ms-high-contrast:active"]) {
      expect(css(`[@media(${own})]:ig-uno`)).toContain(`@media(${own}) {`);
    }
  });

  it("un contenedor puede llevar cualquier nombre, menos las palabras que se guarda CSS", () => {
    expect(css("ig-@container/ficha")).toBe(String.raw`.ig-\@container\/ficha { container: ficha / inline-size; }` + "\n");
    expect(css("@md/ficha:ig-uno")).toContain("@container ficha (width >= 28rem) {");
    expect(css("@3xs:ig-uno")).toContain("@container (width >= 16rem) {");
    // `@container not (width >= 28rem)` es lo contrario, y con `default` no se cumpliría nunca.
    const reserved = ["ig-@container/none", "@md/not:ig-uno", "@md/Default:ig-uno", "[@container_unset(width>1px)]:ig-uno"];
    expect([...small.generate(reserved).unknown.keys()]).toEqual(reserved);
    expect(css("@md/notas:ig-uno")).toContain("@container notas (width >= 28rem) {");
  });

  it("junta las que dicen lo mismo", () => {
    expect(css("ig-dos", "ig-uno")).toBe(".ig-dos, .ig-uno { color: red; }\n");
  });

  it("trae las `@property` y las animaciones que usa, y ninguna más", () => {
    const { css: whole } = small.generate(["ig-gira", "ig-uno"]);
    expect(whole).toContain('@property --ig-giro { syntax: "*"; inherits: false; }');
    expect(whole).toContain("@keyframes ig-giro { to { rotate: 1turn; } }");
    expect(whole).not.toContain("--ig-otra");
    expect(small.generate(["ig-uno"]).css).not.toContain("ig-giro");
  });

  it("dice qué parte del nombre no conoce", () => {
    const { css: nothing, unknown } = small.generate(["ig-unoo", "md:ig-unoo", "hovr:ig-uno", "ig-comentada"]);
    expect(nothing).toBe("");
    expect([...unknown]).toEqual([
      ["ig-unoo", "ig-unoo"],
      ["md:ig-unoo", "ig-unoo"],
      ["hovr:ig-uno", "hovr:"],
      ["ig-comentada", "ig-comentada"],
    ]);
  });
});

/** Las reglas de una clase, sin su nombre: para comparar lo que hacen dos prefijos. */
const does = (name: string) => css(name).replaceAll(name.replace(/[^\w-]/g, String.raw`\$&`), "X");

it.each([
  ["not-md", "max-md"],
  ["not-max-md", "md"],
  ["not-min-[900px]", "max-[900px]"],
  ["not-@md/ficha", "@max-md/ficha"],
  ["not-dark", "light"],
  ["not-rtl", "ltr"],
  ["not-motion-safe", "motion-reduce"],
  ["not-portrait", "landscape"],
])("`%s:` es `%s:`", (one, other) => {
  expect(does(`${one}:ig-uno`)).toBe(does(`${other}:ig-uno`));
});

it.each([
  // Se cumplen siempre: `<html>` es un primer hijo, y el puntero está siempre encima de él.
  ["in-hover:"],
  ["in-first:"],
  // Uno de los dos selectores hablaría de cualquier imagen de la página.
  ["[&>svg,img]:"],
  ["[p]:"],
  ["[:is(&,img)]:"],
  ["[:-webkit-any(&,img)]:"],
  ["[&_b,:nth-child(2_of_&,img)]:"],
  // Y este, de cualquiera que no lleve la clase.
  ["[:not(&)]:"],
  // El navegador los entiende, pero serían otra clase, `.ig-unop`, y un `:has()` que no se cumple nunca.
  ["[&p]:"],
  ["[&:has(:is(:has(p)))]:"],
  // Un pseudoelemento no tiene nada dentro, y con dos selectores no se sabe de cuál es. Tampoco lleva la clase.
  ["[&::slotted(&)]:"],
  ["[.barra::before_&]:"],
  ["[&::before_p]:"],
  ["[&::before:hover]:"],
  ["[&:is(p::before)]:"],
  ["[&::before,&::after]:"],
  ["[&,p&::before]:"],
  ["not-[::before]:"],
  ["has-[p:before]:"],
  ["[&::before::after]:"],
  ["[&::marker:hover]:"],
  ["[&::slotted(p):hover]:"],
  ["[&::before(p)]:"],
  ["[&_:is(:hover)p]:"],
  // Les falta algo entre los paréntesis, o no es lo que piden.
  ["[&:not]:"],
  ["[&:hover()]:"],
  ["[&:not(:is)]:"],
  ["[&:dir(derecha)]:"],
  ["[&:host(.a,.b)]:"],
  ["[&:heading(h1)]:"],
  ["[&:lang('')]:"],
  ["[&::part(a,b)]:"],
  ["[&::cue(b,i)]:"],
  ["[&:part(a)]:"],
  ["[&::not(p)]:"],
  ["[&::url(a)]:"],
  // O les sobran.
  ["[&:first-child(2)]:"],
  ["not-[:hover(p)]:"],
  // No dicen cuáles de los hermanos.
  ["nth-[2+1]:"],
  ["nth-[2nof_p]:"],
  ["nth-of-type-[2n_of_p]:"],
  // No se cumplirían nunca, y el navegador no lo dice.
  ["[@media(width=>900px)]:"],
  ["[@media(min-width:900)]:"],
  ["[@media(width>=var(--ancho))]:"],
  ["[@media_(hover)_screen]:"],
  ["[@media]:"],
  ["[@supports(grid)]:"],
  ["supports-[display:]:"],
  ["[@container(400px<width>900px)]:"],
  ["[@container(color)]:"],
  ["[@container_ficha(12.3.4px<width)]:"],
  ["[@container_otra(1)]:"],
  // Estas valen en Chrome, pero con Vite 8 pararían la compilación.
  ["[@container_anchored(fallback:flip-block)]:"],
  ["[@container(width>1px),(height>1px)]:"],
  ["[@container_style(--ancho>1px)]:"],
  ["[@container_style(--fondo:url(a.png))]:"],
  ["[@media(width>=calc(1px/0))]:"],
  ["[@media(width>=calc(1px/sqrt(4)))]:"],
  ["[@media(width>=calc(1px*sign(1rem-16px)))]:"],
  // Con esta, además, se cae sin decir nada.
  ["[@media(width>=calc((100vw-2rem)-(1em+2px)))]:"],
  // Y estas, en ninguno.
  ["[@media(-webkit-min-device-pixel-ratio>=2)]:"],
  ["[@media(-moz-min-device-pixel-ratio:1)]:"],
  ["[@media(width>=abs())]:"],
  ["[@media(width>=round())]:"],
  ["[@media(width>=abs(1px,2px))]:"],
  ["[@media(width>=mod(9px,2))]:"],
  ["[@media(width>=round(arriba,9px,2px))]:"],
  ["[@media(width>=sqrt(4))]:"],
  ["[@media(width>=calc(1px*2px))]:"],
  ["[@container(width>=sqrt(1px))]:"],
  ["[@container(aspect-ratio>=abs(1px))]:"],
  ["[@container_style()]:"],
  ["[@container_style(--ancho:1px!)]:"],
  ["[@container_scroll-state(stuck:1)]:"],
  ["[@supports_url(a)]:"],
  ["[@supports(background:url(a_b.png))]:"],
  ["[@supports_selector(url(a_b.png))]:"],
  ["[@container_'ficha'(width>1px)]:"],
  ["[@media(hover:'hover')]:"],
  // `toString` lo tiene cualquier objeto de JavaScript.
  ["not-toString:"],
  // Rompen la regla o la hoja.
  ["[&>svg}{color:red]:"],
  ["[&>svg/*]:"],
  ["has-has-checked:"],
  ["min-[50%]:"],
  ["not-starting:"],
  ["not-[@media_print]:"],
  ["group-[.barra_&]:"],
  ["group-md:"],
  ["[@import_url(x)]:"],
])("no admite `%s`, y lo dice", (prefix) => {
  expect(small.generate([`${prefix}ig-uno`])).toEqual({ css: "", unknown: new Map([[`${prefix}ig-uno`, prefix]]) });
});

it("ni admite miles de paréntesis unos dentro de otros: Lightning CSS se cae", () => {
  const within = (much: number, before: string, one: string) => `[${before.repeat(much)}${one}${")".repeat(much)}]:ig-uno`;
  for (const [start, before, one] of [["@media", "(", "color"], ["&", ":not(", "p"]] as const) {
    expect(small.generate([within(20, before, one).replace("[", `[${start}`)]).unknown.size).toBe(0);
    expect(small.generate([within(5000, before, one).replace("[", `[${start}`)]).unknown.size).toBe(1);
  }
});

it("ni admite un carácter de control", () => {
  // Aparte, para que no salga en el nombre de una prueba: un registro con uno deja de ser texto.
  expect(small.generate(["[@supports_\0]:ig-uno"]).unknown.size).toBe(1);
});

describe("con varios prefijos", () => {
  it("da igual en qué orden se escriban", () => {
    expect(does("md:hover:ig-uno")).toBe(does("hover:md:ig-uno"));
  });

  it("decide el estado y, con el mismo, la condición; lo que se dice de los hijos va antes", () => {
    const names = [
      "*:disabled:ig-uno",
      "ig-uno",
      "not-print:ig-uno",
      "max-lg:ig-uno",
      "max-[900px]:ig-uno",
      "max-md:ig-uno",
      "md:ig-uno",
      "min-[900px]:ig-uno",
      "lg:ig-uno",
      "dark:ig-uno",
      "print:ig-uno",
      "not-first:ig-uno",
      "in-focus:ig-uno",
      "group-hover:ig-uno",
      "peer-hover:ig-uno",
      "nth-3:ig-uno",
      "hover:ig-uno",
      "md:hover:ig-uno",
      "lg:hover:ig-uno",
      "focus:ig-uno",
      "disabled:ig-uno",
      "has-checked:ig-uno",
      "aria-current:ig-uno",
      "data-[state=open]:ig-uno",
    ];
    const order = [...css(...names.toReversed()).matchAll(/\.((?:\\.|[\w-])*?ig-uno)/g)].map(([, name = ""]) => name.replaceAll("\\", ""));
    expect([...new Set(order)]).toEqual(names);
  });
});

describe.each([
  ["de `src`", (css: string) => css],
  ["publicada, que va minificada", (css: string) => transformSync(css, { loader: "css", minify: true }).code],
])("con la hoja %s", (_, como) => {
  const utilities = como(read("utilities"));
  const { classes, generate } = createGenerator({ utilities, tokens: como(tokens) });

  /** Lo que dice una hoja, según PostCSS: selector, con sus reglas `@`, y declaraciones. */
  function says(sheet: string): Map<string, string> {
    const rules = new Map<string, string>();
    postcss.parse(sheet).walkRules((rule) => {
      const around: string[] = [];
      for (let up = rule.parent; up instanceof postcss.AtRule; up = up.parent) around.unshift(`@${up.name} ${up.params}`);
      if (around.some((at) => at.startsWith("@keyframes"))) return;
      const body = rule.nodes
        .filter((node) => node.type === "decl")
        .map(({ prop, value, important }) => `${prop}: ${value.trim().replace(/\s+/g, " ")}${important ? " !important" : ""}`);
      for (const selector of rule.selectors) {
        const key = [...around, selector].join(" ");
        rules.set(key, [...(rules.get(key)?.split("; ") ?? []), ...body].join("; "));
      }
    });
    return rules;
  }

  it("rehace la hoja entera", () => {
    expect(classes.length).toBeGreaterThan(2200);
    expect(says(generate(classes).css)).toEqual(says(utilities));
  });

  it("todas las clases admiten un estado, un ancho de pantalla y un contenedor", () => {
    expect(generate(classes.map((name) => `md:@sm:hover:${name}`)).unknown).toEqual(new Map());
  });
});
