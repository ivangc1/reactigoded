// _internal-env.d.ts
//
// Ambient types **solo** para que `tsc -p tsconfig.build.json` resuelva
// `import.meta.env.DEV` cuando los componentes lo usan directamente
// (B-07 — bundle DCE de dev warns en producción).
//
// Los tipos de los assets (`*.css`, `*.svg`…) y el resto de
// `import.meta` los trae `vite/client`, que `src/vite-env.d.ts`
// referencia y que está excluido del build para no contaminar el
// typing del consumer. En el typecheck normal conviven los dos: estas
// propiedades van sin `readonly` porque las de Vite tampoco lo llevan, y
// dos declaraciones de la misma interface tienen que coincidir (TS2687,
// que `skipLibCheck` esconde).
//
// Si alguno de estos `.d.ts` artefactos llegara a generarse en `dist/`,
// `scripts/clean-internal-dist.mjs` lo elimina post-build. La opción
// 2 del trade-off documentada en RC1_DECISIONS / B-07-followup.

interface ImportMetaEnv {
  DEV: boolean;
  PROD: boolean;
  MODE: string;
  SSR: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
