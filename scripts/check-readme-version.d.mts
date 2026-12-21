/**
 * Declaration file para `check-readme-version.mjs`. Solo describe la superficie
 * exportada que usan los tests (`src/_audit/readme-version.test.ts`).
 * Mantener en sync manualmente con el script.
 */

/** SemVer: prerelease si hay un `-` antes de la metadata de build (`+…`). */
export declare function esPrerelease(version: string): boolean;

/** La cita `> **Estado**: …` del README: lo que sigue a `**Estado**:` y la cita entera. */
export declare function leerEstado(readme: string): { valor: string; texto: string } | null;

/** La cita que es lo primero tras el marcador `<!-- readme-version: … -->`; `""` si no la hay. */
export declare function leerBanner(readme: string): string;

/** La comprobación entera, pura: devuelve los errores (vacío = pasa). */
export declare function comprobarReadme(args: { version: string; readme: string }): string[];
