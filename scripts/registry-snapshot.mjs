#!/usr/bin/env node
/**
 * registry-snapshot.mjs — lo que el registro dice de una versión que se acaba
 * de publicar (o que ya lo estaba), leído con espera acotada.
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * Publicar deja un intervalo en el que la versión existe y las réplicas de
 * lectura del registro todavía no la reflejan. Es lo que tumbó rc.2 y rc.3. El
 * paso «Registrar la publicación en la GitHub Release» de `release.yml` hacía
 * dos lecturas SIN espera:
 *
 *     META="$(npm view "reactigoded@$VERSION" --json)"
 *     DIST_TAGS="$(npm view reactigoded dist-tags --json)"
 *
 * y ahí el desfase tiene además una forma que NO es un 404: un `dist-tags` de
 * una réplica atrasada es un JSON válido que todavía no apunta a la versión
 * nueva. El guard del paso —correctamente— se niega entonces a grabar el
 * registro durable, y el job queda rojo DESPUÉS de haber publicado.
 *
 * El paso «Publicar» tenía el mismo problema al revés: en un re-run, una
 * réplica atrasada dice «no existe» de una versión ya publicada, y el
 * `npm publish` que sigue falla porque npm no deja publicar encima.
 *
 * ─── Los dos modos ──────────────────────────────────────────────────────
 * INSTANTÁNEA (por defecto), para el Registrar:
 * 1. Lee `npm view <pkg>@<versión> --json` con la espera que ya tiene
 *    `verify-provenance.mjs` (`leerDelRegistro`: solo se reintenta el E404).
 * 2. Lee `npm view <pkg> dist-tags --json` y reintenta MIENTRAS
 *    `dist-tags[<tag>] !== <versión>`.
 * 3. Las dos lecturas comparten UN presupuesto («este publish tiene N segundos
 *    para hacerse visible», no N por lectura) y escriben sus documentos en
 *    ficheros para el guard del workflow.
 *
 * `--check-exists`, para «Publicar» cuando `npm publish` falla: solo la
 * lectura 1. Responde «¿está esta versión en el registro?» y nada más: que
 * esté no dice QUÉ contenido tiene. Eso lo comprueba `verify-provenance.mjs`
 * en el paso siguiente del workflow, contra el commit del tag.
 *
 * ─── Qué NO hace la instantánea: decidir ────────────────────────────────
 * Si se agota la espera y el dist-tag sigue sin apuntar a la versión, NO falla:
 * avisa (`::warning::`) y escribe lo observado. Decide el guard que ya existía
 * en el paso, con su mensaje de siempre. Dos razones:
 *  - en modo reconcile un dist-tag que ya no apunta a la versión es la
 *    RESPUESTA (el canal se movió), no un retraso; el workflow pasa ahí
 *    presupuesto 0 y el veredicto sale igual que antes de este script;
 *  - un segundo veredicto sobre la misma regla sería una segunda fuente de
 *    verdad que puede divergir de la primera.
 * Leer la versión y los dist-tags sí es condición: sin esos documentos no hay
 * registro que escribir. Un E404 agotado, un fallo de red o de auth, o un JSON
 * corrupto son exit 1.
 *
 * ─── Por qué un script y no un bucle de bash en el YAML ───────────────────
 * Reutiliza la maquinaria ya revisada de `verify-provenance.mjs`
 * (`limiteDePropagacion`, `reintentarMientrasPropague`, `leerDelRegistro`,
 * `ejecutarNpm`): presupuesto validado en [0, 3600], backoff con techo y el
 * E404 clasificado por la línea estructurada de npm. Un `until … sleep` inline
 * repetiría todo eso sin tests, que es justo el defecto que
 * `verify-provenance.mjs` existe para no tener.
 *
 * ─── Contrato de invocación ─────────────────────────────────────────────
 *   node scripts/registry-snapshot.mjs <versión> --dist-tag <tag> \
 *     --meta-out <fichero> --dist-tags-out <fichero> \
 *     [--pkg reactigoded] [--wait-for-publish <segundos>]
 *   node scripts/registry-snapshot.mjs <versión> --check-exists \
 *     [--pkg reactigoded] [--wait-for-publish <segundos>]
 * • Invoker: `release.yml`. La instantánea, desde «Registrar la publicación en
 *   la GitHub Release» (180 s al publicar, 0 en reconcile); `--check-exists`,
 *   desde «Publicar» y solo si `npm publish` falla (180 s).
 * • Exit 0: los dos ficheros escritos (coherentes o no: lo dice el log), o la
 *   versión está en el registro. Exit 1: no está, o no se pudo leer. Exit 2:
 *   uso incorrecto —falta un argumento, o `--wait-for-publish` va sin valor,
 *   no es un número o se sale de [0, 3600]—, sin haber tocado el registro.
 */
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  ejecutarNpm,
  esVersionAusente,
  leerDelRegistro,
  limiteDePropagacion,
  reintentarMientrasPropague,
} from "./verify-provenance.mjs";

