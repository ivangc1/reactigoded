// La override `src/components/floating/**` de .oxlintrc.json apaga react/refs (patrón
// canónico de Floating UI). Esta ruta replica la del repo dentro de la fixture: su config
// extiende la del repo y los globs se resuelven relativos a fixtures/lint-probes/.
import { useRef } from "react";

export function FloatingRefProbe() {
  const ref = useRef(0);
  return <span>{ref.current}</span>; // [NEG F01] react(refs) apagada en floating/
}

export function FloatingAltProbe() {
  return <img src="/x.png" />; // [F02] jsx-a11y(alt-text) — el resto del perfil sigue activo: el fichero se lintea
}
