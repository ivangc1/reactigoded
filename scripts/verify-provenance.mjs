#!/usr/bin/env node
/**
 * verify-provenance.mjs — la provenance de una versión publicada en npm dice la verdad sobre qué se
 * publicó y desde dónde. De que el código funcione se ocupa `npm run verify`.
 *
 * npm no la saca del checkout, sino del evento de Actions (`GITHUB_REF`, `GITHUB_SHA`,
 * `GITHUB_WORKFLOW_REF`): el paquete puede ser el bueno y la firma apuntar a otro commit, y quien la
 * siguiera miraría otro código. Aquí se comprueba que todo coincide con el tag y que las firmas son
 * buenas: sin mirarlas, solo se sabría lo que el registro ha contestado.
 *
 * Son dos attestations, con dos firmantes:
 *  • la de SLSA (paquete, commit, workflow y evento) la firma Fulcio, y la comprueba `sigstore`;
 *  • la de la publicación la firma el registro con una de sus claves (`/-/npm/v1/keys`). `sigstore`
 *    no las conoce, y se comprueba aparte.
 *
 *   node scripts/verify-provenance.mjs <version> \
 *     --tag v<version> --commit <sha> \
 *     [--pkg reactigoded] [--repo ivangc1/reactigoded] \
 *     [--workflow .github/workflows/release.yml] [--event push] \
 *     [--check-release-record <fichero.json>] [--dist-tag <tag>] \
 *     [--wait-for-publish <segundos>] \
 *     [--json] [--from-dir <dir>]
 *
 * Lo lanza `release.yml` después de publicar, y sirve para cualquier versión publicada, desde
 * cualquier ordenador. Con `--from-dir` lee `meta.json`, `attestations.json` y, si está, `keys.json` de
 * una carpeta, sin red: así lo prueba `src/_audit/verify-provenance.test.ts`.
 *
 * Sale con 1 si algo no coincide o no se puede comprobar. No hay excepciones.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createPublicKey, verify as cryptoVerify } from "node:crypto";

export const SLSA_PREDICATE = "https://slsa.dev/provenance/v1";
export const NPM_PREDICATE_PREFIX = "https://github.com/npm/attestation/";
export const NPM_KEYS_URL = "https://registry.npmjs.org/-/npm/v1/keys";

/**
 * PAE (DSSE Pre-Authentication Encoding): lo que realmente se firma en un
 * sobre DSSE. `DSSEv1 <len(tipo)> <tipo> <len(payload)> <payload>` con los
 * bytes CRUDOS del payload, no su base64.
 */
export function pae(payloadType, payloadBytes) {
  return Buffer.concat([
    Buffer.from(
      `DSSEv1 ${String(Buffer.byteLength(payloadType))} ${payloadType} ${String(payloadBytes.length)} `,
      "utf8",
    ),
    payloadBytes,
  ]);
}

/** hex de los bytes del sha512, que es el formato del subject de la attestation. */
export function tarballSha512Hex(integrity) {
  if (typeof integrity !== "string" || !integrity.startsWith("sha512-")) return null;
  return Buffer.from(integrity.slice("sha512-".length), "base64").toString("hex");
}

/**
 * Por su `predicateType`, nunca por su posición. Con ninguna de SLSA, o con dos, la comprobación falla:
 * con dos no se sabe cuál vale.
 */
export function selectAttestations(bundleDoc) {
  const all = Array.isArray(bundleDoc?.attestations) ? bundleDoc.attestations : [];
  return {
    slsa: all.filter((a) => a?.predicateType === SLSA_PREDICATE),
    npm: all.filter((a) => String(a?.predicateType ?? "").startsWith(NPM_PREDICATE_PREFIX)),
  };
}

