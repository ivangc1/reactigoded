/**
 * Lo que se importa de `reactigoded`: los componentes, sus tipos y dos hooks, `useTheme` y
 * `useToast`.
 *
 * Los estilos van aparte, y hacen falta:
 *
 *   import "reactigoded/styles/design.css";
 */

export * from "./components";
export { useTheme, type Theme, type UseThemeReturn } from "./hooks/useTheme";

