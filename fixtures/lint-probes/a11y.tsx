// Sondas jsx-a11y (recommended, nativo de Oxlint) con las opciones del repo.
function Propio(props: { onClick: () => void }) {
  return (
    <button type="button" onClick={props.onClick}>
      x
    </button>
  );
}

export function A11y() {
  return (
    <div>
      <img src="/x.png" /> {/* [P07] jsx-a11y(alt-text) */}
      <div onClick={() => undefined} /> {/* [A01] jsx-a11y(click-events-have-key-events) + jsx-a11y(no-static-element-interactions) */}
      <span role="article" tabIndex={0}>a</span> {/* [V20] jsx-a11y(no-noninteractive-tabindex) — `article` no está en `roles` */}
      <div role="tabpanel" tabIndex={0}>panel</div> {/* [NEG V15n] no-noninteractive-tabindex: roles ["tabpanel"] */}
      <Propio onClick={() => undefined} /> {/* [NEG V19n] click-events-have-key-events: componente propio */}
      <ol role="list"><li>uno</li></ol> {/* [NEG] no-redundant-roles: `list` en `ol` y `ul`, por Safari */}
    </div>
  );
}
