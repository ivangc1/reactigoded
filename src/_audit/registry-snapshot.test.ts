/**
 * registry-snapshot.test.ts — leer el registro justo después de publicar.
 *
 * Fija el comportamiento de `scripts/registry-snapshot.mjs`, las dos lecturas
 * del registro del paso «Registrar la publicación en la GitHub Release» de
 * `release.yml` y la de «Publicar» cuando `npm publish` falla. Antes eran
 * `npm view` sin espera; la clase de fallo es la de rc.2/rc.3 (el publish
 * escribe y la lectura tarda en reflejarlo), con una forma más: un `dist-tags`
 * atrasado es un JSON VÁLIDO que todavía no apunta a la versión nueva.
 *
 * npm se INYECTA (`ejecutar`), igual que en `verify-provenance.test.ts`: sin
 * red y sin mock de módulo. Los pasos del workflow, con el script de verdad y
 * un npm de mentira en el PATH, están en `release-workflow.test.ts`.
 */
import { afterEach, describe, it, expect, vi } from "vitest";
import { spawnSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  errorDeUso,
  leerDistTags,
  leerVersion,
  parseArgs,
  tomarInstantanea,
} from "../../scripts/registry-snapshot.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const SCRIPT = resolve(here, "../../scripts/registry-snapshot.mjs");

const VERSION = "1.0.0";
const OPTS = { pkg: "reactigoded", version: VERSION, distTag: "latest" };
const ATRASADO = { beta: "1.0.0-beta.26", latest: "1.0.0-beta.26", rc: "1.0.0-rc.3" };
const AL_DIA = { ...ATRASADO, latest: VERSION };
const META = { gitHead: "c0ffee", dist: { integrity: "sha512-AAAA" } };

const fallo = (stderr: string): Error & { stderr: string } =>
  Object.assign(new Error("Command failed"), { stderr });
const E404 = "npm error code E404\nnpm error 404 No match found for version 1.0.0";
const sinDormir = (): Promise<void> => Promise.resolve();

/** Un registro de mentira que responde por la secuencia dada, una lectura cada vez. */
function registro(secuencia: (object | Error)[]) {
  const estado = { lecturas: 0 };
  const ejecutar = (): Promise<string> => {
    const r = secuencia[Math.min(estado.lecturas, secuencia.length - 1)];
    estado.lecturas += 1;
    if (r instanceof Error) return Promise.reject(r);
    return Promise.resolve(JSON.stringify(r));
  };
  return { estado, ejecutar };
}

