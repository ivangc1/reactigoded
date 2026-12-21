// Sondas de react-hooks / React Compiler (port nativo de Oxlint, plugin `react`) y de
// react-refresh. Un componente por sonda. Marcadores como en types.ts.
import { useEffect, useMemo, useRef, useState } from "react";

function cargar(): Promise<number> {
  return Promise.resolve(1);
}

export function P04({ activo }: { activo: boolean }) {
  if (activo) {
    const [v] = useState(0); // [P04] react-hooks(rules-of-hooks)
    return <span>{v}</span>;
  }
  return null;
}

export function P05() {
  const ref = useRef(0);
  return <span>{ref.current}</span>; // [P05] react(refs)
}

export function p06(s: string): string { // [P06] react(only-export-components) — warn
  return s.toUpperCase();
}

export function P14({ id }: { id: string }) {
  useEffect(() => {
    document.title = id; // [P14] react-hooks(exhaustive-deps) — warn: `id` falta en las deps
  }, []);
  return <span>{id}</span>;
}

export function P15() {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(n + 1); // [P15] react(set-state-in-effect)
  }, [n]);
  return <span>{n}</span>;
}

export function P16() {
  const r = Math.random(); // [P16] react(purity)
  return <span>{r}</span>;
}

export function H01() {
  const [caja] = useState({ n: 0 });
  caja.n = 1; // [H01] react(immutability)
  return <span>{caja.n}</span>;
}

export function H02() {
  const Hijo = () => <span>h</span>;
  return <Hijo />; // [H02] react(static-components)
}

export function H03() {
  const v = useMemo(async () => 1, []); // [H03] react(use-memo) + typescript(require-await)
  return <span>{typeof v}</span>;
}

let renders = 0;
export function H04() {
  renders += 1; // [H04] react(globals)
  return <span>{renders}</span>;
}

export function H05() {
  const [v, setV] = useState(0);
  setV(1); // [H05] react(set-state-in-render)
  return <span>{v}</span>;
}

function Hoja() {
  return <span>hoja</span>;
}
export function H06() {
  try {
    return <Hoja />; // [H06] react(error-boundaries)
  } catch {
    return null;
  }
}

export function V25n() {
  const [v, setV] = useState(0);
  useEffect(() => {
    void cargar().then((x) => {
      setV(x); // [NEG V25n] set-state-in-effect calla: el setState va en un callback asíncrono
    });
  }, []);
  return <span>{v}</span>;
}

export function P13() {
  return <button type="button" onClick={async () => { await cargar(); }}>x</button>; // [P13] typescript(no-misused-promises) — checksVoidReturn en un atributo JSX
}
