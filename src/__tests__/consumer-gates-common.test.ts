import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_CONSUMER_TS_VERSIONS,
  assertDistBuilt,
  consumerTsVersions,
} from "../../scripts/consumer-gates-common.mjs";

/**
 * Lo que comparten `test:consumer-pack` y `test:next-consumer`: QUÉ versiones
 * de TypeScript del consumer se miden y el guard de `dist/`.
 *
 * Los dos gates corren en CI con el default, así que un parseo que degradara
 * en silencio («variable vacía → default», «rango → se acepta») haría que el
 * job dijera haber medido algo que no midió. Por eso los casos de error son
 * la mitad de este fichero.
 */
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

describe("consumerTsVersions (CONSUMER_TS_VERSIONS)", () => {
  it("sin la variable devuelve el default, en una copia mutable", () => {
    const v = consumerTsVersions({});
    expect(v).toEqual([...DEFAULT_CONSUMER_TS_VERSIONS]);
    v.push("0.0.0");
    expect(consumerTsVersions({})).toEqual([...DEFAULT_CONSUMER_TS_VERSIONS]);
  });

  it("el README declara soportadas exactamente las líneas que mide el default", () => {
    // El README promete a los consumers lo que CI mide. Si el default gana
    // una versión que el README no declara, o el README declara una línea
    // que CI ya no mide (p. ej. se quita 5.9.3 del default para ahorrar
    // minutos), la promesa y el gate divergen en silencio.
    const readme = readFileSync(join(raiz, "README.md"), "utf8");
    const seccion = /^### TypeScript\r?\n([\s\S]*?)^## /m.exec(readme)?.[1] ?? "";
    const frase = /\*\*Versiones soportadas: TypeScript ([^*]+)\.\*\*/.exec(seccion)?.[1] ?? "";
    expect(frase).not.toBe("");
    const declaradas = [...frase.matchAll(/\d+\.\d+/g)].map((m) => m[0]).sort();
    const medidas = [
      ...new Set(DEFAULT_CONSUMER_TS_VERSIONS.map((v) => v.split(".").slice(0, 2).join("."))),
    ].sort();
    expect(declaradas).toEqual(medidas);
    for (const v of DEFAULT_CONSUMER_TS_VERSIONS) expect(seccion).toContain(v);
  });

  it("lista explícita: recorta espacios, ignora comas sobrantes y deduplica en orden", () => {
    expect(
      consumerTsVersions({ CONSUMER_TS_VERSIONS: " 7.1.2, 6.0.3,,7.1.2 " }),
    ).toEqual(["7.1.2", "6.0.3"]);
  });

  it("acepta prereleases exactas", () => {
    expect(
      consumerTsVersions({ CONSUMER_TS_VERSIONS: "7.2.0-dev.20261217.1" }),
    ).toEqual(["7.2.0-dev.20261217.1"]);
  });

  it("definida pero vacía es error, no «usa el default»", () => {
    expect(() => consumerTsVersions({ CONSUMER_TS_VERSIONS: "" })).toThrow(/vacía/);
    expect(() => consumerTsVersions({ CONSUMER_TS_VERSIONS: " , " })).toThrow(/vacía/);
  });

  it.each(["^7.1.0", "7.1", "latest", "7.x", ">=6", "v7.1.2"])(
    "rechaza «%s»: solo versiones exactas",
    (malo) => {
      expect(() => consumerTsVersions({ CONSUMER_TS_VERSIONS: `6.0.3,${malo}` })).toThrow(
        /exactas/,
      );
    },
  );
});

describe("assertDistBuilt", () => {
  const dirs: string[] = [];
  const repoFalso = () => {
    const d = mkdtempSync(join(tmpdir(), "reactigoded-dist-guard-"));
    dirs.push(d);
    return d;
  };
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  it("sin dist/ lanza nombrando lo que falta y `npm run build`", () => {
    const repo = repoFalso();
    expect(() => {
      assertDistBuilt(repo);
    }).toThrow(/^falta dist\/index\.js y dist\/index\.d\.ts\..*npm run build/s);
  });

  it("con solo el JS (build a medias) sigue lanzando por el .d.ts", () => {
    const repo = repoFalso();
    mkdirSync(join(repo, "dist"));
    writeFileSync(join(repo, "dist", "index.js"), "export {};\n");
    expect(() => {
      assertDistBuilt(repo);
    }).toThrow(/falta dist\/index\.d\.ts\./);
  });

  it("con dist/index.js y dist/index.d.ts no lanza", () => {
    const repo = repoFalso();
    mkdirSync(join(repo, "dist"));
    writeFileSync(join(repo, "dist", "index.js"), "export {};\n");
    writeFileSync(join(repo, "dist", "index.d.ts"), "export {};\n");
    expect(() => {
      assertDistBuilt(repo);
    }).not.toThrow();
  });
});
