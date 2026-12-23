export interface Options {
  /** Dónde buscar las clases: carpetas o ficheros. Si falta, en todo el proyecto. */
  content?: string | readonly string[];
  /** Anchos de pantalla que se añaden a los del DS, o que los cambian: `{ tablet: "56rem" }`. */
  screens?: Readonly<Record<string, string>>;
}
