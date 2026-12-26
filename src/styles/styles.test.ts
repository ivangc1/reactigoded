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

/** Las clases que tienen alguna regla. */
const clasesDe = (css: string): string[] => [
  ...new Set(selectores(css).flatMap((selector) => selector.match(/(?<=\.)(?:[\w-]|\\.)+/g) ?? [])),
];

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
    const clases = clasesDe(tokensCss + baseCss + componentsCss + utilitiesCss + resetCss);
    expect(clases.length).toBeGreaterThan(3000);
    expect(clases.filter((clase) => !clase.startsWith("ig-"))).toEqual([]);
  });
});

describe("igoded-utilities.css", () => {
  it("no repite ninguna clase de los componentes, que se ven sin ella", () => {
    const deComponentes = clasesDe(componentsCss);
    const deUtilidades = clasesDe(utilitiesCss);
    expect(deComponentes.length).toBeGreaterThan(200);
    expect(deUtilidades.length).toBeGreaterThan(2000);
    expect(deUtilidades.filter((clase) => deComponentes.includes(clase))).toEqual([]);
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
    expect(hay).toBeGreaterThan(20);
    expect(fuera).toEqual([]);
  });
});

describe("lo que mide la pantalla", () => {
  it("va en `dvh`: en un móvil, `vh` cuenta también lo que tapa la barra del navegador", () => {
    expect(hojas.match(/\d+dvh\b/g)?.length).toBeGreaterThan(5);
    expect(hojas.match(/\d+[ls]?vh\b/g)).toBeNull();
  });
});

describe("lo que mide un componente", () => {
  it("va en `rem`: crece con la letra que cada cual tiene en su navegador", () => {
    const enPixeles: string[] = [];
    // En píxeles, una línea, y los 24 que como poco tiene que medir lo que se pulsa.
    postcss.parse(componentsCss).walkDecls(/^(?:(?:min-|max-)?(?:width|height)|--ig-.*)$/, ({ prop, value }) => {
      if (/(?<![\w.-])(?!24px)(?:[5-9]|\d{2,})px/.test(value)) enPixeles.push(`${prop}: ${value}`);
    });
    expect(enPixeles).toEqual([]);
  });
});

describe("los prefijos de navegador", () => {
  it("lo que Safari pide con prefijo va también con él, y dice lo mismo", () => {
    const hay = new Set<string>();
    const solas: string[] = [];
    postcss.parse(hojas).walkDecls(/^(?:user-select|box-decoration-break|text-size-adjust)$/, ({ prop, value, parent }) => {
      hay.add(prop);
      const pareja = parent?.nodes.some((otra) => otra.type === "decl" && otra.prop === `-webkit-${prop}` && otra.value === value);
      if (!pareja && parent instanceof postcss.Rule) solas.push(`${parent.selector} { ${prop}: ${value} }`);
    });
    expect(hay.size).toBe(3);
    expect(solas).toEqual([]);
  });

  it("no va ninguno que solo pidan navegadores más antiguos que los del README", () => {
    const hay = new Set<string>();
    postcss.parse(hojas).walkDecls(/^-(?!-)/, ({ prop }) => {
      hay.add(prop);
    });
    expect([...hay].toSorted()).toEqual([
      "-moz-osx-font-smoothing",
      "-webkit-box-decoration-break",
      "-webkit-box-orient",
      "-webkit-font-smoothing",
      "-webkit-line-clamp",
      "-webkit-text-fill-color",
      "-webkit-text-size-adjust",
      "-webkit-user-select",
    ]);
  });
});

