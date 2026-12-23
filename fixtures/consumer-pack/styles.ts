// Imports de efecto de TODOS los subpaths CSS publicados (incluido el
// wildcard `state/*.css`), SIN `declare module "*.css"`: con TS >= 6
// (`noUncheckedSideEffectImports` por defecto) solo typechequean si cada
// export CSS declara su condición `types` (stub dist/styles/css-side-effect.d.ts).
import "reactigoded/styles/tokens.css";
import "reactigoded/styles/base.css";
import "reactigoded/styles/components.css";
import "reactigoded/styles/utilities.css";
import "reactigoded/styles/design.css";
import "reactigoded/styles/fonts.css";
import "reactigoded/styles/reset.css";
import "reactigoded/styles/state.css";
import "reactigoded/styles/state/hover.css";
import "reactigoded/styles/all.css";
