// Los tipos de `import.meta.env` para `tsc -p tsconfig.build.json`. En el resto del repo los
// trae `vite/client` (`src/vite-env.d.ts`), que ese build deja fuera para que sus tipos de
// ficheros (`*.css`, `*.svg`…) no lleguen a las declaraciones que se publican.
//
// Las propiedades van sin `readonly`, como las de Vite: en el typecheck normal conviven las
// dos declaraciones y tienen que coincidir (TS2687, que `skipLibCheck` esconde).

interface ImportMetaEnv {
  DEV: boolean;
  PROD: boolean;
  MODE: string;
  SSR: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
