import type { ReactElement } from "react";

/**
 * Un nodo perezoso: es como llegan a veces los hijos que un Server Component pasa a
 * un componente de cliente, y hay que abrirlo para ver el elemento.
 */
export const perezoso = (elemento: ReactElement) =>
  ({
    $$typeof: Symbol.for("react.lazy"),
    _payload: { status: "pending" },
    _init: () => elemento,
  }) as unknown as ReactElement;
