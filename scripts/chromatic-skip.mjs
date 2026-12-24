#!/usr/bin/env node
/**
 * chromatic-skip.mjs — ¿este build de Chromatic fotografía lo que cambia
 * (TurboSnap), todo, o se salta con `chromatic --skip`? Política de cuota del
 * plan gratuito (decisión del dueño, 2026-12-21).
 *
 * ─── Por qué existe ─────────────────────────────────────────────────────
 * 5.000 snapshots/mes y ~600 por build completo dan ~8 builds completos al
 * mes, y `UI Tests` es un check REQUERIDO: si la cuota se agota, se queda en
 * `pending` y bloquea todos los PRs (chromatic.yml lo cuenta entero). Un PR
 * sin cambio visual (workflows, scripts de release, docs) no tiene nada que
 * fotografiar, pero si toca package.json TurboSnap puede pedir un build
 * completo igualmente. Para esos PRs: etiqueta `chromatic-skip` + el motivo
 * escrito en el cuerpo del PR.
 *
 * ─── La regla ───────────────────────────────────────────────────────────
 * • pull_request con la etiqueta `chromatic-skip`: se salta, SOLO si el
 *   cuerpo del PR trae una línea `chromatic-skip: <motivo>`. Sin motivo el job
 *   FALLA: saltarse un gate requerido sin dejarlo escrito no es una opción.
 * • push a main de un merge cuyo PR llevaba la etiqueta: se salta también (el
 *   motivo ya se exigió en el PR). Sin eso, el merge de un PR saltado que toca
 *   package.json gastaría el build completo que el PR se ahorró.
 * • pull_request desde una rama `release/…`, sin la etiqueta: build completo.
 *   Es la referencia de la versión siguiente, y TurboSnap solo ve lo que cambia
 *   en el código. Basta la rama: no hay otra etiqueta que olvidar.
 * • Todo lo demás: el camino normal, sin cambios.
 * • Etiquetas y cuerpo se leen de la API AL EJECUTAR, no del payload del
 *   evento: un «Re-run job» reutiliza el payload original, y así un motivo
 *   añadido después de un fallo cuenta en el re-run. Es también lo que hace
 *   valer una etiqueta puesta después de abrir el PR: chromatic.yml no se
 *   dispara con eventos de etiqueta (un job saltado por `if:` contaría como
 *   éxito del check requerido), así que se aplica al relanzar el job o con el
 *   siguiente push.
 * • Si la consulta a la API falla, se construye (::warning::). El error cae del
 *   lado caro (cuota), nunca del lado peligroso (saltarse sin querer). La rama
 *   no sale de la API, así que el de una versión sigue siendo completo.
 *
 * ─── Qué hace `--skip` (chromatic 18.19.1 y 19.0.3, leído en su dist) ───
 * `--skip [branch]`: «Skip Chromatic tests, but mark the commit as passing.
 * Avoids blocking PRs due to required merge checks.» La CLI llama a
 * `SkipBuildMutation(commit, branch, slug)` ANTES de construir Storybook o
 * subir nada (0 snapshots) y sale 0; si la mutación falla, sale con «Failed to
 * skip build». El siguiente build real compara contra el último build NO
 * saltado, y TurboSnap calcula sus cambios desde el commit de ese build: lo
 * que cambió en commits saltados se aplaza a ese build, no se pierde.
 * En 19.0.3 el flag se lee con `e => e === "" || e`: `--skip` a secas es
 * «siempre» y cualquier valor detrás (incluso `--skip=true`) es un glob de
 * rama. Por eso chromatic.yml lo pasa a secas.
 *
 * ─── Contrato ───────────────────────────────────────────────────────────
 * • Invoker: paso «Decidir el camino» de chromatic.yml.
 * • Entrada (entorno): GITHUB_EVENT_NAME, GITHUB_REPOSITORY, GITHUB_SHA,
 *   GITHUB_HEAD_REF, GITHUB_API_URL, GH_TOKEN y PR_NUMBER (los del PR, vacíos
 *   fuera de uno).
 * • Salida: `skip=true|false` y `completo=true|false` en GITHUB_OUTPUT. Exit 1
 *   solo si hay etiqueta y falta el motivo.
 */
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const ETIQUETA = "chromatic-skip";

