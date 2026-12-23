import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

interface AllowlistEntry {
  pair: string;
  theme: "light" | "dark";
  deltaE_at_decision: number;
  decision_date: string;
  justification: string;
}

interface AllowlistData {
  _doc?: string;
  version: number;
  warn_threshold: number;
  error_threshold: number;
  drift_tolerance: number;
  allowlist: AllowlistEntry[];
}

const raw: unknown = JSON.parse(
  readFileSync(
    resolve(__dirname, "..", "..", "scripts", "perceptual-allowlist.json"),
    "utf8",
  ),
);
const data = raw as AllowlistData;

describe("la lista de colores que se parecen", () => {
  it("avisa antes de fallar", () => {
    expect(data.error_threshold).toBeLessThan(data.warn_threshold);
  });

  it("los dos umbrales son números positivos", () => {
    expect(data.warn_threshold).toBeGreaterThan(0);
    expect(Number.isFinite(data.warn_threshold)).toBe(true);
    expect(data.error_threshold).toBeGreaterThan(0);
    expect(Number.isFinite(data.error_threshold)).toBe(true);
  });

  // Con 0 no saltaría nunca, y con más de 1 saltaría siempre.
  it("drift_tolerance es una proporción", () => {
    expect(data.drift_tolerance).toBeGreaterThan(0);
    expect(data.drift_tolerance).toBeLessThanOrEqual(1);
  });

  it("version es un entero positivo", () => {
    expect(Number.isInteger(data.version)).toBe(true);
    expect(data.version).toBeGreaterThanOrEqual(1);
  });

  it("cada par lleva su motivo y su fecha", () => {
    for (const entry of data.allowlist) {
      expect(entry.justification.length).toBeGreaterThan(20);
      expect(entry.decision_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  // El script busca «malum-rutilus»: un «rutilus-malum» no valdría para nada.
  it("cada par va en orden alfabético", () => {
    for (const entry of data.allowlist) {
      const parts = entry.pair.split("-");
      expect(parts).toHaveLength(2);
      const [a, b] = parts as [string, string];
      expect(a.length).toBeGreaterThan(0);
      expect(b.length).toBeGreaterThan(0);
      expect(a < b).toBe(true);
    }
  });

  it("cada par sale una vez por tema", () => {
    const seen = new Set<string>();
    for (const entry of data.allowlist) {
      const key = `${entry.pair}|${entry.theme}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it("el tema es `light` o `dark`", () => {
    for (const entry of data.allowlist) {
      expect(["light", "dark"]).toContain(entry.theme);
    }
  });

  // Si al cambiar la paleta un par deja de parecerse, sobra en la lista.
  it("todos se parecen de verdad", () => {
    for (const entry of data.allowlist) {
      expect(entry.deltaE_at_decision).toBeLessThan(data.warn_threshold);
      expect(entry.deltaE_at_decision).toBeGreaterThan(0);
    }
  });

  it("ninguna fecha es futura", () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const entry of data.allowlist) {
      expect(entry.decision_date <= today).toBe(true);
    }
  });
});
