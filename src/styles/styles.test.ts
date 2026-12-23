import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import postcss from "postcss";

const __dirname = dirname(fileURLToPath(import.meta.url));

const designCss = readFileSync(
  resolve(__dirname, "./igoded-design.css"),
  "utf8",
);
const tokensCss = readFileSync(
  resolve(__dirname, "./igoded-tokens.css"),
  "utf8",
);
const baseCss = readFileSync(
  resolve(__dirname, "./igoded-base.css"),
  "utf8",
);
const componentsCss = readFileSync(
  resolve(__dirname, "./igoded-components.css"),
  "utf8",
);

const utilitiesCss = readFileSync(
  resolve(__dirname, "./igoded-utilities.css"),
  "utf8",
);

const resetCss = readFileSync(
  resolve(__dirname, "./igoded-reset.css"),
  "utf8",
);

const sinComentarios = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Los selectores de cada regla, sin las de `@`. */
const selectores = (css: string): string[] =>
  [...sinComentarios(css).matchAll(/([^{}]+)\{/g)]
    .map(([, selector = ""]) => selector.trim())
    .filter((selector) => !selector.startsWith("@"));

/** Lo que suma: `:where()` y lo que lleva dentro no pesan. */
const sinWhere = (selector: string): string => {
  const inicio = selector.indexOf(":where(");
  if (inicio < 0) return selector;
  let fin = inicio + ":where(".length;
  for (let abiertos = 1; abiertos > 0; fin++) abiertos += { "(": 1, ")": -1 }[selector[fin]!] ?? 0;
  return sinWhere(selector.slice(0, inicio) + selector.slice(fin));
};

/** Todas las hojas seguidas, sin comentarios. */
const hojas = readdirSync(__dirname)
  .filter((nombre) => nombre.endsWith(".css"))
  .map((nombre) => sinComentarios(readFileSync(resolve(__dirname, nombre), "utf8")))
  .join("\n");

describe("igoded-design.css — meta-importer", () => {
  it("trae tokens, base, components y utilities, en ese orden", () => {
    const importadas = [...sinComentarios(designCss).matchAll(/@import "\.\/igoded-([\w-]+)\.css";/g)];
    expect(importadas.map(([, hoja]) => hoja)).toEqual(["tokens", "base", "components", "utilities"]);
  });
});

describe("clases", () => {
  it("todas empiezan por `ig-`: `.active` o `.error` son de quien usa el DS", () => {
    const clases = selectores(baseCss + componentsCss + utilitiesCss + resetCss).flatMap(
      (selector) => selector.match(/\.(?:[\w-]|\\.)+/g) ?? [],
    );
    expect(clases.length).toBeGreaterThan(3000);
    expect(clases.filter((clase) => !clase.startsWith(".ig-"))).toEqual([]);
  });
});

describe("igoded-utilities.css", () => {
  it("no repite ninguna clase de los componentes, que se ven sin ella", () => {
    const clases = (css: string): Set<string> =>
      new Set([...sinComentarios(css).matchAll(/\.(ig-(?:[\w-]|\\.)+)/g)].map(([, clase = ""]) => clase));
    const deComponentes = clases(componentsCss);
    const deUtilidades = clases(utilitiesCss);
    expect(deComponentes.size).toBeGreaterThan(300);
    expect(deUtilidades.size).toBeGreaterThan(2000);
    expect([...deUtilidades].filter((clase) => deComponentes.has(clase))).toEqual([]);
  });
});

describe("igoded-components.css — cada selector pesa una clase", () => {
  // Así una tuya, en una hoja que vaya detrás, le gana siempre.
  const pesaMas = (selector: string): boolean => {
    const suelto = sinWhere(selector).replace(/::[\w-]+(:[\w-]+)?/g, "");
    const clases = suelto.match(/[.#][\w-]+|\[|:(?!is|not|has)[\w-]+/g) ?? [];
    return clases.length > 1 || (clases.length === 1 && /(^|[\s>+~(])[a-z]/.test(suelto));
  };

  it("menos el foco, y lo que está cerrado", () => {
    const hoja = postcss.parse(componentsCss);
    // Estos modos sí tienen que ganar.
    hoja.walkAtRules("media", (modo) => {
      if (/forced-colors: active|prefers-contrast|print/.test(modo.params)) modo.remove();
    });
    const pesan: string[] = [];
    hoja.walkRules((regla) => {
      pesan.push(...regla.selectors.filter((selector) => pesaMas(selector) && !selector.includes(":focus")));
    });
    expect(pesan).toEqual([
      ".ig-dialog:not([open])",
      ".ig-tabs-content:not(.ig-tabs-content-active)",
      ":where(.ig-accordion-item):not(.ig-accordion-item-open) .ig-accordion-content",
    ]);
  });
});

describe("con `dir=\"rtl\"`", () => {
  it("se refleja todo: solo la posición de un toast dice izquierda o derecha", () => {
    const lado = /^((margin|padding|border)-)?(left|right)|^border-(top|bottom)-(left|right)-radius|^text-align: (left|right)/;
    const fijas: string[] = [];
    postcss.parse(componentsCss + resetCss).walkRules((regla) => {
      if (regla.some((nodo) => nodo.type === "decl" && lado.test(`${nodo.prop}: ${nodo.value}`))) fijas.push(regla.selector);
    });
    expect(fijas).toEqual(
      ["top-right", "top-left", "bottom-right", "bottom-left"].map((donde) => `.ig-toast-container-${donde}`),
    );
  });
});

describe("`:hover`", () => {
  it("solo vale con un puntero que pueda estar encima: al tocar, se quedaría puesto", () => {
    let hay = 0;
    const fuera: string[] = [];
    postcss.parse(componentsCss + resetCss).walkRules(/:hover/, ({ selector, parent }) => {
      hay += 1;
      if (!(parent instanceof postcss.AtRule && parent.params === "(hover: hover)")) fuera.push(selector);
    });
    expect(hay).toBeGreaterThan(40);
    expect(fuera).toEqual([]);
  });
});

describe("lo que mide la pantalla", () => {
  it("va en `dvh`: en un móvil, `vh` cuenta también lo que tapa la barra del navegador", () => {
    expect(hojas.match(/\d+dvh\b/g)?.length).toBeGreaterThan(5);
    expect(hojas.match(/\d+[ls]?vh\b/g)).toBeNull();
  });
});

describe("lo que Safari pide con prefijo", () => {
  it("va también con él, y dice lo mismo", () => {
    let hay = 0;
    const solas: string[] = [];
    postcss.parse(hojas).walkDecls(/^(?:user-select|backdrop-filter|text-size-adjust)$/, ({ prop, value, parent }) => {
      hay += 1;
      const pareja = parent?.nodes.some((otra) => otra.type === "decl" && otra.prop === `-webkit-${prop}` && otra.value === value);
      if (!pareja && parent instanceof postcss.Rule) solas.push(`${parent.selector} { ${prop}: ${value} }`);
    });
    expect(hay).toBeGreaterThan(10);
    expect(solas).toEqual([]);
  });
});

describe("igoded-reset.css", () => {
  it("no le gana a ninguna clase: sus estados van dentro de `:where()`", () => {
    const deReset = selectores(resetCss);
    expect(deReset.length).toBeGreaterThan(30);
    const suman = deReset.filter((selector) => /[.#[]|(?<!:):(?!:)/.test(sinWhere(selector)));
    expect(suman).toEqual([]);
  });
});

describe("igoded-base.css — a11y media queries y baseline global", () => {
  it("box-sizing universal vive aquí (ya no en tokens.css)", () => {
    expect(baseCss).toMatch(
      /\*,\s*\*::before,\s*\*::after\s*\{[\s\S]*?box-sizing:\s*border-box/,
    );
    // tokens.css NO debe tener box-sizing global.
    expect(tokensCss).not.toMatch(/^\s*\*,\s*\*::before/m);
  });

  it("respeta prefers-reduced-motion globalmente", () => {
    expect(baseCss).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    // La regla universal debe afectar a `*, *::before, *::after`.
    expect(baseCss).toMatch(/\*,[\s\S]*?\*::before,[\s\S]*?\*::after/);
    expect(baseCss).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
    expect(baseCss).toMatch(/transition-duration:\s*0\.01ms\s*!important/);
  });

  it("declara forced-colors: active (Windows High Contrast Mode)", () => {
    expect(baseCss).toMatch(/@media\s*\(forced-colors:\s*active\)/);
    // Debe haber un :focus-visible con outline Highlight.
    expect(baseCss).toMatch(/:focus-visible\s*\{[\s\S]*?Highlight/);
  });

  it("no lleva clases de componentes: components.css va detrás y las pisa", () => {
    expect(sinComentarios(baseCss)).not.toMatch(/\.ig-/);
  });

  it("no declara tokens: no llegarían a quien importa components.css sin ella", () => {
    expect(sinComentarios(baseCss)).not.toMatch(/--ig-[\w-]+\s*:/);
  });

  it("scrollbar tematizada y ::selection", () => {
    expect(baseCss).toMatch(/::-webkit-scrollbar\s*\{/);
    expect(baseCss).toMatch(/::selection\s*\{/);
  });
});

describe("igoded-components.css — Dialog y selectores específicos del DS", () => {
  it("Dialog con dialog respeta reduced-motion (override específico)", () => {
    // Hay una regla específica que cancela `animation` del .ig-dialog[open]
    // dentro de @media (prefers-reduced-motion: reduce). Vive en components.css
    // porque depende de la clase `.ig-dialog`.
    expect(componentsCss).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.ig-dialog:where\(\[open\]\)[\s\S]*?animation:\s*none/,
    );
  });
});

describe("tokens --ig-transition-*", () => {
  it("van sin nada delante en `transition`: ya llevan su propiedad", () => {
    // `color var(--ig-transition-fast)` se queda en `color all 150ms ease`, y
    // el navegador descarta la declaración entera.
    const malas = hojas
      .split(/[;{}]/)
      .map((declaracion) => declaracion.trim())
      .filter((d) => d.includes("var(--ig-transition-") && !/^transition:\s*var\([\w-]+\)(, visibility 0s)?$/.test(d));
    expect(malas).toEqual([]);
  });

  it("en un componente, los que son `all` no retrasan `visibility`", () => {
    const reglas = [...sinComentarios(componentsCss).matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const malas = reglas
      .filter(([, , cuerpo]) => /transition:[^;]*(\ball\b|--ig-transition-(fast|normal|slow|slower)\))(?!, visibility 0s)/.test(cuerpo!))
      .map(([, selector]) => selector!.trim());
    expect(malas).toEqual([]);
  });
});

describe("las clases sueltas que se suman", () => {
  const reglas = postcss.parse(utilitiesCss);

  it("ponen su parte en una variable que no se hereda, y alguna regla suya la lee", () => {
    const sinHerencia = new Set<string>();
    reglas.walkAtRules("property", (regla) => {
      if (regla.toString().includes("inherits: false")) sinHerencia.add(regla.params);
    });
    const ponen = new Map<string, Set<string>>();
    const leen = new Map<string, string>();
    reglas.walkRules((regla) => {
      const cuerpo = regla.nodes.map(String).join(";");
      for (const selector of regla.selectors) leen.set(selector, (leen.get(selector) ?? "") + cuerpo);
      regla.walkDecls(/^--/, ({ prop }) => {
        ponen.set(prop, new Set([...(ponen.get(prop) ?? []), ...regla.selectors]));
      });
    });
    // La selección y las viñetas son para todo lo que hay dentro: estas sí se heredan.
    const llegan = ["--ig-selection-bg", "--ig-selection-text", "--ig-marker-color", "--ig-marker-size"];
    expect(new Set(ponen.keys())).toEqual(new Set([...sinHerencia, ...llegan]));
    // Si alguna se llamara como un token, el token dejaría de heredarse.
    expect([...sinHerencia].filter((variable) => tokensCss.includes(`${variable}:`))).toEqual([]);
    // Estas las lee la clase que va a su lado: `ig-bg-gradient-to-r`, `ig-snap-x`, `ig-border`, `ig-divide-y`.
    const deOtra = /^--ig-(gradient-(from|via|to)|snap-strictness|border-style|divide-(style|color))$/;
    const mudas = [...ponen]
      .filter(([variable]) => !llegan.includes(variable) && !deOtra.test(variable))
      .flatMap(([variable, clases]) => [...clases].filter((clase) => !leen.get(clase)?.includes(`var(${variable}`)));
    expect(mudas).toEqual([]);
  });
});

describe("utilidades .ig-ring-*", () => {
  it("llevan el color entero", () => {
    const mezclados = hojas.split("}").filter((regla) => regla.includes("ig-ring-") && regla.includes("color-mix("));
    expect(mezclados).toEqual([]);
  });
});

describe("color de `info`", () => {
  it("es kobalium: ni sus tokens ni sus clases usan axis, que es el de `secondary`", () => {
    // El nombre seguido de su bloque, o de su valor si es un token.
    const partes =
      sinComentarios(tokensCss + componentsCss + utilitiesCss).match(/[^{};]*-info\b[^{};]*(?:\{(?:[^{}]|\{[^{}]*\})*\}|:[^;]*;)/g) ?? [];
    // Una regla que comparten todos los colores no dice de cuál es.
    const suyas = partes.filter((parte) => !/-secondary\b[^{}]*\{/.test(parte));
    expect(suyas.length).toBeGreaterThan(70);
    expect(suyas.filter((parte) => /var\(--ig-(text-on-)?(axis|secondary)\b/.test(parte))).toEqual([]);
  });
});

describe("los colores se leen por su papel", () => {
  // Una regla con `var(--ig-vitreus)` no se entera de que alguien cambia `--ig-brand`.
  const deLaPaleta = /var\(--ig-(?:text-on-)?(?:vitreus|axis|laurus|rutilus|malum|kobalium|cinis|fundus)\)/;

  it("ninguna regla lee el color de la paleta", () => {
    const reglas = sinComentarios(baseCss + componentsCss + utilitiesCss + resetCss).split(/[;{}]/);
    expect(reglas.filter((d) => deLaPaleta.test(d))).toEqual([]);
  });

  it("de los tokens, solo los papeles y el degradado de la firma", () => {
    const nombres = [...sinComentarios(tokensCss).matchAll(/(--ig-[\w-]+):([^;]+);/g)]
      .filter(([, , valor = ""]) => deLaPaleta.test(valor))
      .map(([, nombre]) => nombre);
    const papeles = ["brand", "secondary", "success", "warning", "danger", "info"];
    expect([...new Set(nombres)].sort()).toEqual(
      [...papeles.flatMap((p) => [`--ig-${p}`, `--ig-text-on-${p}`]), "--ig-text-body", "--ig-gradient-igoded"].sort(),
    );
  });
});

describe("los seis colores de cada componente", () => {
  const PALETA = {
    brand: "vitreus",
    secondary: "axis",
    success: "laurus",
    warning: "rutilus",
    danger: "malum",
    info: "kobalium",
  };
  const COLORES = Object.keys(PALETA) as (keyof typeof PALETA)[];

  it("dicen lo mismo, cada uno con el suyo", () => {
    /** Por selector, con `*` donde iría el color: lo que pone cada uno. */
    const reglas = new Map<string, Record<string, string>>();
    postcss.parse(componentsCss).walkRules((regla) => {
      const modo = regla.parent?.type === "atrule" ? `@${(regla.parent as postcss.AtRule).params} ` : "";
      for (const selector of regla.selectors) {
        const clases = selector.replace(/:not\([^]*\)/, "");
        const color = COLORES.find((c) => new RegExp(`\\.ig-[\\w-]+-${c}(?![\\w-])`).test(clases));
        if (!color) continue;
        const sinColor = (texto: string) => texto.replaceAll(new RegExp(`\\b(${color}|${PALETA[color]})\\b`, "g"), "*");
        const pone = regla.nodes.map((nodo) => (nodo.type === "decl" ? sinColor(`${nodo.prop}: ${nodo.value}; `) : ""));
        const deCada = reglas.get(modo + sinColor(selector)) ?? {};
        reglas.set(modo + sinColor(selector), { ...deCada, [color]: (deCada[color] ?? "") + pone.sort().join("") });
      }
    });
    expect(reglas.size).toBeGreaterThan(30);
    const distintas = [...reglas].filter(([, deCada]) => new Set(COLORES.map((color) => deCada[color])).size > 1);
    expect(distintas.map(([selector]) => selector)).toEqual([
      // El de la marca va del color de los enlaces de la página.
      ".ig-btn-link-*",
      // Solo hay `danger`.
      ".ig-menu-item-*",
      '@(hover: hover) .ig-menu-item-*:where(:not([aria-disabled="true"]):hover)',
      // Sin color, un chip elegido ya es del de `secondary`.
      ".ig-chip-*:where(.ig-chip-selected)",
    ]);
  });
});

describe("igoded-tokens.css — solo variables, sin selectores globales", () => {
  it("no hay ninguna que no lea nadie", () => {
    // Las que son para que las cambies están en la lista de nombres estables.
    const estables = readFileSync(resolve(__dirname, "../_audit/public-api-names.json"), "utf8");
    const nombres = [...sinComentarios(tokensCss).matchAll(/(--ig-[\w-]+):/g)].map(([, nombre = ""]) => nombre);
    const sinUso = nombres.filter(
      (nombre) => !hojas.includes(`var(${nombre})`) && !hojas.includes(`var(${nombre},`) && !estables.includes(`"${nombre}"`),
    );
    expect(sinUso).toEqual([]);
  });

  it("ni se lee ninguna que no exista", () => {
    const existen = new Set([...hojas.matchAll(/(--ig-[\w-]+)(?=:| \{)/g)].map(([nombre]) => nombre));
    const leidas = [...hojas.matchAll(/var\((--ig-[\w-]+)\)/g)].map(([, nombre = ""]) => nombre);
    expect(leidas.filter((nombre) => !existen.has(nombre))).toEqual([]);
  });

  it("las que lee un componente sin que nadie las declare tienen siempre el mismo valor por defecto", () => {
    const defectos = new Map<string, Set<string>>();
    postcss.parse(baseCss + resetCss + componentsCss).walkDecls(({ value }) => {
      for (const { index, 0: inicio, 1: nombre = "" } of value.matchAll(/var\((--ig-[\w-]+),\s*/g)) {
        const desde = index + inicio.length;
        let hasta = desde;
        for (let abiertos = 1; abiertos > 0; hasta++) abiertos += { "(": 1, ")": -1 }[value[hasta]!] ?? 0;
        defectos.set(nombre, (defectos.get(nombre) ?? new Set()).add(value.slice(desde, hasta - 1).replace(/\s+/g, " ")));
      }
    });
    expect(defectos.size).toBeGreaterThan(30);
    expect([...defectos].filter(([, valores]) => valores.size > 1)).toEqual([]);
  });

  it("--ig-text-muted en light cumple ratio AA sobre bg-muted", () => {
    expect(tokensCss).toMatch(/--ig-text-muted:\s*#5e5667/);
    expect(tokensCss).not.toMatch(/--ig-text-muted:\s*#7a7288/);
  });

  it("--ig-text-muted en dark cumple ratio AA sobre bg-muted", () => {
    expect(tokensCss).toMatch(/--ig-text-muted:\s*#7e9696/);
    expect(tokensCss).not.toMatch(/--ig-text-muted:\s*#708888/);
  });

  it("contiene los 8 colores cardinales (Fundus + 7)", () => {
    expect(tokensCss).toMatch(/--ig-fundus:/);
    expect(tokensCss).toMatch(/--ig-vitreus:/);
    expect(tokensCss).toMatch(/--ig-axis:/);
    expect(tokensCss).toMatch(/--ig-cinis:/);
    expect(tokensCss).toMatch(/--ig-laurus:/);
    expect(tokensCss).toMatch(/--ig-rutilus:/);
    expect(tokensCss).toMatch(/--ig-malum:/);
    expect(tokensCss).toMatch(/--ig-kobalium:/);
  });

  it("lo que depende del tema se declara también en `[data-theme]`", () => {
    // Un token se resuelve donde se declara: solo en `:root`, un trozo de la
    // página con otro `data-theme` lo hereda ya con el color de fuera.
    const declaraciones = [...sinComentarios(tokensCss).matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(
      ([, selector = "", cuerpo = ""]) =>
        [...cuerpo.matchAll(/(--[\w-]+):([^;]+);/g)].map(([, token = "", valor = ""]) => ({
          conTema: selector.includes("[data-theme"),
          token,
          valor,
        })),
    );
    const conTema = new Set(declaraciones.filter((d) => d.conTema).map((d) => d.token));
    expect(conTema.size).toBeGreaterThan(90);
    const sueltos = declaraciones.filter(
      ({ token, valor }) =>
        !conTema.has(token) && [...valor.matchAll(/var\((--[\w-]+)/g)].some(([, usa = ""]) => conTema.has(usa)),
    );
    expect(sueltos.map((d) => d.token)).toEqual([]);
  });

  it("NO contiene clases de componentes ni globales (solo :root y data-theme)", () => {
    expect(tokensCss).not.toMatch(/^\.ig-btn\s*\{/m);
    expect(tokensCss).not.toMatch(/^\.ig-card\s*\{/m);
    expect(tokensCss).not.toMatch(/^\.ig-modal\s*\{/m);
    // No selectores de elemento HTML
    expect(tokensCss).not.toMatch(/^html\s*\{/m);
    expect(tokensCss).not.toMatch(/^::selection/m);
  });
});
