/**
 * Declaration file para `verify-provenance.mjs`. Solo describe la superficie
 * exportada para tests (`src/_audit/verify-provenance.test.ts`); el CLI no
 * necesita types. Mantener en sync manualmente con el script.
 */

/** `https://slsa.dev/provenance/v1` — el predicado que lleva las claims de build. */
export declare const SLSA_PREDICATE: string;
/** Prefijo del predicado que firma el registro, no Fulcio. */
export declare const NPM_PREDICATE_PREFIX: string;
/** Endpoint de claves públicas del registro de npm. */
export declare const NPM_KEYS_URL: string;

/** Sobre DSSE tal como viaja dentro de un bundle de sigstore. */
export interface DsseEnvelope {
  /** Statement in-toto serializado y codificado en base64. */
  payload: string;
  /** Normalmente `application/vnd.in-toto+json`. Entra en el PAE. */
  payloadType: string;
  signatures: { sig: string; keyid?: string }[];
}

export interface AttestationBundle {
  dsseEnvelope: DsseEnvelope;
  [k: string]: unknown;
}

export interface Attestation {
  predicateType: string;
  bundle: AttestationBundle;
}

/** El documento que sirve `dist.attestations.url`. */
export interface AttestationsDoc {
  attestations: Attestation[];
}

/** Clave publicada por el registro en `/-/npm/v1/keys`. */
export interface RegistryKey {
  keyid: string;
  keytype: string;
  scheme: string;
  /** SPKI DER en base64. */
  key: string;
  /** ISO-8601, o `null` si no caduca. */
  expires: string | null;
}

export interface RegistryKeysDoc {
  keys: RegistryKey[];
}

/**
 * Statement in-toto que viaja dentro del sobre DSSE de la SLSA. Solo se
 * declaran los campos que el gate lee — el resto del predicado es amplio y
 * tiparlo entero sería copiar la spec sin usarla.
 */
export interface SlsaStatement {
  subject: { name: string; digest: { sha512: string } }[];
  predicate: {
    buildDefinition: {
      externalParameters: { workflow: { ref: string; repository: string; path: string } };
      resolvedDependencies: { uri: string; digest: { gitCommit: string } }[];
      internalParameters: { github: { event_name: string } };
    };
  };
}

/** Metadatos de `npm view <pkg>@<version> --json`, en lo que usa el gate. */
export interface NpmMeta {
  gitHead?: string;
  dist?: {
    /** `sha512-<base64>`. */
    integrity?: string;
    shasum?: string;
    attestations?: { url?: string };
  };
  [k: string]: unknown;
}

/** Resultado de verificar una firma. Se INYECTA en `buildRows` para que la
 *  lógica de comparación sea testeable sin red ni clave privada. */
export interface SignatureResult {
  ok: boolean;
  detail: string;
}

/** Una afirmación de la tabla: qué se esperaba, qué se midió y si cuadra. */
export interface ProvenanceRow {
  key: string;
  ok: boolean;
  esperado: string;
  medido: string;
  nota?: string;
}

/** Lo que el release afirma de sí mismo; el asset `release-record.json`. */
export interface ReleaseRecord {
  version?: string;
  distTag?: string;
  tag?: string;
  tagCommit?: string;
  runId?: string;
  runAttempt?: string;
  gitHead?: string | null;
  tarballSha512?: string | null;
  attestationUrl?: string | null;
  /** Dist-tags que apuntaban a esta versión al escribir el registro. Snapshot
   *  de un puntero MUTABLE: por eso se etiqueta como observado, no afirmado. */
  distTagsObservados?: string[];
}

export interface ExpectedIdentity {
  pkg: string;
  version: string;
  tag: string;
  commit: string;
  repo: string;
  workflow: string;
  event: string;
  /** Dist-tag esperado. Si se omite, se DERIVA de la versión. */
  distTag?: string;
}

/**
 * DSSE Pre-Authentication Encoding:
 * `DSSEv1 <len(tipo)> <tipo> <len(payload)> <payload>`, con longitudes en
 * BYTES y el payload en crudo (no su base64).
 */
export declare function pae(payloadType: string, payloadBytes: Buffer): Buffer;

/**
 * Convierte `dist.integrity` (`sha512-<base64>`) al hex que usa el `subject`
 * de la attestation. Devuelve `null` si no es un sha512 — nunca un valor
 * inventado, porque una comparación contra basura pasaría por verde.
 */
export declare function tarballSha512Hex(integrity: unknown): string | null;

/**
 * Deriva el dist-tag de una versión: primer componente del identificador de
 * prerelease, o `latest` si no hay. Réplica deliberada de la derivación del
 * workflow — no comparte código con ella, para que la comprobación no sea una
 * tautología.
 */
export declare function deriveDistTag(version: string): string;