const dormirDeVerdad = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Lee los dist-tags hasta que `dist-tags[distTag] === version` o se agote
 * `limite` (un instante absoluto, compartido con la lectura de la versión).
 *
 * Devuelve `{ distTags, coherente, intentos }`. Agotada la espera con el
 * documento LEÍDO pero sin apuntar a la versión, devuelve `coherente: false`
 * en vez de lanzar: es una observación, no un fallo de lectura (ver cabecera).
 * Lanza si nunca se pudo leer: E404 agotado, o cualquier otro fallo de npm, que
 * es terminal a la primera (reintentarlo lo convertiría en un timeout que
 * informa peor).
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
          // Solo el E404 estructurado significa «todavía no»: el PAQUETE aún
          // no es visible (primer publish). Lo demás es terminal.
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
 * Lee la versión con espera y devuelve su documento. Lanza si no está (E404 con
 * la espera agotada) o si no se pudo leer. `ejecutar(args)` sustituye a npm en
 * los tests (recibe los argumentos de `npm`, devuelve su stdout); sin él se usa
 * `ejecutarNpm`. `limite` permite compartir el presupuesto con otra lectura.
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

/** Las dos lecturas con UN presupuesto: lo que gasta la primera no lo tiene la segunda. */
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

// ─── CLI ────────────────────────────────────────────────────────────────

const VALUE_FLAGS = new Set(["pkg", "dist-tag", "wait-for-publish", "meta-out", "dist-tags-out"]);

const USO =
  "uso: node scripts/registry-snapshot.mjs <versión> --dist-tag <tag> \\\n" +
  "       --meta-out <fichero> --dist-tags-out <fichero> [--pkg <nombre>] [--wait-for-publish <s>]\n" +
  "     node scripts/registry-snapshot.mjs <versión> --check-exists [--pkg <nombre>] [--wait-for-publish <s>]";

export function parseArgs(argv) {
  // Una flag sin valor —al final de argv, o seguida de otra flag— da
  // `undefined`, no el nombre de la flag siguiente.
  const flag = (name, fallback = undefined) => {
    const i = argv.indexOf(`--${name}`);
    if (i === -1) return fallback;
    const valor = argv[i + 1];
    return valor === undefined || valor.startsWith("--") ? undefined : valor;
  };
  // Mismo criterio que verify-provenance.mjs: las flags-con-valor están
  // enumeradas para no tomar el valor de una flag por el posicional.
  const positional = argv.filter((a, i) => {
    if (a.startsWith("--")) return false;
    const prev = argv[i - 1];
    return !(prev?.startsWith("--") && VALUE_FLAGS.has(prev.slice(2)));
  });
  // `Number("")` es 0: una variable de entorno vacía en el workflow
  // (`--wait-for-publish "$X"`) apagaría la espera sin decir nada. Vacío es
  // «sin valor», y sin valor es NaN, que se rechaza.
  const espera = flag("wait-for-publish", "0");
  return {
    version: positional[0],
    pkg: flag("pkg", "reactigoded"),
    distTag: flag("dist-tag"),
    waitForPublish: espera === undefined || espera.trim() === "" ? Number.NaN : Number(espera),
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
      // Sin `::error::`: que no esté es una respuesta. La anotación la pone el
      // paso, que es quien sabe con qué código falló `npm publish`.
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