describe("leerDistTags — espera a que el dist-tag apunte a la versión", () => {
  it("coherente a la primera: una lectura y ninguna espera", async () => {
    const { estado, ejecutar } = registro([AL_DIA]);
    const dormidas: number[] = [];
    const r = await leerDistTags(OPTS, {
      ejecutar,
      limite: Date.now() + 180_000,
      dormir: (ms) => {
        dormidas.push(ms);
        return Promise.resolve();
      },
    });
    expect(r).toEqual({ distTags: AL_DIA, coherente: true, intentos: 1 });
    expect(estado.lecturas).toBe(1);
    expect(dormidas).toEqual([]);
  });

  it("una réplica atrasada se reintenta hasta que el dist-tag apunta a la versión", async () => {
    // El caso que tumbaba el job después de publicar: el JSON es válido, solo
    // que todavía dice beta.26.
    const { estado, ejecutar } = registro([ATRASADO, ATRASADO, AL_DIA]);
    const dormidas: number[] = [];
    const avisos: string[] = [];
    const r = await leerDistTags(OPTS, {
      ejecutar,
      limite: Date.now() + 180_000,
      dormir: (ms) => {
        dormidas.push(ms);
        return Promise.resolve();
      },
      log: (l) => avisos.push(l),
    });
    expect(r.coherente).toBe(true);
    expect(r.distTags.latest).toBe(VERSION);
    expect(estado.lecturas).toBe(3);
    // Backoff del mecanismo compartido con verify-provenance: 2 s, 4 s, …
    expect(dormidas).toEqual([2000, 4000]);
    expect(avisos[0]).toMatch(/dist-tags\.latest = 1\.0\.0-beta\.26, todavía no 1\.0\.0/);
  });

  it("agotada la espera NO lanza: devuelve lo observado y decide el guard del workflow", async () => {
    const { estado, ejecutar } = registro([ATRASADO]);
    const r = await leerDistTags(OPTS, { ejecutar, limite: Date.now() + 20, dormir: sinDormir });
    expect(r.coherente).toBe(false);
    expect(r.distTags).toEqual(ATRASADO);
    expect(estado.lecturas).toBeGreaterThan(1);
  });

  it("sin presupuesto (reconcile) es UNA lectura, y lo observado sale tal cual", async () => {
    // En reconcile un canal que se movió es la respuesta, no un retraso:
    // esperar solo aplazaría el mismo error del guard.
    const { estado, ejecutar } = registro([ATRASADO, AL_DIA]);
    const r = await leerDistTags(OPTS, { ejecutar, limite: Date.now(), dormir: sinDormir });
    expect(r).toEqual({ distTags: ATRASADO, coherente: false, intentos: 1 });
    expect(estado.lecturas).toBe(1);
  });

  it("un E404 del paquete (aún no visible) se reintenta como «todavía no»", async () => {
    const { estado, ejecutar } = registro([fallo(E404), AL_DIA]);
    const r = await leerDistTags(OPTS, { ejecutar, limite: Date.now() + 180_000, dormir: sinDormir });
    expect(r.coherente).toBe(true);
    expect(estado.lecturas).toBe(2);
  });

  it("un E404 agotado lanza, y el mensaje dice E404 (no «dist-tag no propagado»)", async () => {
    const { ejecutar } = registro([fallo(E404)]);
    await expect(
      leerDistTags(OPTS, { ejecutar, limite: Date.now() + 20, dormir: sinDormir }),
    ).rejects.toThrow(/E404/);
  });

  it("un fallo que no es E404 es terminal a la primera: informa mejor que un timeout", async () => {
    const { estado, ejecutar } = registro([fallo("npm error code E401 Unauthorized"), AL_DIA]);
    await expect(
      leerDistTags(OPTS, { ejecutar, limite: Date.now() + 180_000, dormir: sinDormir }),
    ).rejects.toThrow(/E401/);
    expect(estado.lecturas).toBe(1);
  });

  it("un documento que no es un objeto es fallo de lectura, no una observación", async () => {
    const { ejecutar } = registro([["latest"]]);
    await expect(
      leerDistTags(OPTS, { ejecutar, limite: Date.now() + 180_000, dormir: sinDormir }),
    ).rejects.toThrow(/no devolvió un objeto/);
  });
});

