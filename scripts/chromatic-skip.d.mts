/**
 * Declaration file para `chromatic-skip.mjs`. Solo describe la superficie
 * exportada que usan los tests (`src/_audit/chromatic-skip.test.ts`).
 * Mantener en sync manualmente con el script.
 */

/** La etiqueta que pide `chromatic --skip`. */
export declare const ETIQUETA: string;

/** El PR que importa para la decisión, ya leído de la API. */
export interface PrLeido {
  numero: number;
  etiquetas: string[];
  cuerpo: string;
}

export interface Decision {
  skip: boolean;
  /** Todas las stories, y no solo aquellas a las que llega el cambio. */
  completo?: boolean;
  razon?: string;
  /** Etiqueta sin motivo escrito: el job falla con este mensaje. */
  error?: string;
}

/** Motivo de la línea `chromatic-skip: <motivo>` del cuerpo del PR, o `null`. */
export declare function motivoDeSkip(cuerpo: unknown): string | null;

/** La decisión, pura. */
export declare function decidir(args: { evento: string; pr: PrLeido | null; rama?: string }): Decision;

/** Lee de la API el PR del evento (pull_request) o el PR mergeado del commit (push). */
export declare function leerPr(
  args: { evento: string; repo: string; sha: string; numero: string; api: string; token: string },
  buscar?: (
    url: string,
    init?: { headers: Record<string, string> },
  ) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>,
): Promise<PrLeido | null>;
