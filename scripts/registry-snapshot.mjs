#!/usr/bin/env node
/**
 * registry-snapshot.mjs — lo que el registro de npm dice de una versión, con espera.
 *
 * Recién publicada, una versión tarda en verse: npm la analiza antes, y la CDN guarda copias. Eso
 * no siempre es un 404: una copia atrasada de los dist-tags es un JSON bueno que todavía no apunta
 * a ella. La espera es la de `verify-provenance.mjs`.
 *
 * INSTANTÁNEA (lo normal), para registrar la publicación en la Release:
 * 1. Lee `npm view <pkg>@<versión> --json`, y repite mientras dé 404.
 * 2. Lee `npm view <pkg> dist-tags --json`, y repite mientras el dist-tag no apunte a la versión.
 * 3. Escribe los dos documentos. El plazo es uno para las dos lecturas.
 *
 * No decide si está bien. Si se acaba el plazo y el dist-tag apunta a otra versión, avisa
 * (`::warning::`) y escribe lo que ha visto: lo juzga el paso de `release.yml`, porque a mano que
 * apunte a otra es una respuesta (el canal ha avanzado). No poder leer sí es un fallo.
 *
 * `--check-exists`, para cuando `npm publish` falla: solo la lectura 1. Dice si la versión está, no
 * qué lleva dentro. Eso lo comprueba `verify-provenance.mjs` en el paso siguiente.
 *
 *   node scripts/registry-snapshot.mjs <versión> --dist-tag <tag> \
 *     --meta-out <fichero> --dist-tags-out <fichero> \
 *     [--pkg reactigoded] [--wait-for-publish <segundos>]
 *   node scripts/registry-snapshot.mjs <versión> --check-exists \
 *     [--pkg reactigoded] [--wait-for-publish <segundos>]
 *
 * Sale con 0 si ha escrito los dos ficheros, o si la versión está; con 1 si no está o no se ha podido
 * leer; con 2, sin tocar el registro, si los argumentos no valen.
 */
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  ejecutarNpm,
  esVersionAusente,
  leerDelRegistro,
  limiteDePropagacion,
  reintentarMientrasPropague,
  segundosDeEspera,
} from "./verify-provenance.mjs";

const dormirDeVerdad = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Lee los dist-tags hasta que `dist-tags[distTag]` sea la versión o llegue `limite`.
 *
 * Si se acaba el plazo y apunta a otra, devuelve lo leído con `coherente: false`. Lanza si no ha
 * podido leerlos: un 404 hasta el final, o cualquier otro fallo de npm, a la primera.
 */
export async function leerDistTags(opts, { ejecutar, dormir, limite, log } = {}) {
  const correr = ejecutar ?? (() => ejecutarNpm(["view", opts.pkg, "dist-tags", "--json"]));
  const avisar = log ?? (() => {});
  let observados = null;
  let intentos = 0;
  let ultimoFueE404 = false;
  try {
    const distTags = await reintentarMientrasPropague(
      async () => {
        intentos += 1;
        let leidos;
        try {
          leidos = JSON.parse(await correr());
        } catch (err) {
          const stderr = String(err?.stderr ?? "");
          // Un 404 aquí es del paquete entero: su primera publicación.
          ultimoFueE404 = esVersionAusente(stderr);
          if (ultimoFueE404) throw err;
          throw new Error(
            `npm view ${opts.pkg} dist-tags falló:\n${`${stderr}\n${err?.message ?? ""}`.trim()}`,
            { cause: err },
          );
        }
        ultimoFueE404 = false;
        if (leidos === null || typeof leidos !== "object" || Array.isArray(leidos)) {
          throw new Error(`npm view ${opts.pkg} dist-tags no devolvió un objeto: ${JSON.stringify(leidos)}`);
        }
        observados = leidos;
        if (leidos[opts.distTag] === opts.version) return leidos;
        avisar(
          `… dist-tags.${opts.distTag} = ${String(leidos[opts.distTag] ?? "(ninguno)")}, ` +
            `todavía no ${opts.version} (lectura ${String(intentos)})`,
        );
        throw Object.assign(new Error("dist-tag aún no propagado"), { distTagPendiente: true });
      },
      {
        esAusente: (err) => err?.distTagPendiente === true || esVersionAusente(String(err?.stderr ?? "")),
        limite: limite ?? Date.now(),
        pausa: dormir ?? dormirDeVerdad,
        mensajeAgotado: () =>
          ultimoFueE404
            ? `el paquete ${opts.pkg} sigue sin aparecer en el registro (E404) al leer sus dist-tags.`
            : `dist-tags.${opts.distTag} no llegó a apuntar a ${opts.version}.`,
      },
    );
    return { distTags, coherente: true, intentos };
  } catch (err) {
    if (err?.cause?.distTagPendiente === true && observados !== null) {
      return { distTags: observados, coherente: false, intentos };
    }
    throw err;
  }
}

/**
 * El documento de la versión, con espera. Lanza si no está o si no se puede leer.
 *
 * Las pruebas pasan `ejecutar(args)`, que hace de npm. Con `limite`, comparte el plazo con otra lectura.
 */