describe("lo que aún no entienden todos los navegadores del README", () => {
  /** Dentro de un `@supports` que pregunta por ello. */
  const conPregunta = ({ parent }: postcss.Node): boolean =>
    parent !== undefined && ((parent instanceof postcss.AtRule && parent.name === "supports" && /calc-size\(/.test(parent.params)) || conPregunta(parent));

  it("lleva delante la misma propiedad sin ello, que es lo que vale ahí, o va en su `@supports`", () => {
    let hay = 0;
    const solas: string[] = [];
    postcss.parse(hojas).walkDecls((decl) => {
      if (!/\b(?:calc-size|sibling-(?:count|index))\(/.test(decl.value)) return;
      hay += 1;
      const antes = decl.prev();
      if ((antes?.type !== "decl" || antes.prop !== decl.prop) && !conPregunta(decl)) solas.push(String(decl));
    });
    expect(hay).toBeGreaterThan(0);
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

describe("lo que pinta el navegador", () => {
  it("lee sus variables también donde un test del navegador no puede mirar", () => {
    expect(resetCss).toMatch(/a:where\(:visited\) \{\s*color: var\(--ig-link-color-visited\);/);
    expect(baseCss).toMatch(/::-webkit-scrollbar-thumb:hover \{\s*background: var\(--ig-scrollbar-thumb-hover\);/);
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

describe("lo que tiene variable no se escribe a mano", () => {
  const declaraciones: [propiedad: string, valor: string][] = [];
  postcss.parse(hojas).walkDecls(({ prop, value }) => {
    declaraciones.push([prop, value]);
  });

  it("ni una duración ni una curva, salvo en lo que se repite sin parar", () => {
    const aMano = declaraciones.filter(
      ([propiedad, valor]) =>
        /^(--ig-)?(transition|anim)/.test(propiedad) &&
        !valor.includes("infinite") &&
        /(?<![\w.-])(?:(?:75|100|150|200|300|500|700|1000)ms|0?\.(?:1|2|3|5|7)s|1s|ease[a-z-]*)(?![\w-])/.test(valor),
    );
    expect(aMano).toEqual([]);
  });

  it("ni el grosor de un borde de 1 px", () => {
    const aMano = [componentsCss, resetCss].flatMap((hoja) => {
      const lineas: string[] = [];
      postcss.parse(hoja).walkDecls(/^(border(?!-radius)|outline(?!-offset))|-line$/, (declaracion) => {
        // El contorno de lo que tiene el foco con colores forzados va por fuera del borde: es otra línea.
        const { prop, value, parent } = declaracion;
        const deFoco = parent instanceof postcss.Rule && parent.selector.includes(":focus");
        if (/(?<![\w.-])1px/.test(value) && !deFoco) lineas.push(`${prop}: ${value}`);
      });
      return lineas;
    });
    expect(aMano).toEqual([]);
  });

  it("ni una talla de letra", () => {
    const aMano = declaraciones.filter(
      ([propiedad, valor]) => /^(font-size|--ig-text-(\w+-)?(xs|sm|lg|\d?xl))$/.test(propiedad) && /\d(rem|px)/.test(valor.replace(/var\(.*?\)/g, "")),
    );
    expect(aMano).toEqual([]);
  });

  it("ni una medida en `rem`, en una clase suelta: sale del espaciado o de los anchos", () => {
    const aMano: string[] = [];
    postcss.parse(utilitiesCss).walkDecls(({ prop, value }) => {
      if (/\drem/.test(value) || /blur\([1-9]/.test(value)) aMano.push(`${prop}: ${value}`);
    });
    expect(aMano).toEqual([]);
  });

  it("ni lo que se aclara u oscurece un botón", () => {
    const filtros = postcss.parse(componentsCss + resetCss);
    const aMano: string[] = [];
    filtros.walkDecls("filter", ({ value }) => {
      if (/brightness\([\d.]/.test(value)) aMano.push(value);
    });
    expect(aMano).toEqual([]);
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
    // Estas las lee la clase que va a su lado (`ig-bg-gradient-to-r`, `ig-snap-x`, `ig-border`, `ig-divide-y`) o una
    // animación.
    const deOtra = /^--ig-(gradient-(from|via|to)|snap-strictness|border-style|divide-(style|color)|glow-pulse-color)$/;
    const mudas = [...ponen]
      .filter(([variable]) => !llegan.includes(variable) && !deOtra.test(variable))
      .flatMap(([variable, clases]) =>
        [...clases].filter((clase) => !new RegExp(`var\\(${variable}[,)]`).test(leen.get(clase) ?? "")),
      );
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
    expect(suyas.length).toBeGreaterThan(50);
    expect(suyas.filter((parte) => /var\(--ig-(text-on-)?(axis|secondary)\b/.test(parte))).toEqual([]);
  });
});

describe("los colores se leen por su papel", () => {
  // Una regla con `var(--ig-vitreus)` no se entera de que alguien cambia `--ig-brand`.
  const paleta = "--ig-(?:text-on-)?(?:vitreus|axis|laurus|rutilus|malum|kobalium|cinis|fundus)";
  const deLaPaleta = new RegExp(`var\\(${paleta}\\)`);

  it("ninguna regla lee el color de la paleta", () => {
    const reglas = sinComentarios(baseCss + componentsCss + utilitiesCss + resetCss).split(/[;{}]/);
    expect(reglas.filter((d) => deLaPaleta.test(d))).toEqual([]);
  });

  it("de los tokens, solo los papeles y el degradado de la firma", () => {
    const nombres = [...sinComentarios(tokensCss).matchAll(/(--ig-[\w-]+):([^;]+);/g)]
      .filter(([, nombre = "", valor = ""]) => deLaPaleta.test(valor) && !new RegExp(`^${paleta}$`).test(nombre))
      .map(([, nombre]) => nombre);
    const papeles = ["brand", "secondary", "success", "warning", "danger", "info"];
    expect([...new Set(nombres)].sort()).toEqual(
      [...papeles.flatMap((p) => [`--ig-${p}`, `--ig-text-on-${p}`]), "--ig-bg-base", "--ig-text-body", "--ig-gradient-igoded"].sort(),
    );
  });
});

describe("el color de un componente", () => {
  const COLORES = ["brand", "secondary", "success", "warning", "danger", "info"];

  it("es la misma clase en todos: su hoja no tiene ninguna por color", () => {
    const deColor = clasesDe(componentsCss).filter((clase) => COLORES.some((color) => clase.endsWith(`-${color}`)));
    expect(deColor).toEqual([]);
  });

  it("dice lo mismo en los seis, cada uno con el suyo", () => {
    const dice = (color: string) => new RegExp(`\\.ig-tone-${color} \\{ ([^}]*) \\}`).exec(sinComentarios(tokensCss))?.[1];
    expect(COLORES.map(dice)).toEqual(
      COLORES.map((color) => `--ig-tone: var(--ig-${color}); --ig-text-on-tone: var(--ig-text-on-${color}); --ig-toned: 1;`),
    );
  });

  it("no les llega a los que lleva dentro: quien lo lee lo quita antes, y al revés", () => {
    const quitan: string[] = [];
    const leen = new Set<string>();
    postcss.parse(componentsCss).walkRules((regla) => {
      const dice = regla.nodes.map(String).join(";");
      if (dice.includes("--ig-tone: initial")) quitan.push(...new Set(clasesDe(`${regla.selector} {`)));
      if (!/var\(--ig-(?:text-on-)?tone/.test(dice)) return;
      for (const clase of clasesDe(`${regla.selector} {`)) leen.add(clase);
    });
    // Lo de `ig-stepper` lo pintan también sus `ig-step-…`, y lo de `ig-slider-group`, el `ig-slider` que lleva dentro.
    const raiz = (componente: string) => componente.replace("stepper", "step").replace("slider-group", "slider");
    const deEse = (clase: string, componente: string) =>
      clase === componente || clase === raiz(componente) || clase.startsWith(`${raiz(componente)}-`);
    expect(quitan.length).toBeGreaterThan(10);
    expect([...leen].filter((clase) => !quitan.some((componente) => deEse(clase, componente)))).toEqual([]);
    expect(quitan.filter((componente) => ![...leen].some((clase) => deEse(clase, componente)))).toEqual([]);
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

  it("las que lee un componente tienen siempre el mismo valor por defecto, menos el color", () => {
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
    // Sin color, cada uno tiene el suyo.
    const distintas = [...defectos].filter(([, valores]) => valores.size > 1).map(([nombre]) => nombre);
    expect(distintas.sort()).toEqual(["--ig-text-on-tone", "--ig-tone"]);
  });

  it("--ig-text-muted en light cumple ratio AA sobre bg-muted", () => {
    expect(tokensCss).toMatch(/--ig-text-muted:\s*#5e5667/);
    expect(tokensCss).not.toMatch(/--ig-text-muted:\s*#7a7288/);
  });

  it("--ig-text-muted en dark cumple ratio AA sobre bg-muted", () => {
    expect(tokensCss).toMatch(/--ig-text-muted:\s*#7e9696/);
    expect(tokensCss).not.toMatch(/--ig-text-muted:\s*#708888/);
  });

  it("los ocho colores de la paleta tienen sus dos tonos, el del tema y el del texto de encima", () => {
    const veces = (variable: string) => [...sinComentarios(tokensCss).matchAll(new RegExp(`${variable}:`, "g"))].length;
    for (const color of ["vitreus", "axis", "laurus", "rutilus", "malum", "kobalium", "cinis", "fundus"]) {
      // El del tema: el oscuro, que es el que sale sin decir nada, los dos claros, el oscuro a propósito y los forzados.
      expect.soft([`--ig-${color}-lux`, `--ig-${color}-nox`, `--ig-${color}`, `--ig-text-on-${color}`].map(veces), color).toEqual([1, 1, 5, 1]);
    }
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
    // Las del color de un componente se resuelven donde está la clase, que ya es del tema de ahí.
    const sueltos = declaraciones.filter(
      ({ token, valor }) =>
        !conTema.has(token) &&
        !/^--ig-(text-on-)?tone$/.test(token) &&
        [...valor.matchAll(/var\((--[\w-]+)/g)].some(([, usa = ""]) => conTema.has(usa)),
    );
    expect(sueltos.map((d) => d.token)).toEqual([]);
  });

  it("cada tema dice solo lo que lo distingue del otro, y lo mismo en sus dos sitios", () => {
    /** Las variables que declaran las reglas con ese selector, en ese medio. */
    const declara = (selector: string, medio = "") => {
      const valores = new Map<string, string>();
      postcss.parse(tokensCss).walkRules((regla) => {
        const suMedio = regla.parent instanceof postcss.AtRule ? regla.parent.params : "";
        if (regla.selectors.join(", ") !== selector || suMedio !== medio) return;
        regla.walkDecls(/^--/, ({ prop, value }) => void valores.set(prop, value.replace(/\s+/g, " ")));
      });
      return valores;
    };
    const [claro, oscuro] = [declara('[data-theme="light"]'), declara('[data-theme="dark"]', "not print")];
    expect(claro.size).toBeGreaterThan(40);
    expect([...declara(":root", "(prefers-color-scheme: light), print")]).toEqual([...claro]);
    expect([...declara(":root")].filter(([variable]) => oscuro.has(variable))).toEqual([...oscuro]);
    expect([...oscuro.keys()]).toEqual([...claro.keys()]);
    const deLosDos = declara(":root, [data-theme]");
    expect([...claro].filter(([variable, valor]) => oscuro.get(variable) === valor || deLosDos.has(variable))).toEqual([]);
  });

  it("no lleva más clases que las del color de un componente, ni selectores de elemento", () => {
    const colores = ["brand", "secondary", "success", "warning", "danger", "info", "neutral"];
    expect(clasesDe(tokensCss)).toEqual(colores.map((color) => `ig-tone-${color}`));
    expect(tokensCss).not.toMatch(/^html\s*\{/m);
    expect(tokensCss).not.toMatch(/^::selection/m);
  });
});