describe("tomarInstantanea — las dos lecturas con UN presupuesto", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /** npm de mentira que responde según los argumentos, como el de verdad. */
  function npm(respuestas: { version: (object | Error)[]; distTags: (object | Error)[] }) {
    const llamadas: string[][] = [];
    const cursor = { version: 0, distTags: 0 };
    const ejecutar = (args: string[]): Promise<string> => {
      llamadas.push(args);
      const clave = args.includes("dist-tags") ? "distTags" : "version";
      const lista = respuestas[clave];
      const r = lista[Math.min(cursor[clave], lista.length - 1)];
      cursor[clave] += 1;
      if (r instanceof Error) return Promise.reject(r);
      return Promise.resolve(JSON.stringify(r));
    };
    return { llamadas, ejecutar };
  }

  it("ejecuta EXACTAMENTE los dos `npm view` que hacía el workflow", async () => {
    // Paridad con las líneas que sustituye:
    //   npm view "reactigoded@$VERSION" --json
    //   npm view reactigoded dist-tags --json
    const { llamadas, ejecutar } = npm({ version: [META], distTags: [AL_DIA] });
    await tomarInstantanea({ ...OPTS, waitForPublish: 180 }, { ejecutar, dormir: sinDormir });
    expect(llamadas).toEqual([
      ["view", "reactigoded@1.0.0", "--json"],
      ["view", "reactigoded", "dist-tags", "--json"],
    ]);
  });

  it("la ruta del publish: versión visible tras un E404 y dist-tags atrasado una vez", async () => {
    const { ejecutar } = npm({ version: [fallo(E404), META], distTags: [ATRASADO, AL_DIA] });
    const avisos: string[] = [];
    const r = await tomarInstantanea(
      { ...OPTS, waitForPublish: 180 },
      { ejecutar, dormir: sinDormir, log: (l) => avisos.push(l) },
    );
    expect(r.meta).toEqual(META);
    expect(r.coherente).toBe(true);
    expect(r.espera).toBe(180);
    // El log cuenta lo que pasó, en orden: E404, versión visible, dist-tag atrasado.
    const orden = [/todavía no visible \(E404\)/, /✓ reactigoded@1\.0\.0 visible/, /todavía no 1\.0\.0/].map(
      (re) => avisos.findIndex((l) => re.test(l)),
    );
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });

  it("lo que gasta la lectura de la versión ya no lo tiene la de los dist-tags", async () => {
    // Reloj de mentira: `dormir` no espera, ADELANTA el reloj. Con un plazo
    // propio para los dist-tags el peor caso sería el doble (2 × 180 s) y
    // ningún otro test lo notaría.
    vi.useFakeTimers({ now: 0, toFake: ["Date"] });
    let versionVisibleEn = -1;
    const ejecutar = (args: string[]): Promise<string> => {
      if (args.includes("dist-tags")) return Promise.resolve(JSON.stringify(ATRASADO));
      if (Date.now() < 170_000) return Promise.reject(fallo(E404));
      versionVisibleEn = Date.now();
      return Promise.resolve(JSON.stringify(META));
    };
    const r = await tomarInstantanea(
      { ...OPTS, waitForPublish: 180 },
      {
        ejecutar,
        dormir: (ms) => {
          vi.setSystemTime(Date.now() + ms);
          return Promise.resolve();
        },
      },
    );
    // La versión apareció con casi todo gastado, y a los dist-tags solo les
    // quedó el resto: varias lecturas, pero ni un segundo más allá del límite.
    expect(versionVisibleEn).toBeGreaterThanOrEqual(170_000);
    expect(versionVisibleEn).toBeLessThan(180_000);
    expect(r.intentos).toBeGreaterThan(1);
    expect(r.coherente).toBe(false);
    expect(Date.now()).toBe(180_000);
  });

  it("presupuesto 0 (reconcile): sin espera en ninguna de las dos lecturas", async () => {
    const { llamadas, ejecutar } = npm({ version: [META], distTags: [ATRASADO, AL_DIA] });
    const r = await tomarInstantanea({ ...OPTS, waitForPublish: 0 }, { ejecutar, dormir: sinDormir });
    expect(r.coherente).toBe(false);
    expect(llamadas).toHaveLength(2);
  });

  it("sin la versión no hay registro: un E404 sin presupuesto falla y no lee los dist-tags", async () => {
    const { llamadas, ejecutar } = npm({ version: [fallo(E404)], distTags: [AL_DIA] });
    await expect(
      tomarInstantanea({ ...OPTS, waitForPublish: 0 }, { ejecutar, dormir: sinDormir }),
    ).rejects.toThrow(/no está publicado/);
    expect(llamadas).toHaveLength(1);
  });

  it.each([Number.NaN, -1, 3601])("rechaza el presupuesto %s antes de tocar el registro", async (valor) => {
    const { llamadas, ejecutar } = npm({ version: [META], distTags: [AL_DIA] });
    await expect(
      tomarInstantanea({ ...OPTS, waitForPublish: valor }, { ejecutar, dormir: sinDormir }),
    ).rejects.toThrow(/wait-for-publish inválido/);
    expect(llamadas).toEqual([]);
  });
});

describe("leerVersion — ¿está la versión en el registro? (`--check-exists`)", () => {
  const PREGUNTA = { pkg: "reactigoded", version: VERSION, waitForPublish: 180 };

  it("una réplica atrasada no es la respuesta: espera y la encuentra", async () => {
    const { estado, ejecutar } = registro([fallo(E404), fallo(E404), META]);
    const dormidas: number[] = [];
    const meta = await leerVersion(PREGUNTA, {
      ejecutar,
      dormir: (ms) => {
        dormidas.push(ms);
        return Promise.resolve();
      },
    });
    expect(meta).toEqual(META);
    expect(estado.lecturas).toBe(3);
    expect(dormidas).toEqual([2000, 4000]);
  });

  it("si no aparece en el plazo, lanza: el workflow no puede seguir como «ya publicada»", async () => {
    const { ejecutar } = registro([fallo(E404)]);
    await expect(
      leerVersion({ ...PREGUNTA, waitForPublish: 0.02 }, { ejecutar, dormir: sinDormir }),
    ).rejects.toThrow(/sigue sin aparecer/);
  });

  it("no poder leer NO es que exista: un fallo que no es E404 lanza a la primera", async () => {
    const { estado, ejecutar } = registro([fallo("npm error code E401 Unauthorized"), META]);
    await expect(leerVersion(PREGUNTA, { ejecutar, dormir: sinDormir })).rejects.toThrow(/E401/);
    expect(estado.lecturas).toBe(1);
  });
});