export async function leerVersion(opts, { ejecutar, dormir, limite, log } = {}) {
  const avisar = log ?? (() => {});
  const pausa = dormir ?? dormirDeVerdad;
  const meta = await leerDelRegistro(
    { pkg: opts.pkg, version: opts.version, waitForPublish: opts.waitForPublish },
    {
      ...(limite === undefined ? {} : { limite }),
      dormir: async (ms) => {
        avisar(
          `… ${opts.pkg}@${opts.version} todavía no visible (E404); ` +
            `nueva lectura en ${(ms / 1000).toFixed(0)} s`,
        );
        await pausa(ms);
      },
      ...(ejecutar ? { ejecutar: () => ejecutar(["view", `${opts.pkg}@${opts.version}`, "--json"]) } : {}),
    },
  );
  avisar(`✓ ${opts.pkg}@${opts.version} visible (gitHead ${String(meta?.gitHead ?? "<ausente>")})`);
  return meta;
}

/** Las dos lecturas, con un plazo para las dos. */
export async function tomarInstantanea(opts, { ejecutar, dormir, log } = {}) {
  const { espera, limite } = limiteDePropagacion(opts.waitForPublish);
  const avisar = log ?? (() => {});
  const meta = await leerVersion(opts, { ejecutar, dormir, limite, log: avisar });
  const tags = await leerDistTags(opts, {
    limite,
    dormir: dormir ?? dormirDeVerdad,
    log: avisar,
    ...(ejecutar ? { ejecutar: () => ejecutar(["view", opts.pkg, "dist-tags", "--json"]) } : {}),
  });
  return { meta, ...tags, espera };
}

const VALUE_FLAGS = new Set(["pkg", "dist-tag", "wait-for-publish", "meta-out", "dist-tags-out"]);

const USO =
  "uso: node scripts/registry-snapshot.mjs <versión> --dist-tag <tag> \\\n" +
  "       --meta-out <fichero> --dist-tags-out <fichero> [--pkg <nombre>] [--wait-for-publish <s>]\n" +
  "     node scripts/registry-snapshot.mjs <versión> --check-exists [--pkg <nombre>] [--wait-for-publish <s>]";

export function parseArgs(argv) {
  // Una opción sin valor, al final o seguida de otra, da `undefined`.
  const flag = (name, fallback = undefined) => {
    const i = argv.indexOf(`--${name}`);
    if (i === -1) return fallback;
    const valor = argv[i + 1];
    return valor === undefined || valor.startsWith("--") ? undefined : valor;
  };
  // El valor de una opción no es el argumento suelto (la versión).
  const positional = argv.filter((a, i) => {
    if (a.startsWith("--")) return false;
    const prev = argv[i - 1];
    return !(prev?.startsWith("--") && VALUE_FLAGS.has(prev.slice(2)));
  });
  return {
    version: positional[0],
    pkg: flag("pkg", "reactigoded"),
    distTag: flag("dist-tag"),
    waitForPublish: segundosDeEspera(flag("wait-for-publish", "0")),
    metaOut: flag("meta-out"),
    distTagsOut: flag("dist-tags-out"),
    checkExists: argv.includes("--check-exists"),
  };
}

/** Qué está mal en la invocación, o `null`. Se decide antes de leer nada. */
export function errorDeUso(opts) {
  if (!opts.version) return "falta la versión.";
  if (!opts.pkg) return "--pkg va sin valor.";
  if (!opts.checkExists && (!opts.distTag || !opts.metaOut || !opts.distTagsOut)) {
    return "faltan --dist-tag, --meta-out o --dist-tags-out.";
  }
  try {
    limiteDePropagacion(opts.waitForPublish);
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
  return null;
}

async function main(argv) {
  const opts = parseArgs(argv);
  const uso = errorDeUso(opts);
  if (uso !== null) {
    console.error(`registry-snapshot: ${uso}\n${USO}`);
    return 2;
  }
  const t0 = Date.now();
  const log = (linea) => console.log(`[registro +${((Date.now() - t0) / 1000).toFixed(1)}s] ${linea}`);
  const maximo = `espera máxima ${String(opts.waitForPublish)} s`;

  if (opts.checkExists) {
    log(`¿está ${opts.pkg}@${opts.version} en el registro? (${maximo})`);
    try {
      await leerVersion(opts, { log });
      return 0;
    } catch (err) {
      // Sin `::error::`: que no esté es una respuesta. El error lo pone el paso.
      console.error(`registry-snapshot: ${err instanceof Error ? err.message : String(err)}`);
      return 1;
    }
  }

  let r;
  try {
    log(`leyendo ${opts.pkg}@${opts.version} y dist-tags.${opts.distTag} (${maximo})`);
    r = await tomarInstantanea(opts, { log });
  } catch (err) {
    console.error(`::error::registry-snapshot: ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }
  if (r.coherente) {
    log(`✓ dist-tags.${opts.distTag} → ${opts.version} (${String(r.intentos)} lectura(s))`);
  } else {
    console.log(
      `::warning::tras ${String(r.espera)} s, dist-tags.${opts.distTag} = ` +
        `${String(r.distTags[opts.distTag] ?? "(ninguno)")} y no ${opts.version}. ` +
        `Se guarda lo observado: el guard del paso decide si se puede grabar el registro.`,
    );
  }
  writeFileSync(opts.metaOut, JSON.stringify(r.meta, null, 2));
  writeFileSync(opts.distTagsOut, JSON.stringify(r.distTags, null, 2));
  return 0;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) process.exit(await main(process.argv.slice(2)));