/**
 * Discrimina el 404 de «esa versión todavía no existe» por el CÓDIGO del
 * registro (`E404`), no por el texto del mensaje.
 */
export declare function esVersionAusente(salida: unknown): boolean;

/**
 * Lee `npm view <pkg>@<version> --json`, esperando opcionalmente a que la
 * versión sea visible (`waitForPublish` segundos). Solo reintenta el `E404`;
 * cualquier otro fallo es terminal. Agotado el presupuesto, falla.
 * `dormir` y `ejecutar` se inyectan en tests: nada de mock de modulo.
 */
export declare function limiteDePropagacion(waitForPublish: unknown): {
  espera: number;
  limite: number;
};

export declare function reintentarMientrasPropague<T>(
  intento: () => Promise<T>,
  io: {
    esAusente: (err: unknown) => boolean;
    limite: number;
    pausa: (ms: number) => Promise<void>;
    mensajeAgotado: () => string;
  },
): Promise<T>;

export declare function descargarAttestations(
  attUrl: string,
  io?: {
    limite?: number;
    pausa?: (ms: number) => Promise<void>;
    buscar?: (url: string) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
  },
): Promise<unknown>;

/** Cómo lanzar `npm <args>`: fichero, argumentos y si van tal cual (cmd.exe). */
export interface InvocacionNpm {
  file: string;
  args: string[];
  windowsVerbatimArguments: boolean;
}

/**
 * Cómo se lanza `npm <args>` en una plataforma. Fuera de Windows,
 * `npm` sin shell; en Windows, `cmd.exe /d /s /c "npm …"` con cada argumento
 * validado contra una lista blanca sin metacaracteres de cmd.exe (lanza si
 * alguno no cabe).
 */
export declare function invocacionNpm(
  args: string[],
  opts?: { platform?: string; env?: Record<string, string | undefined> },
): InvocacionNpm;

/**
 * Ejecuta `npm <args>` y devuelve su stdout: el único sitio que lanza npm,
 * compartido por todas las lecturas del registro. Un fallo se propaga con su
 * `stderr` para que quien llama lo clasifique.
 */
export declare function ejecutarNpm(args: string[]): Promise<string>;

export declare function leerDelRegistro(
  opts: { pkg: string; version: string; waitForPublish?: number },
  io?: {
    dormir?: (ms: number) => Promise<void>;
    /** Devuelve la salida cruda de npm view. Se inyecta en tests. */
    ejecutar?: () => string | Promise<string>;
    limite?: number;
  },
): Promise<NpmMeta>;

/** Separa las attestations POR `predicateType`, nunca por índice. */
export declare function selectAttestations(bundleDoc: unknown): {
  slsa: Attestation[];
  npm: Attestation[];
};

/**
 * Verifica la attestation `npm-publish` contra las claves del registro. Pura:
 * recibe las claves ya cargadas y el instante contra el que juzgar la
 * caducidad.
 */
export declare function verifyNpmSignatureWithKeys(
  bundle: AttestationBundle,
  keysDoc: RegistryKeysDoc | { keys: RegistryKey[] },
  now?: Date,
): SignatureResult;

/** Verifica la attestation SLSA contra el trust root de sigstore (Fulcio). */
export declare function verifySlsaSignature(bundle: AttestationBundle): Promise<SignatureResult>;

/**
 * Construye la tabla de afirmaciones. Si no hay exactamente UNA attestation
 * SLSA, devuelve las filas emitidas hasta ese punto y no afirma nada sobre el
 * contenido: fail-closed, en vez de elegir una arbitrariamente.
 */
export declare function buildRows(args: {
  meta: NpmMeta;
  bundleDoc: unknown;
  expected: ExpectedIdentity;
  signatures: { slsa: SignatureResult; npm: SignatureResult };
  record?: ReleaseRecord | null;
}): ProvenanceRow[];

export declare function formatReport(
  rows: ProvenanceRow[],
  ctx: { pkg: string; version: string; tag: string; commit: string },
): string;

export interface ParsedArgs {
  version: string | undefined;
  pkg: string;
  tag: string | undefined;
  commit: string | undefined;
  repo: string;
  workflow: string;
  event: string;
  fromDir: string | undefined;
  record: string | undefined;
  distTag: string | undefined;
  /** Segundos a esperar a que la versión sea VISIBLE en el registro. 0 = no esperar. */
  waitForPublish: number;
  asJson: boolean;
}

/** Segundos de `--wait-for-publish`; `NaN` si va sin valor o vacío. */
export declare function segundosDeEspera(valor: string | undefined): number;

/** Parseo de CLI. Las flags-con-valor están enumeradas para no confundir el
 *  valor de una flag con el argumento posicional. */
export declare function parseArgs(argv: string[]): ParsedArgs;
