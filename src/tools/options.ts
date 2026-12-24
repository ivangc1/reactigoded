export interface Options {
  /** Dónde buscar las clases: carpetas o ficheros. Si falta, en todo el proyecto. */
  content?: string | readonly string[];
  /** Anchos de pantalla que se añaden a los del DS, o que los cambian: `{ tablet: "56rem" }`. */
  screens?: Readonly<Record<string, string>>;
  /** Tus colores: con `["acme"]`, `ig-bg-acme`, `ig-text-acme`… usan el `--ig-acme` que pongas en tu CSS. */
  colors?: readonly string[];
}