describe("CLI", () => {

  it("parseArgs no confunde el valor de una flag con el posicional", () => {
    const a = parseArgs([
      "--dist-tag", "rc", "1.0.0-rc.4", "--wait-for-publish", "180",
      "--meta-out", "/tmp/m.json", "--dist-tags-out", "/tmp/t.json",
    ]);
    expect(a).toEqual({
      version: "1.0.0-rc.4",
      pkg: "reactigoded",
      distTag: "rc",
      waitForPublish: 180,
      metaOut: "/tmp/m.json",
      distTagsOut: "/tmp/t.json",
      checkExists: false,
    });
    expect(parseArgs(["1.0.0"]).waitForPublish).toBe(0);
    expect(parseArgs(["1.0.0", "--check-exists"]).checkExists).toBe(true);
  });

  it("una flag sin valor no se queda con el nombre de la siguiente", () => {
    const a = parseArgs(["1.0.0", "--dist-tag", "--meta-out", "m.json"]);
    expect(a.distTag).toBeUndefined();
    expect(a.metaOut).toBe("m.json");
  });

  const INSTANTANEA = ["1.0.0", "--dist-tag", "rc", "--meta-out", "m.json", "--dist-tags-out", "t.json"];

  it("las dos formas que usa release.yml son correctas", () => {
    expect(errorDeUso(parseArgs([...INSTANTANEA, "--wait-for-publish", "180"]))).toBeNull();
    expect(errorDeUso(parseArgs([...INSTANTANEA, "--wait-for-publish", "0"]))).toBeNull();
    expect(errorDeUso(parseArgs(["1.0.0", "--check-exists", "--wait-for-publish", "180"]))).toBeNull();
  });

  // El vacío es el que daría una variable de entorno mal escrita en el workflow
  // (`--wait-for-publish "$X"`): `Number("")` es 0 y apagaría la espera en
  // silencio.
  it.each([
    ["--wait-for-publish sin valor, al final", ["1.0.0", "--check-exists", "--wait-for-publish"], /inválido/],
    ["--wait-for-publish seguida de otra flag", ["1.0.0", "--wait-for-publish", "--check-exists"], /inválido/],
    ["--wait-for-publish vacío", ["1.0.0", "--check-exists", "--wait-for-publish", ""], /inválido/],
    ["--wait-for-publish no numérico", [...INSTANTANEA, "--wait-for-publish", "pronto"], /inválido/],
    ["--wait-for-publish fuera de rango", [...INSTANTANEA, "--wait-for-publish", "3601"], /inválido/],
    ["sin versión", ["--check-exists"], /falta la versión/],
    ["sin --dist-tags-out", ["1.0.0", "--dist-tag", "rc", "--meta-out", "m.json"], /faltan/],
    ["--pkg sin valor", ["1.0.0", "--check-exists", "--pkg"], /--pkg/],
  ])("%s es un error de uso", (_caso, args, motivo) => {
    expect(errorDeUso(parseArgs(args))).toMatch(motivo);
  });

  // Ejecuta el script de verdad: también comprueba que el guard de invocación
  // directa (`import.meta.url === argv[1]`) funciona en esta plataforma, o el
  // paso del workflow no haría nada y saldría 0. Un error de uso es 2, no 1: el
  // 1 es una respuesta («no está» o «no se pudo leer»).
  it.each([
    ["faltan argumentos", ["1.0.0"]],
    ["--wait-for-publish sin valor", ["1.0.0", "--check-exists", "--wait-for-publish"]],
  ])(
    "un error de uso (%s) sale 2 con el uso, sin tocar el registro",
    (_caso, args) => {
      const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
      expect(r.status, r.stderr).toBe(2);
      expect(r.stderr).toMatch(/uso: node scripts\/registry-snapshot\.mjs/);
      expect(r.stdout).toBe("");
    },
    120_000,
  );
});
