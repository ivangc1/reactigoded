import type { Plugin } from "vite";

export declare const ESTADOS: Readonly<Record<string, string>>;
export declare function hojasDeEstado(css?: string): Map<string, string>;
export declare function estados(): Plugin;
