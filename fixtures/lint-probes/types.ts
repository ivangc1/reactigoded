// Sondas TypeScript: type-aware (oxlint-tsgolint) y nativas. Marcador por línea:
// [ID] regla(s) que deben dispararse en ESA línea; [NEG …] la línea debe callar.
// Prefijos de los IDs (leyenda en scripts/check-lint-probes.mjs): P = paridad, V = casos límite,
// N = las 3 reglas que typescript-eslint 8.76 añadió a strictTypeChecked.

function cargar(): Promise<number> {
  return Promise.resolve(1);
}

export function p01(): void {
  cargar(); // [P01] typescript(no-floating-promises)
}

export function p09(n: number): string {
  return `n=${n}`; // [P09] typescript(restrict-template-expressions) — allowNumber: false
}

export function v02n(u: URL, e: Error): string {
  return `${u} ${e}`; // [NEG V02n] restrict-template-expressions: URL y Error están en su `allow` por defecto
}

export async function p11(): Promise<number> {
  try {
    return cargar(); // [P11] typescript(return-await) — "error-handling-correctness-only"
  } catch {
    return 0;
  }
}

export function p02(texto: string): unknown {
  return JSON.parse(texto).foo; // [P02] typescript(no-unsafe-member-access)
}

interface Caja {
  a: string;
}
export type Vaciada = Omit<Caja, "a">; // [N01] typescript(no-generated-empty-object-type)

export class Punto {
  x = 0;
  y = 0;
}
export const puntoLiteral: Punto = { x: 1, y: 2 }; // [N02] typescript(no-unsafe-class-instance-assignment)

export enum Fruta {
  Manzana,
  Pera,
}
export const frutaCruda: Fruta = 1; // [N03] typescript(no-unsafe-enum-assignment)

export function v03(s: string): number {
  return s?.length; // [V03] typescript(no-unnecessary-condition) — nursery
}

export function negTsconfig(xs: readonly { a: number }[]): number {
  const primero = xs[0];
  if (primero) return primero.a; // [NEG tsconfig] calla solo si tsgolint usa el tsconfig.json de la fixture (noUncheckedIndexedAccess)
  return 0;
}

export function v06(): boolean {
  return document.execCommand("copy"); // [V06] typescript(no-deprecated)
}

// [P12] typescript(ban-ts-comment) en la línea siguiente: descripción de 4 caracteres (< minimumDescriptionLength 10)
// @ts-expect-error: poco
export const p12: number = "x";

export function u01(): number {
  const _sinUsar = 1; // [U01] eslint(no-unused-vars) — sin varsIgnorePattern: `_x` también cuenta
  return 2;
}

export function neg3(props: { a: string; b: number }): { b: number } {
  const { a: _a, ...resto } = props; // [NEG3] no-unused-vars con ignoreRestSiblings: true
  return resto;
}

// [DIR] directiva sin uso → error (options.reportUnusedDisableDirectives: "error"): es lo que obliga a retirar las de Stepper.tsx
// oxlint-disable-next-line typescript/no-explicit-any -- sonda: no hay nada que suprimir en la línea siguiente
export const sinNadaQueSuprimir: number = 1;