/**
 * El motivo declarado en el cuerpo del PR: la primera línea
 * `chromatic-skip: <motivo>` con al menos una letra y que no sea la plantilla
 * sin rellenar (`<motivo>`). `null` si no hay.
 */
export function motivoDeSkip(cuerpo) {
  for (const linea of String(cuerpo ?? "").split(/\r?\n/)) {
    const m = /^\s*(?:[-*]\s+)?chromatic-skip\s*:\s*(.*?)\s*$/i.exec(linea);
    const motivo = m?.[1] ?? "";
    if (/\p{L}/u.test(motivo) && !/^<[^>]*>$/.test(motivo)) return motivo;
  }
  return null;
}

/**
 * La decisión, pura. `pr` es el PR del evento (pull_request) o el PR mergeado
 * del commit (push); `null` si no hay ninguno. `rama`, la del PR.
 */
export function decidir({ evento, pr, rama = "" }) {
  const etiquetado = Boolean(pr?.etiquetas?.includes(ETIQUETA));
  if (evento === "pull_request") {
    if (!etiquetado && rama.startsWith("release/")) return { skip: false, completo: true, razon: `PR de una versión (${rama})` };
    if (!etiquetado) return { skip: false, razon: "PR sin la etiqueta chromatic-skip" };
    const motivo = motivoDeSkip(pr?.cuerpo);
    if (!motivo) {
      return {
        skip: false,
        error:
          `el PR lleva la etiqueta ${ETIQUETA} pero su cuerpo no trae la línea ` +
          `«${ETIQUETA}: <motivo>». Añádela (qué cambia y por qué no tiene cambio visual) ` +
          `y relanza el job, o quita la etiqueta para un build normal.`,
      };
    }
    return { skip: true, razon: `PR etiquetado ${ETIQUETA}: ${motivo}` };
  }
  if (evento === "push") {
    if (etiquetado) return { skip: true, razon: `merge del PR #${String(pr?.numero)}, etiquetado ${ETIQUETA}` };
    return { skip: false, razon: "push sin PR etiquetado" };
  }
  return { skip: false, razon: `evento ${String(evento)}` };
}

/** Lee de la API el PR que importa para el evento. Lanza si la API falla. */
export async function leerPr({ evento, repo, sha, numero, api, token }, buscar = fetch) {
  const get = async (ruta) => {
    const res = await buscar(`${api}${ruta}`, {
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${token}`, "x-github-api-version": "2022-11-28" },
    });
    if (!res.ok) throw new Error(`GET ${ruta} → HTTP ${String(res.status)}`);
    return res.json();
  };
  const forma = (p) => ({ numero: p.number, etiquetas: (p.labels ?? []).map((l) => l.name), cuerpo: p.body ?? "" });
  if (evento === "pull_request") return forma(await get(`/repos/${repo}/pulls/${String(numero)}`));
  if (evento === "push") {
    const prs = await get(`/repos/${repo}/commits/${sha}/pulls`);
    const mergeado = (Array.isArray(prs) ? prs : []).find((p) => p.merged_at);
    return mergeado ? forma(mergeado) : null;
  }
  return null;
}

async function main(env) {
  const evento = env.GITHUB_EVENT_NAME;
  let pr = null;
  try {
    pr = await leerPr({
      evento,
      repo: env.GITHUB_REPOSITORY,
      sha: env.GITHUB_SHA,
      numero: env.PR_NUMBER,
      api: env.GITHUB_API_URL ?? "https://api.github.com",
      token: env.GH_TOKEN,
    });
  } catch (err) {
    console.log(
      `::warning::chromatic-skip: no se pudo leer el PR (${err instanceof Error ? err.message : String(err)}); ` +
        "se construye normal.",
    );
  }
  const d = decidir({ evento, pr, rama: env.GITHUB_HEAD_REF });
  if (d.error) {
    console.error(`::error::chromatic-skip: ${d.error}`);
    return 1;
  }
  console.log(`chromatic: ${d.skip ? "--skip" : d.completo ? "build completo" : "build normal (TurboSnap)"} — ${d.razon}`);
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `skip=${String(d.skip)}\ncompleto=${String(d.completo ?? false)}\n`);
  return 0;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) process.exit(await main(process.env));
