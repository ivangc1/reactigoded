/** La marca `@server-safe` solo cuenta en un comentario JSDoc de verdad, no en cualquier sitio donde salga escrita. */
import { describe, it, expect } from "vitest";
import { isContentServerSafeMarked } from "../../scripts/check-server-safe-markers.mjs";

describe("isContentServerSafeMarked", () => {
  it("sí: en el JSDoc de una función", () => {
    const content = `/**
 * Component description.
 *
 * @server-safe
 */
export function Foo() { return null; }
`;
    expect(isContentServerSafeMarked(content, "Foo.tsx")).toBe(true);
  });

  it("sí: en el JSDoc de una constante", () => {
    const content = `import type { ReactNode } from "react";

/**
 * @server-safe
 */
export const Foo = (): ReactNode => null;
`;
    expect(isContentServerSafeMarked(content, "Foo.tsx")).toBe(true);
  });

  it("no: dentro de un texto", () => {
    const content = `export const message = "use @server-safe to mark this component";
export function Foo() { return null; }
`;
    expect(isContentServerSafeMarked(content, "Foo.tsx")).toBe(false);
  });

  it("no: en un comentario de línea", () => {
    const content = `// Este componente NO es @server-safe porque toca document.cookie.
export function Foo() {
  document.cookie = "x";
  return null;
}
`;
    expect(isContentServerSafeMarked(content, "Foo.tsx")).toBe(false);
  });

  it("no: en un comentario de bloque que no es JSDoc", () => {
    const content = `/* @server-safe */
export function Foo() { return null; }
`;
    expect(isContentServerSafeMarked(content, "Foo.tsx")).toBe(false);
  });

  it("no: si no sale", () => {
    const content = `import { useState } from "react";

/**
 * Component normal sin marker.
 */
export function Foo() {
  const [x, setX] = useState(0);
  return <div>{x}</div>;
}
`;
    expect(isContentServerSafeMarked(content, "Foo.tsx")).toBe(false);
  });

  it("no: en un JSDoc con otras etiquetas", () => {
    const content = `/**
 * @deprecated usa la nueva versión.
 * @see https://example.com
 */
export function Foo() { return null; }
`;
    expect(isContentServerSafeMarked(content, "Foo.tsx")).toBe(false);
  });

  it("sí: en el JSDoc de un tipo", () => {
    // Lo que marca es el fichero: vale en cualquier declaración del módulo.
    const content = `/**
 * @server-safe
 */
export interface FooProps {
  name: string;
}
`;
    expect(isContentServerSafeMarked(content, "Foo.tsx")).toBe(true);
  });
});