/** Verificación de la attestation del registro. Pura: recibe las claves ya cargadas. */
export function verifyNpmSignatureWithKeys(bundle, keysDoc, now = new Date()) {
  const env = bundle?.dsseEnvelope;
  if (!env) return { ok: false, detail: "sin dsseEnvelope" };
  const sigEntry = env.signatures?.[0];
  if (!sigEntry) return { ok: false, detail: "sobre DSSE sin firma" };
  const key = keysDoc?.keys?.find((k) => k.keyid === sigEntry.keyid);
  if (!key) return { ok: false, detail: `keyid ${String(sigEntry.keyid)} no está en ${NPM_KEYS_URL}` };
  if (key.expires && new Date(key.expires) < now) {
    return { ok: false, detail: `la clave ${key.keyid} expiró el ${key.expires}` };
  }
  try {
    const payloadBytes = Buffer.from(env.payload, "base64");
    const pub = createPublicKey({ key: Buffer.from(key.key, "base64"), format: "der", type: "spki" });
    const ok = cryptoVerify("sha256", pae(env.payloadType, payloadBytes), pub, Buffer.from(sigEntry.sig, "base64"));
    return { ok, detail: ok ? `clave del registro ${key.keyid}` : "firma inválida para la clave declarada" };
  } catch (err) {
    // Una clave o una firma que no se puede leer es un fallo.
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

/** La SLSA la firma Fulcio: trust root de sigstore. */
export async function verifySlsaSignature(bundle) {
  let sigstore;
  try {
    sigstore = await import("sigstore");
  } catch {
    return { ok: false, detail: "devDep `sigstore` no resoluble — fail-closed, no se salta la comprobación" };
  }
  try {
    await sigstore.verify(bundle);
    return { ok: true, detail: "Fulcio/Rekor OK" };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * El dist-tag de una versión: lo primero que va tras el guion, o `latest` si no hay. `1.0.0-rc.2` →
 * `rc`; `1.0.0` → `latest`.
 *
 * Es la regla del paso `disttag` de `release.yml`, escrita otra vez a propósito: usando la suya, la
 * comprobación siempre le daría la razón.
 */
export function deriveDistTag(version) {
  const v = String(version);
  const guion = v.indexOf("-");
  if (guion < 0) return "latest";
  const pre = v.slice(guion + 1);
  const punto = pre.indexOf(".");
  return punto < 0 ? pre : pre.slice(0, punto);
}

/**
 * ¿Es el 404 de una versión que todavía no existe? npm lo dice en una línea de su `stderr`:
 * `npm error code E404` (`npm ERR!` antes de npm 10).
 *
 * No se busca `E404` suelto, ni en `message`, que repite el comando con la versión dentro: con
 * `1.0.0-E404`, que es una versión válida, cualquier fallo parecería un «todavía no».
 */
export function esVersionAusente(stderr) {
  return /^\s*npm (?:error|ERR!)\s+code\s+E404\s*$/m.test(String(stderr ?? ""));
}

/**
 * Hasta cuándo esperar a que una versión recién publicada se vea en el registro.
 *
 * Al principio contesta 404, y no dice por cuál de los dos motivos:
 *  • npm analiza cada versión antes de enseñarla: unos 5 minutos, y 15 o más en horas punta;
 *  • la CDN guarda copias de hasta 5 minutos (`Cache-Control: max-age=300`).
 *
 * Sin `--wait-for-publish` no se espera: de una versión antigua, «no existe» es la respuesta. Y solo se
 * espera ante un 404: cualquier otro fallo (la red, los permisos, un JSON roto) sale a la primera.
 *
 * El número va de 0 a 3600. Con `NaN` o `Infinity` el plazo no llegaría nunca, y se preguntaría sin fin; un
 * número enorme da `Infinity` al pasarlo a milisegundos. Y una versión que en una hora no se ve no necesita
 * más intentos, sino a alguien.
 */
export function limiteDePropagacion(waitForPublish) {
  const espera = Number(waitForPublish ?? 0);
  if (!Number.isFinite(espera) || espera < 0 || espera > 3600) {
    throw new Error(
      `--wait-for-publish inválido: ${String(waitForPublish)}. ` +
        "Debe ser un número de segundos entre 0 y 3600.",
    );
  }
  return { espera, limite: Date.now() + espera * 1000 };
}

/**
 * Repite `intento` mientras el fallo sea un «todavía no» (`esAusente`) y quede plazo. Todo lo que se lee
 * del registro después de publicar pasa por aquí: cada documento aparece a su ritmo.
 */
export async function reintentarMientrasPropague(
  intento,
  { esAusente, limite, pausa, mensajeAgotado },
) {
  let n = 0;
  for (;;) {
    try {
      return await intento();
    } catch (err) {
      if (!esAusente(err)) throw err;
      if (Date.now() >= limite) throw new Error(mensajeAgotado(), { cause: err });
      n += 1;
      // Cada vez espera un poco más, hasta 15 s, y nunca más de lo que queda.
      await pausa(Math.min(2000 * n, 15000, Math.max(0, limite - Date.now())));
    }
  }
}

/**
 * Cómo se lanza `npm <args>` en cada sistema.
 *
 * En Windows, npm es `npm.cmd`, y Node no lanza un `.cmd` sin shell: `npm` da ENOENT y `npm.cmd`, EINVAL.
 * Con `shell: true` lo lanza, pero une los argumentos sin escaparlos (por eso está en desuso, DEP0190).
 * Aquí se llama a `cmd.exe` como lo haría Node, y cada argumento tiene que estar hecho de caracteres que
 * para él no significan nada: un nombre de paquete, una versión o una opción caben.
 *
 * `COMSPEC` además de `ComSpec`: así la exporta Git Bash, y la copia de `process.env` que recibe un worker
 * distingue mayúsculas.
 */
export function invocacionNpm(args, { platform = process.platform, env = process.env } = {}) {
  if (platform !== "win32") return { file: "npm", args: [...args], windowsVerbatimArguments: false };
  for (const a of args) {
    if (!/^[A-Za-z0-9@._/+~-]+$/.test(String(a))) {
      throw new Error(`argumento no seguro para cmd.exe, no se lanza npm: ${JSON.stringify(a)}`);
    }
  }
  return {
    file: env.ComSpec || env.COMSPEC || "cmd.exe",
    args: ["/d", "/s", "/c", `"npm ${args.join(" ")}"`],
    windowsVerbatimArguments: true,
  };
}

/** Lo que escribe `npm <args>`. Si falla, el error sale tal cual, con su `stderr`. */
export async function ejecutarNpm(args) {
  const { execFileSync } = await import("node:child_process");
  const { file, args: argv, windowsVerbatimArguments } = invocacionNpm(args);
  return execFileSync(file, argv, {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    windowsVerbatimArguments,
  });
}

/**
 * `npm view <pkg>@<version> --json`, con la espera de `limiteDePropagacion`. Con `limite`, el plazo es el
 * mismo para todas las lecturas, y no uno para cada una.
 */
export async function leerDelRegistro(opts, { dormir, ejecutar, limite } = {}) {
  const { espera, limite: propio } = limiteDePropagacion(opts.waitForPublish);
  const tope = limite ?? propio;
  const pausa = dormir ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  // Las pruebas pasan `ejecutar`, y así no tocan la red.
  const correr = ejecutar ?? (() => ejecutarNpm(["view", `${opts.pkg}@${opts.version}`, "--json"]));
  return reintentarMientrasPropague(
    async () => {
      try {
        return JSON.parse(await correr());
      } catch (err) {
        const stderr = String(err?.stderr ?? "");
        if (esVersionAusente(stderr)) throw err;
        // `execFileSync` deja el motivo en `stderr`; en `message` solo dice «Command failed».
        const salida = `${stderr}\n${err?.message ?? ""}`;
        throw new Error(`npm view ${opts.pkg}@${opts.version} falló:\n${salida.trim()}`, {
          cause: err,
        });
      }
    },
    {
      esAusente: (err) => esVersionAusente(String(err?.stderr ?? "")),
      limite: tope,
      pausa,
      mensajeAgotado: () =>
        espera > 0
          ? `${opts.pkg}@${opts.version} sigue sin aparecer en el registro tras ${espera}s de espera.\n` +
            "  Si npm aceptó el publish, puede seguir en su análisis de malware, o retenida para\n" +
            "  revisión (npm avisa por correo). No hace falta otra versión: cuando `npm view` la\n" +
            "  muestre, se relanza el job."
          : `${opts.pkg}@${opts.version} no está publicado (E404).`,
    },
  );
}

/**
 * Descarga las attestations, con la misma espera: recién publicada la versión, un 404 aquí quiere decir
 * «todavía no», aunque `npm view` ya la enseñe.
 */
export async function descargarAttestations(attUrl, { limite, pausa, buscar } = {}) {
  const pedir = buscar ?? ((url) => fetch(url));
  const dormir = pausa ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  return reintentarMientrasPropague(
    async () => {
      const res = await pedir(attUrl);
      if (res.ok) return res.json();
      const err = new Error(
        `no se pudo descargar el bundle de attestations (${String(res.status)}) desde ${attUrl}`,
      );
      err.status = res.status;
      throw err;
    },
    {
      esAusente: (err) => err?.status === 404,
      limite: limite ?? Date.now(),
      pausa: dormir,
      mensajeAgotado: () =>
        `el bundle de attestations sigue dando 404 tras agotar la espera: ${attUrl}`,
    },
  );
}

/** La tabla de lo comprobado: una fila por dato. Las firmas llegan ya miradas, en `signatures`. */
export function buildRows({ meta, bundleDoc, expected, signatures, record = null }) {
  const rows = [];
  const row = (key, esperado, medido, nota) =>
    rows.push({
      key,
      ok: String(esperado) === String(medido),
      esperado: String(esperado),
      medido: String(medido),
      ...(nota ? { nota } : {}),
    });
  const rowRaw = (key, ok, esperado, medido, nota) =>
    rows.push({ key, ok, esperado: String(esperado), medido: String(medido), ...(nota ? { nota } : {}) });

  const { pkg, version, tag, commit, repo, workflow, event } = expected;

  // (1) gitHead: lo que el registro dice que se empaquetó.
  row("gitHead", commit, meta?.gitHead ?? "<ausente>");

  // (2) digest del tarball que sirve el registro, en el formato del subject.
  const tarballSha512 = tarballSha512Hex(meta?.dist?.integrity);
  if (tarballSha512 === null) {
    rowRaw("tarball-digest", false, "sha512-<base64>", String(meta?.dist?.integrity ?? "<ausente>"), "dist.integrity ausente o no-sha512");
  }

  // (3) selección por predicateType.
  const { slsa: slsaAll, npm: npmAll } = selectAttestations(bundleDoc);
  row("slsa-count", 1, slsaAll.length, `predicateType=${SLSA_PREDICATE}`);
  if (slsaAll.length !== 1) return rows;

  // (4) firmas (inyectadas)
  rowRaw("slsa-signature", signatures.slsa.ok, "firma válida", signatures.slsa.ok ? "válida" : "INVÁLIDA", signatures.slsa.detail);
  if (npmAll.length === 1) {
    rowRaw("npm-signature", signatures.npm.ok, "firma válida", signatures.npm.ok ? "válida" : "INVÁLIDA", signatures.npm.detail);
  } else {
    rowRaw("npm-signature", false, "1 attestation npm-publish", `${String(npmAll.length)} encontradas`);
  }

  // (5) el statement, con su firma ya verificada arriba
  let statement;
  try {
    statement = JSON.parse(Buffer.from(slsaAll[0].bundle.dsseEnvelope.payload, "base64").toString("utf8"));
  } catch (err) {
    rowRaw("slsa-payload", false, "JSON decodificable", err instanceof Error ? err.message : String(err));
    return rows;
  }

  const subject = statement.subject?.[0] ?? {};
  row("subject-name", `pkg:npm/${pkg}@${version}`, subject.name ?? "<ausente>");
  if (tarballSha512 !== null) {
    row("subject-digest", tarballSha512, subject.digest?.sha512 ?? "<ausente>", "sha512 del tarball que sirve el registro");
  }

  // (6) de dónde dice la build que salió
  const bd = statement.predicate?.buildDefinition ?? {};
  const wf = bd.externalParameters?.workflow ?? {};
  row("workflow-repo", `https://github.com/${repo}`, wf.repository ?? "<ausente>");
  row("workflow-path", workflow, wf.path ?? "<ausente>");
  row("attested-ref", `refs/tags/${tag}`, wf.ref ?? "<ausente>");

  // (7) el commit que la propia attestation declara como fuente
  const dep = bd.resolvedDependencies?.[0] ?? {};
  row("resolved-uri", `git+https://github.com/${repo}@refs/tags/${tag}`, dep.uri ?? "<ausente>");
  row("attested-commit", commit, dep.digest?.gitCommit ?? "<ausente>");

  // (8) el evento: un `workflow_dispatch` no puede producir provenance del tag
  //     por construcción, porque npm lee GITHUB_REF/GITHUB_SHA del evento.
  row("event-name", event, bd.internalParameters?.github?.event_name ?? "<ausente>");

  // (9) registro durable de la Release, si se pide
  if (record) {
    row("record-version", version, record.version ?? "<ausente>");
    row("record-tag", tag, record.tag ?? "<ausente>");
    row("record-tagCommit", commit, record.tagCommit ?? "<ausente>");
    if (tarballSha512 !== null) row("record-tarballSha512", tarballSha512, record.tarballSha512 ?? "<ausente>");
    row("record-attestationUrl", meta?.dist?.attestations?.url ?? "<ausente>", record.attestationUrl ?? "<ausente>");

    // La provenance no dice nada del canal, y en npm un dist-tag se puede mover: solo lo guarda este
    // registro. El esperado sale de la versión (`deriveDistTag`), no de quien lo escribió.
    row(
      "record-distTag",
      expected.distTag ?? deriveDistTag(version),
      record.distTag ?? "<ausente>",
      expected.distTag ? "esperado forzado con --dist-tag" : "derivado de la versión",
    );

    // `release.yml` solo lo escribe si el dist-tag apunta a esta versión, así que tiene que estar entre los
    // observados. Si falta el campo, también es un fallo.
    const observados = record.distTagsObservados;
    row(
      "record-distTag-coherente",
      true,
      Array.isArray(observados) ? observados.includes(record.distTag) : "<ausente>",
      Array.isArray(observados)
        ? `observados al escribir: ${observados.join(", ") || "(ninguno)"}`
        : "el registro no trae `distTagsObservados`",
    );
  }

  return rows;
}

export function formatReport(rows, { pkg, version, tag, commit }) {
  const w = Math.max(...rows.map((r) => r.key.length));
  const out = [`\nprovenance de ${pkg}@${version}  (tag ${tag} · commit ${String(commit).slice(0, 12)})\n`];
  for (const r of rows) {
    out.push(`  ${r.ok ? "✓" : "✖"} ${r.key.padEnd(w)}  ${r.ok ? r.medido : `${r.medido}   ≠ esperado: ${r.esperado}`}`);
    if (r.nota) out.push(`    ${" ".repeat(w)}  ${r.nota}`);
  }
  return out.join("\n");
}

const VALUE_FLAGS = new Set([
  "pkg", "tag", "commit", "repo", "workflow", "event", "from-dir", "check-release-record",
  "dist-tag", "wait-for-publish",
]);

/**
 * Los segundos de `--wait-for-publish`, o `NaN` si va vacío, que `limiteDePropagacion` rechaza: `Number("")`
 * es 0, y una variable sin valor en el workflow apagaría la espera sin decir nada.
 */
export function segundosDeEspera(valor) {
  return valor === undefined || valor.trim() === "" ? Number.NaN : Number(valor);
}

export function parseArgs(argv) {
  const flag = (name, fallback = undefined) => {
    const i = argv.indexOf(`--${name}`);
    return i === -1 ? fallback : argv[i + 1];
  };
  // El valor de una opción no es el argumento suelto (la versión), vaya antes o después.
  const positional = argv.filter((a, i) => {
    if (a.startsWith("--")) return false;
    const prev = argv[i - 1];
    return !(prev?.startsWith("--") && VALUE_FLAGS.has(prev.slice(2)));
  });
  const version = positional[0];
  return {
    version,
    pkg: flag("pkg", "reactigoded"),
    tag: flag("tag", version ? `v${version}` : undefined),
    commit: flag("commit"),
    repo: flag("repo", "ivangc1/reactigoded"),
    workflow: flag("workflow", ".github/workflows/release.yml"),
    event: flag("event", "push"),
    fromDir: flag("from-dir"),
    record: flag("check-release-record"),
    distTag: flag("dist-tag"),
    waitForPublish: segundosDeEspera(flag("wait-for-publish", "0")),
    asJson: argv.includes("--json"),
  };
}

async function main(argv) {
  const opts = parseArgs(argv);
  if (!opts.version || !opts.commit) {
    console.error(
      "uso: node scripts/verify-provenance.mjs <version> --tag <tag> --commit <sha>\n" +
        "     [--pkg <nombre>] [--repo <owner/repo>] [--workflow <path>] [--event <nombre>]\n" +
        "     [--check-release-record <fichero>] [--dist-tag <tag>] [--wait-for-publish <s>]\n" +
        "     [--from-dir <dir>] [--json]\n\n" +
        (opts.version ? "falta --commit <sha>: sin el commit esperado no hay nada que afirmar." : ""),
    );
    return 2;
  }

  const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
  const die = (msg) => {
    console.error(`\n✖ verify-provenance: ${msg}\n`);
    return 1;
  };

  // Un plazo para todas las lecturas, y no uno para cada una.
  let limite;
  try {
    ({ limite } = limiteDePropagacion(opts.waitForPublish));
  } catch (err) {
    return die(err instanceof Error ? err.message : String(err));
  }
  // Puede tardar minutos, y sin avisos el job parecería colgado. Por stderr: con `--json`, stdout es el
  // documento.
  const t0 = Date.now();
  const pausaQueAvisa = (que) => async (ms) => {
    console.error(
      `[registro +${((Date.now() - t0) / 1000).toFixed(0)}s] … ${que} todavía no visible (404): ` +
        `puede estar en el análisis de npm; nueva lectura en ${(ms / 1000).toFixed(0)} s`,
    );
    await new Promise((r) => setTimeout(r, ms));
  };

  let meta;
  if (opts.fromDir) {
    meta = readJson(resolve(opts.fromDir, "meta.json"));
  } else {
    try {
      meta = await leerDelRegistro(opts, { limite, dormir: pausaQueAvisa(`${opts.pkg}@${opts.version}`) });
    } catch (err) {
      return die(err instanceof Error ? err.message : String(err));
    }
  }

  const attUrl = meta?.dist?.attestations?.url;
  if (!attUrl) return die(`${opts.pkg}@${opts.version} no tiene attestations — un publish manual no las adjunta.`);

  let bundleDoc;
  if (opts.fromDir) {
    bundleDoc = readJson(resolve(opts.fromDir, "attestations.json"));
  } else {
    try {
      bundleDoc = await descargarAttestations(attUrl, { limite, pausa: pausaQueAvisa("el bundle de attestations") });
    } catch (err) {
      return die(err instanceof Error ? err.message : String(err));
    }
  }

  const { slsa: slsaAll, npm: npmAll } = selectAttestations(bundleDoc);
  const signatures = {
    slsa: slsaAll.length === 1 ? await verifySlsaSignature(slsaAll[0].bundle) : { ok: false, detail: "sin SLSA única" },
    npm: { ok: false, detail: "no evaluada" },
  };
  if (npmAll.length === 1) {
    let keysDoc;
    const localKeys = opts.fromDir ? resolve(opts.fromDir, "keys.json") : null;
    if (localKeys && existsSync(localKeys)) {
      keysDoc = readJson(localKeys);
    } else {
      const res = await fetch(NPM_KEYS_URL);
      if (!res.ok) return die(`no se pudieron descargar las claves del registro (${String(res.status)})`);
      keysDoc = await res.json();
    }
    signatures.npm = verifyNpmSignatureWithKeys(npmAll[0].bundle, keysDoc);
  }

  let record = null;
  if (opts.record) {
    if (!existsSync(opts.record)) return die(`--check-release-record: no existe ${opts.record}`);
    record = readJson(opts.record);
  }

  const expected = {
    pkg: opts.pkg,
    version: opts.version,
    tag: opts.tag,
    commit: opts.commit,
    repo: opts.repo,
    workflow: opts.workflow,
    event: opts.event,
    ...(opts.distTag ? { distTag: opts.distTag } : {}),
  };
  const rows = buildRows({ meta, bundleDoc, expected, signatures, record });
  const failed = rows.filter((r) => !r.ok);

  if (opts.asJson) {
    console.log(JSON.stringify({ ...expected, ok: failed.length === 0, rows }, null, 2));
    return failed.length === 0 ? 0 : 1;
  }

  console.log(formatReport(rows, expected));
  if (failed.length === 0) {
    console.log(`\n✓ verify-provenance: ${String(rows.length)} afirmaciones verificadas.\n`);
    return 0;
  }
  console.error(
    `\n✖ verify-provenance: ${String(failed.length)} de ${String(rows.length)} afirmaciones NO se sostienen.\n\n` +
      `Si \`attested-ref\` o \`attested-commit\` no son los del tag, la firma es buena pero apunta a\n` +
      `otro código: es peor que no tenerla, porque parece correcta.\n\n` +
      `Si sale en el workflow, no lo relances a mano: npm firma lo que diga el evento, y firmaría\n` +
      `\`refs/heads/main\`. Hace falta otra versión, con el workflow ya arreglado.`,
  );
  return 1;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) process.exit(await main(process.argv.slice(2)));
