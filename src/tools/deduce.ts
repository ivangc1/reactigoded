/**
 * Las clases que no están en la hoja, pero se sabe lo que harían porque están sus hermanas. Así vale cualquier paso y
 * cualquier color sin que la hoja tenga que llevarlos todos:
 *
 * - `ig-p-13`: de `ig-p-12` a `ig-p-14` solo cambia un número, y cambia con el paso.
 * - `ig-w-5/7`: esa parte de lo que mide `ig-w-full`. `ig-aspect-3/2`: esa proporción, como `ig-aspect-square`.
 * - `ig-border-neutral-300`: lo que hace `ig-border-brand`, con otro color. `ig-tone-acme`, con uno tuyo.
 * - `ig-text-brand/60`: ese color, al 60 %.
 */
import type { Rule } from "./sheet.ts";

/** Un número suelto: `-4`, `.5`. No el de un nombre (`--ig-space-4`) ni el de un color (`#000`). */
const NUMBER = /(?<![\w#-])-?(?:\d+(?:\.\d+)?|\.\d+)/g;

/** Una declaración que pone un color y nada más. */
const COLOR = /^(--ig-gradient-\w+|[\w-]*(?:color|tint)|fill|stroke):\s*(var\(--ig-[\w-]+\)|#\w+|currentColor|transparent)(,?;?)$/i;

/** Lo que vale un token que es un color. */
const COLOR_VALUE = /^(?:#|white$|black$|(?:color-mix|light-dark|oklch|rgb)\()/;

/** Lo que se cuenta, y no puede ser 0: `repeat(0, 1fr)`, `span 0`, la línea 0. */
const NO_ZERO = /(?:repeat\(|span |(?:clamp|columns|end|orphans|start|widows):\s*)0/;

const round = (value: number): string => String(Number(value.toFixed(6)));

/** El número de un nombre. Con ceros de más no vale: `ig-p-05` parece medio paso, y serían cinco. */
const toNumber = (text: string): number => (String(Number(text)) === text ? Number(text) : Number.NaN);

/** Todas las duraciones en segundos: la hoja publicada, que va minificada, mezcla `75ms` y `.1s`. */
const inSeconds = (body: string): string => body.replace(/(\d*\.?\d+)ms\b/g, (_, value: string) => `${round(Number(value) / 1000)}s`);

/** El cuerpo de una regla en otro paso, visto lo que cambia entre dos. `null` si los números no van con el paso. */
function bodyAt(step: number, [first, one]: [number, string], [second, other]: [number, string]): string | null {
  if (one.replace(NUMBER, "0") !== other.replace(NUMBER, "0")) return null;
  const others = other.match(NUMBER) ?? [];
  const numbers = (one.match(NUMBER) ?? []).map((number, i) => {
    if (Number(number) === Number(others[i])) return number;
    const rate = Number(number) / first;
    return Math.abs(Number(others[i]) / second - rate) < 1e-6 ? round(rate * step) : null;
  });
  let i = 0;
  return numbers.includes(null) ? null : one.replace(NUMBER, () => numbers[i++] ?? "");
}

/** Las mismas reglas con un trozo cambiado. Nada, si no está en ninguna. */
function swap(rules: Rule[], from: string, to: string): Rule[] | undefined {
  if (!rules.some(({ body }) => body.includes(from))) return undefined;
  return rules.map((rule) => ({ ...rule, body: rule.body.replaceAll(from, to) }));
}

/**
 * @param classes  Las de la hoja.
 * @param tokens   Lo que vale cada token.
 * @param own      Los colores de quien usa la librería: `acme`, si en su CSS hay un `--ig-acme`.
 */
export function createDeduction(classes: ReadonlyMap<string, Rule[]>, tokens: ReadonlyMap<string, string>, own: readonly string[]) {
  /** Las clases con número de cada familia (`ig-p-`), de menor a mayor. La del 0 no dice cuánto cambia con cada paso. */
  const families = new Map<string, [step: number, rules: Rule[]][]>();
  for (const [name, rules] of classes) {
    const [, family = "", step] = /^(.+-)(\d+(?:\.\d+)?)$/.exec(name) ?? [];
    if (Number(step) > 0) families.set(family, [...(families.get(family) ?? []), [Number(step), rules]]);
  }
  for (const members of families.values()) members.sort(([a], [b]) => a - b);

  const isColor = (value: string): boolean => {
    const [, name] = /^var\((--ig-[\w-]+)\)$/.exec(value) ?? [];
    return name ? isColor(tokens.get(name) ?? "") : COLOR_VALUE.test(value);
  };
  const colors = [...own, ...[...tokens].flatMap(([name, value]) => (isColor(value) ? [name.slice("--ig-".length)] : []))];
  const COLORED = new RegExp(`^(.+-)(?:${colors.join("|")})(-sm|-lg)?$`);

  /** Las reglas de una clase, con lo que valen esos tokens en lugar de su nombre: `var(--ig-duration-75)` es `75ms`. */
  const open = (name: string, names: RegExp): Rule[] =>
    (classes.get(name) ?? []).map((rule) => ({ ...rule, body: openBody(rule.body, names) }));
  const openBody = (body: string, names: RegExp): string =>
    body.replace(/var\((--ig-[\w-]+)\)/g, (token, name: string) => (names.test(name) && tokens.get(name)) || token);

  function byStep(name: string): Rule[] | undefined {
    const [, family = "", text = ""] = /^(.+-)(\d+(?:\.\d+)?)$/.exec(name) ?? [];
    const step = toNumber(text);
    const members = families.get(family) ?? [];
    const [low, high] = [members[0], members.at(-1)];
    if (!low || !high || low === high) return undefined;
    const measures = (rule: Rule | undefined) => inSeconds(openBody(rule?.body ?? "", /\d$/));
    const [, near] = members.findLast(([other]) => other < step) ?? low;
    const rules: Rule[] = [];
    for (const [i, rule] of near.entries()) {
      const body = bodyAt(step, [low[0], measures(low[1][i])], [high[0], measures(high[1][i])]);
      if (body === null || (step === 0 && NO_ZERO.test(body))) return undefined;
      rules.push({ ...rule, body });
    }
    // Un cuarto de paso es 1 px. Lo que no se mide en pasos (`ig-z-15`, `ig-grid-cols-9`) va de uno en uno.
    const smallest = rules.some(({ body }) => body.includes("--ig-space-unit")) ? 0.25 : 1;
    return step % smallest === 0 ? rules : undefined;
  }

  function byFraction(name: string): Rule[] | undefined {
    const [, family = "", part = "", whole = ""] = /^(.+-)(\d+)\/(\d+)$/.exec(name) ?? [];
    const share = toNumber(part) / toNumber(whole);
    if (!Number.isFinite(share)) return undefined;
    return (
      swap(open(`${family}full`, /^$/), "100%", `${round(100 * share)}%`) ??
      swap(open(`${family}square`, /-square$/), "1 / 1", `${part} / ${whole}`)
    );
  }

  function byColor(name: string): Rule[] | undefined {
    const [, family = "", size = ""] = COLORED.exec(name) ?? [];
    const color = name.slice(family.length, name.length - size.length);
    // Se leería a sí misma.
    if (name === "ig-tone-tone") return undefined;
    const rules = open(`${family}brand${size}`, /^--ig-(?!text-on-).+-brand/);
    // El color, y el del texto que va encima, que no lo tienen todos.
    const used = ["--ig-", "--ig-text-on-"].filter((start) => rules.some(({ body }) => body.includes(`var(${start}brand)`)));
    if (used.length === 0 || used.some((start) => !tokens.has(start + color) && !own.includes(color))) return undefined;
    return used.reduce((all, start) => swap(all, `var(${start}brand)`, `var(${start}${color})`) ?? all, rules);
  }

  function byOpacity(name: string): Rule[] | undefined {
    const [, solid = "", percent = ""] = /^(.+)\/(\d+)$/.exec(name) ?? [];
    const [rule, ...rest] = classes.get(solid) ?? byColor(solid) ?? [];
    if (!(toNumber(percent) <= 100) || !rule || !COLOR.test(rule.body)) return undefined;
    return [{ ...rule, body: rule.body.replace(COLOR, `$1: color-mix(in srgb, $2 ${percent}%, transparent)$3`) }, ...rest];
  }

  return (name: string): Rule[] | undefined => byStep(name) ?? byFraction(name) ?? byColor(name) ?? byOpacity(name);
}
